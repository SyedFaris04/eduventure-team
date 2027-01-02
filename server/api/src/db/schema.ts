import { relations, sql } from 'drizzle-orm'
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import type { Sealed } from '../game/sealing'
import type { Answer, ItemKey, ItemKind, ItemPayload } from '../game/types'

const now = sql`(unixepoch() * 1000)`
const created = () => integer('created_at', { mode: 'timestamp_ms' }).notNull().default(now)

/** One row per Supabase user who has opened Cyber HQ. `name` is the hero's name, already checked by the game. */
export const players = sqliteTable('players', {
  id: text('id').primaryKey(),
  name: text('name'),
  /** The id friends know this player by. Filled in the first time they open a chat, from the game's own database. */
  publicId: text('public_id').unique(),
  createdAt: created(),
})

/** One row per sign-in, so an idle or signed-out device is refused by the server, not only by the browser. */
export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    playerId: text('player_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
    device: text('device').notNull(),
    createdAt: created(),
    lastSeenAt: integer('last_seen_at', { mode: 'timestamp_ms' }).notNull().default(now),
    endedAt: integer('ended_at', { mode: 'timestamp_ms' }),
    endedReason: text('ended_reason', { enum: ['idle', 'revoked', 'signed_out'] }),
  },
  (t) => [index('sessions_player').on(t.playerId)],
)

export const missions = sqliteTable('missions', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  position: integer('position').notNull(),
  passPercent: integer('pass_percent').notNull().default(70),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().default(now),
})

