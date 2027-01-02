import type { QueryClient } from '@tanstack/react-query'
import { cyber } from '../cyber/api'

/** Teacher classes are kept in Cloudflare D1 (decision #94). Battles and parents stay in Supabase, which the server asks as the player. */
export type StudentQuest = { id: string; subject: string; topic: string; tp: number | null; target: number; due_on: string; island: string; progress: number }
export type StudentClass = { class_id: string; name: string; school: string | null; quests: StudentQuest[] }
export type ChildClass = Omit<StudentClass, 'quests'>
export type TeacherClass = { id: string; name: string; school: string | null; code: string; members: number }
export type ClassReport = {
  quests: { id: string; subject: string; topic: string; tp: number | null; target: number; due_on: string; finished: number }[]
  students: { student_id: string; name: string | null; days: number; questions: number; correct: number; quests: { quest_id: string; progress: number }[] }[]
}
export type NewQuest = { subject: string; topic: string; tp: number | null; target: number; due: string }

const call = <T>(method: string, path = '', json?: unknown) => cyber<T>(method, `/classes${path}`, json)

export const myClasses = (uid: string | undefined) => ({ queryKey: ['my-classes', uid], queryFn: () => call<StudentClass[]>('GET', '/joined') })
export const joinClass = (code: string) => call<void>('POST', '/joined', { code })
export const leaveClass = (id: string) => call<void>('DELETE', `/joined/${id}`)

/** After a battle: loading my classes is what counts my new answers for the teacher. Nothing to do without a class. */
export async function countForClass(queryClient: QueryClient, uid: string | undefined) {
  const query = myClasses(uid)
  if (!uid || queryClient.getQueryData<StudentClass[]>(query.queryKey)?.length === 0) return
  await queryClient.fetchQuery(query).catch(() => undefined)
}

export const childClasses = (child: string) => call<ChildClass[]>('GET', `/child/${child}`)
/** Out of one class, or out of all of them. */
export const endChildClasses = (child: string, id?: string) => call<void>('DELETE', `/child/${child}${id ? `/${id}` : ''}`)

export const teacherClasses = () => call<TeacherClass[]>('GET')
export const classReport = (id: string) => call<ClassReport>('GET', `/${id}/report`)
export const createClass = (name: string, school: string | null) => call<{ id: string; code: string }>('POST', '', { name, school })
export const closeClass = (id: string) => call<void>('DELETE', `/${id}`)
export const setQuest = (id: string, quest: NewQuest) => call<{ id: string }>('POST', `/${id}/quests`, quest)
export const deleteQuest = (id: string, quest: string) => call<void>('DELETE', `/${id}/quests/${quest}`)
export const removeStudent = (id: string, student: string) => call<void>('DELETE', `/${id}/students/${student}`)
