import { and, asc, count, desc, eq, gte, isNull, sql } from 'drizzle-orm'
import { Hono, type Context } from 'hono'
import { ageBandFromBirthYear } from '../../../../src/features/authentication/ageBand'
import { auditLogs, classes, classMembers, classQuests, players, questProgress } from '../db/schema'
import { classInput, joinInput, questInput } from '../game/schemas'
import { limitWrites } from './auth'
import { ApiError, notFound, type AppEnv, type Deps } from './context'
import { body } from './validate'

const DAY_MS = 86_400_000
/** A teacher still sees a quest for a week after its last day. */
const SHOWN_MS = 7 * DAY_MS
/** shortcut: a student's first 100 open quests, all classes together; page them if a class ever sets more. */
const QUESTS = 100
/** D1 takes 100 values in one statement, and a row of progress has four. */
const ROWS = 20
// No 0, O, 1, I or L: the code is read from a board and typed on a phone.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)
/** The week the totals are counted over, as the game's own database counts it: from Monday, in UTC. */
const monday = (ms: number) => day(ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS)
const newCode = () => {
  const c = Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => LETTERS[n % LETTERS.length]).join('')
  return `${c.slice(0, 4)}-${c.slice(4)}`
}

type Topic = { subject: string; topic: string; max_tp: number | null }
type Learning = { name: string | null; today: string; week: string; days: number; questions: number; correct: number; quests: { id: string; island: string; progress: number }[] }

/**
 * Teacher classes (decisions #35 and #94). A teacher sees their students' hero names and learning, never an email or an age.
 * Under 18, a class is only for players whose parent has approved their account: the game's own database says so, as the
 * student, when they join and every time their learning is counted.
 */