export const missionItems = sqliteTable(
  'mission_items',
  {
    id: text('id').primaryKey(),
    missionId: text('mission_id').notNull().references(() => missions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    kind: text('kind').$type<ItemKind>().notNull(),
    payload: text('payload', { mode: 'json' }).$type<ItemPayload>().notNull(),
    /** Never sent before the player has answered. */
    answerKey: text('answer_key', { mode: 'json' }).$type<ItemKey>().notNull(),
    explanation: text('explanation').notNull(),
  },
  (t) => [index('mission_items_mission').on(t.missionId, t.position)],
)

export const attempts = sqliteTable(
  'attempts',
  {
    id: text('id').primaryKey(),
    playerId: text('player_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
    missionId: text('mission_id').notNull().references(() => missions.id, { onDelete: 'cascade' }),
    startedAt: integer('started_at', { mode: 'timestamp_ms' }).notNull().default(now),
    finishedAt: integer('finished_at', { mode: 'timestamp_ms' }),
    percent: integer('percent'),
    passed: integer('passed', { mode: 'boolean' }),
  },
  (t) => [index('attempts_player_mission').on(t.playerId, t.missionId)],
)

export const attemptAnswers = sqliteTable(
  'attempt_answers',
  {
    id: text('id').primaryKey(),
    attemptId: text('attempt_id').notNull().references(() => attempts.id, { onDelete: 'cascade' }),
    itemId: text('item_id').notNull().references(() => missionItems.id, { onDelete: 'cascade' }),
    answer: text('answer', { mode: 'json' }).$type<Answer>().notNull(),
    points: integer('points').notNull(),
    answeredAt: integer('answered_at', { mode: 'timestamp_ms' }).notNull().default(now),
  },
  // One answer per item: a second try after seeing the reveal is refused by the database itself.
  (t) => [uniqueIndex('attempt_answers_once').on(t.attemptId, t.itemId)],
)

export const REPORT_CATEGORIES = ['phishing', 'scam', 'bullying', 'malware', 'account', 'other'] as const
export const REPORT_STATUSES = ['new', 'reviewing', 'closed'] as const

/** A scam report. Its words are only ever stored encrypted: AES-256-GCM, with the AES key wrapped by RSA-OAEP. */
export const reports = sqliteTable(
  'reports',
  {
    id: text('id').primaryKey(),
    playerId: text('player_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
    category: text('category', { enum: REPORT_CATEGORIES }).notNull(),
    status: text('status', { enum: REPORT_STATUSES }).notNull().default('new'),
    keyId: text('key_id').notNull(),
    wrappedKey: text('wrapped_key').notNull(),
    iv: text('iv').notNull(),
    ciphertext: text('ciphertext').notNull(),
    createdAt: created(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().default(now),
  },
  (t) => [index('reports_player').on(t.playerId), index('reports_status').on(t.status)],
)

export const FEEDBACK_CATEGORIES = ['bug', 'idea', 'like', 'other'] as const

/** What players tell us about the game. Typed words are only ever stored encrypted, like a scam report's. */
export const feedback = sqliteTable(
  'feedback',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** For the hourly limit, and so that deleting a player deletes this. Never shown. */
    playerId: text('player_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
    category: text('category', { enum: FEEDBACK_CATEGORIES }).notNull(),
    rating: integer('rating'),
    preset: text('preset'),
    sealed: text('sealed', { mode: 'json' }).$type<Sealed>(),
    screen: text('screen').notNull(),
    device: text('device').notNull(),
    appVersion: text('app_version').notNull(),
    ageBand: text('age_band', { enum: ['under13', 'teen', 'adult', 'unknown'] }).notNull(),
    status: text('status', { enum: ['new', 'done'] }).notNull().default('new'),
    createdAt: created(),
  },
  (t) => [index('feedback_player').on(t.playerId, t.createdAt), index('feedback_status').on(t.status)],
)

/**
 * One row per pair of friends, by their public ids (the lower one first). Who is friends with whom stays in the game's own
 * database. `wrappedKey` is this pair's AES-256 key, locked with the server's public RSA key.
 */
export const chats = sqliteTable(
  'chats',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    memberA: text('member_a').notNull(),
    memberB: text('member_b').notNull(),
    keyId: text('key_id').notNull(),
    wrappedKey: text('wrapped_key').notNull(),
    createdAt: created(),
  },
  // With the RSA key's id: after a change of keys a pair gets a new chat, instead of one that no longer opens.
  (t) => [uniqueIndex('chats_pair').on(t.memberA, t.memberB, t.keyId), index('chats_member_b').on(t.memberB)],
)

/** A ready-made phrase, or typed words stored only encrypted with their chat's key. */
export const chatMessages = sqliteTable(
  'chat_messages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    chatId: integer('chat_id').notNull().references(() => chats.id, { onDelete: 'cascade' }),
    senderId: text('sender_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
    phrase: text('phrase'),
    sealed: text('sealed'),
    createdAt: created(),
    readAt: integer('read_at', { mode: 'timestamp_ms' }),
    /** Reported by the reader, who no longer sees it; kept as proof for the moderators. */
    reported: integer('reported', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('chat_messages_chat').on(t.chatId, t.id), index('chat_messages_sender').on(t.senderId, t.createdAt), index('chat_messages_reported').on(t.reported), index('chat_messages_time').on(t.createdAt)],
)

/** `payload` is the exact text that was signed with RSA-PSS; the signature only fits that text. */
export const certificates = sqliteTable('certificates', {
  code: text('code').primaryKey(),
  playerId: text('player_id').notNull().unique().references(() => players.id, { onDelete: 'cascade' }),
  payload: text('payload').notNull(),
  signature: text('signature').notNull(),
  keyId: text('key_id').notNull(),
  createdAt: created(),
  revokedAt: integer('revoked_at', { mode: 'timestamp_ms' }),
})

/** Who changed what. Never holds a report's words. */
export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    actorId: text('actor_id').notNull(),
    action: text('action').notNull(),
    target: text('target').notNull(),
    createdAt: created(),
  },
  (t) => [index('audit_logs_time').on(t.createdAt)],
)

export const missionsRelations = relations(missions, ({ many }) => ({ items: many(missionItems), attempts: many(attempts) }))
export const missionItemsRelations = relations(missionItems, ({ one }) => ({ mission: one(missions, { fields: [missionItems.missionId], references: [missions.id] }) }))
export const attemptsRelations = relations(attempts, ({ one, many }) => ({
  player: one(players, { fields: [attempts.playerId], references: [players.id] }),
  mission: one(missions, { fields: [attempts.missionId], references: [missions.id] }),
  answers: many(attemptAnswers),
}))
export const attemptAnswersRelations = relations(attemptAnswers, ({ one }) => ({ attempt: one(attempts, { fields: [attemptAnswers.attemptId], references: [attempts.id] }) }))
export const reportsRelations = relations(reports, ({ one }) => ({ player: one(players, { fields: [reports.playerId], references: [players.id] }) }))
export const feedbackRelations = relations(feedback, ({ one }) => ({ player: one(players, { fields: [feedback.playerId], references: [players.id] }) }))
export const certificatesRelations = relations(certificates, ({ one }) => ({ player: one(players, { fields: [certificates.playerId], references: [players.id] }) }))
export const chatsRelations = relations(chats, ({ many }) => ({ messages: many(chatMessages) }))
export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  chat: one(chats, { fields: [chatMessages.chatId], references: [chats.id] }),
  sender: one(players, { fields: [chatMessages.senderId], references: [players.id] }),
}))