export function classRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()
  const ask = async <T>(c: Context<AppEnv>, name: string, args?: Record<string, unknown>) => (await deps.gameRpc(c.env, c.get('player').token, name, args)) as T
  const log = (c: Context<AppEnv>, action: string, target: string) => c.get('db').insert(auditLogs).values({ actorId: c.get('player').id, action, target, createdAt: new Date(deps.now()) })
  const own = (c: Context<AppEnv>) => and(eq(classes.id, c.req.param('id') ?? ''), eq(classes.teacherId, c.get('player').id), isNull(classes.archivedAt))
  const ownClass = async (c: Context<AppEnv>) => {
    const row = await c.get('db').query.classes.findFirst({ where: own(c) })
    if (!row) throw notFound()
    return row
  }
  const mayJoin = async (c: Context<AppEnv>) => ['approved', 'not_needed'].includes((await ask<{ status: string }>(c, 'my_guardian')).status)

  // For a student. These come before the teacher's routes, so that "joined" and "child" are never read as the id of a class.

  /** My classes and their open quests. Counting my progress here is also what shows it to the teacher. */
  app.get('/joined', async (c) => {
    const db = c.get('db')
    const studentId = c.get('player').id
    const me = eq(classMembers.studentId, studentId)
    let mine = await db.query.classMembers.findMany({
      where: me,
      orderBy: asc(classMembers.joinedAt),
      with: { class: { with: { quests: { where: gte(classQuests.dueOn, day(deps.now() - SHOWN_MS)), orderBy: asc(classQuests.dueOn) } } } },
    })
    if (mine.length && !(await mayJoin(c))) {
      await db.delete(classMembers).where(me)
      mine = []
    }
    const quests = mine.flatMap((m) => m.class.quests).slice(0, QUESTS)
    // Also without a class: the game then stops asking the topics of a class this player has left.
    const learned = await ask<Learning>(c, 'my_class_learning', {
      p_quests: quests.map((q) => ({ id: q.id, subject: q.subject, topic: q.topic, tp: q.tp, target: q.target, since: q.createdAt, due_on: q.dueOn })),
    })
    if (!mine.length) return c.json([])
    const got = new Map(learned.quests.map((q) => [q.id, q]))
    const progress = quests.map((q) => ({ questId: q.id, classId: q.classId, studentId, progress: got.get(q.id)?.progress ?? 0 }))
    await db.batch([
      db.update(players).set({ name: learned.name }).where(eq(players.id, studentId)),
      db.update(classMembers).set({ week: learned.week, days: learned.days, questions: learned.questions, correct: learned.correct }).where(me),
      ...Array.from({ length: Math.ceil(progress.length / ROWS) }, (_, i) =>
        db.insert(questProgress).values(progress.slice(i * ROWS, (i + 1) * ROWS)).onConflictDoUpdate({ target: [questProgress.questId, questProgress.studentId], set: { progress: sql`excluded.progress` } }),
      ),
    ])
    return c.json(mine.map(({ class: k }) => ({
      class_id: k.id,
      name: k.name,
      school: k.school,
      quests: k.quests.filter((q) => q.dueOn >= learned.today).map((q) => ({ id: q.id, subject: q.subject, topic: q.topic, tp: q.tp, target: q.target, due_on: q.dueOn, island: got.get(q.id)?.island ?? 'greenhaven', progress: got.get(q.id)?.progress ?? 0 })),
    })))
  })

  app.post('/joined', limitWrites, async (c) => {
    const db = c.get('db')
    const studentId = c.get('player').id
    const typed = (await body(c, joinInput)).code.toUpperCase().replace(/[\s-]/g, '')
    const found = await db.query.classes.findFirst({ where: and(eq(classes.code, `${typed.slice(0, 4)}-${typed.slice(4)}`), isNull(classes.archivedAt)) })
    if (!found) throw new ApiError(404, 'bad_code')
    if (found.teacherId === studentId) throw new ApiError(400, 'own_class')
    if (!(await mayJoin(c))) throw new ApiError(403, 'needs_parent')
    await db.batch([db.insert(classMembers).values({ classId: found.id, studentId, joinedAt: new Date(deps.now()) }).onConflictDoNothing(), log(c, 'class.join', found.id)])
    return c.json({ class_id: found.id, name: found.name }, 201)
  })

  app.delete('/joined/:id', async (c) => {
    await c.get('db').delete(classMembers).where(and(eq(classMembers.classId, c.req.param('id')), eq(classMembers.studentId, c.get('player').id)))
    return c.body(null, 204)
  })

  // For a parent: the game's own database says whose parent the caller is.
  const myChild = async (c: Context<AppEnv>) => {
    const child = c.req.param('child') ?? ''
    if (!(await ask<{ child_id: string }[]>(c, 'my_children')).some((k) => k.child_id === child)) throw notFound()
    return child
  }

  app.get('/child/:child', async (c) => {
    const rows = await c.get('db').query.classMembers.findMany({ where: eq(classMembers.studentId, await myChild(c)), orderBy: asc(classMembers.joinedAt), with: { class: true } })
    return c.json(rows.map(({ class: k }) => ({ class_id: k.id, name: k.name, school: k.school })))
  })

  /** Out of one class, or out of all of them when the parent takes their approval back. */
  app.delete('/child/:child/:id?', async (c) => {
    const child = await myChild(c)
    const id = c.req.param('id')
    await c.get('db').batch([c.get('db').delete(classMembers).where(and(eq(classMembers.studentId, child), id ? eq(classMembers.classId, id) : undefined)), log(c, 'class.remove_child', child)])
    return c.body(null, 204)
  })

  // For a teacher.

  app.get('/', async (c) => {
    const rows = await c.get('db').select({ id: classes.id, name: classes.name, school: classes.school, code: classes.code, members: count(classMembers.studentId) })
      .from(classes).leftJoin(classMembers, eq(classMembers.classId, classes.id))
      .where(and(eq(classes.teacherId, c.get('player').id), isNull(classes.archivedAt)))
      .groupBy(classes.id).orderBy(desc(classes.createdAt))
    return c.json(rows)
  })

  app.post('/', limitWrites, async (c) => {
    const db = c.get('db')
    const player = c.get('player')
    const input = await body(c, classInput)
    const born = player.guest ? null : await deps.birthYear(c.env, player)
    if (born === null || ageBandFromBirthYear(born, new Date(deps.now())) !== 'adult') throw new ApiError(403, 'teacher_account')
    for (;;) {
      const [row] = await db.insert(classes).values({ ...input, id: crypto.randomUUID(), teacherId: player.id, code: newCode(), createdAt: new Date(deps.now()) }).onConflictDoNothing({ target: classes.code }).returning({ id: classes.id, code: classes.code })
      if (!row) continue
      await log(c, 'class.create', row.id)
      return c.json(row, 201)
    }
  })

  /** Closing a class takes everyone out of it at once. */
  app.delete('/:id', async (c) => {
    const { id } = await ownClass(c)
    const db = c.get('db')
    await db.batch([db.update(classes).set({ archivedAt: new Date(deps.now()) }).where(eq(classes.id, id)), db.delete(classMembers).where(eq(classMembers.classId, id))])
    return c.body(null, 204)
  })

  app.get('/:id/report', async (c) => {
    const found = await c.get('db').query.classes.findFirst({
      where: own(c),
      with: {
        quests: { where: gte(classQuests.dueOn, day(deps.now() - SHOWN_MS)), orderBy: asc(classQuests.dueOn), with: { progress: true } },
        members: { with: { student: { columns: { name: true } } } },
      },
    })
    if (!found) throw notFound()
    const week = monday(deps.now())
    return c.json({
      quests: found.quests.map((q) => ({ id: q.id, subject: q.subject, topic: q.topic, tp: q.tp, target: q.target, due_on: q.dueOn, finished: q.progress.filter((p) => p.progress >= q.target).length })),
      students: found.members
        // Someone who has not played since Monday has no totals for this week yet.
        .map((m) => ({ student_id: m.studentId, name: m.student.name, ...(m.week === week ? { days: m.days, questions: m.questions, correct: m.correct } : { days: 0, questions: 0, correct: 0 }), quests: found.quests.map((q) => ({ quest_id: q.id, progress: q.progress.find((p) => p.studentId === m.studentId)?.progress ?? 0 })) }))
        .sort((a, b) => (a.name === null ? 1 : b.name === null ? -1 : a.name.localeCompare(b.name))),
    })
  })

  app.post('/:id/quests', limitWrites, async (c) => {
    const { id: classId } = await ownClass(c)
    const { due, ...quest } = await body(c, questInput)
    if (quest.target < 5 || quest.target > 30) throw new ApiError(400, 'bad_target')
    if (due < day(deps.now())) throw new ApiError(400, 'past_due')
    const topic = (await ask<Topic[]>(c, 'quest_catalog')).find((t) => t.subject === quest.subject && t.topic === quest.topic)
    if (!topic || (quest.tp !== null && (topic.max_tp ?? 0) < quest.tp)) throw new ApiError(400, 'no_questions')
    const [row] = await c.get('db').insert(classQuests).values({ ...quest, id: crypto.randomUUID(), classId, dueOn: due, createdAt: new Date(deps.now()) }).returning({ id: classQuests.id })
    return c.json(row, 201)
  })

  app.delete('/:id/quests/:quest', async (c) => {
    const { id } = await ownClass(c)
    await c.get('db').delete(classQuests).where(and(eq(classQuests.id, c.req.param('quest')), eq(classQuests.classId, id)))
    return c.body(null, 204)
  })

  app.delete('/:id/students/:student', async (c) => {
    const { id } = await ownClass(c)
    await c.get('db').delete(classMembers).where(and(eq(classMembers.classId, id), eq(classMembers.studentId, c.req.param('student'))))
    return c.body(null, 204)
  })

  return app
}
