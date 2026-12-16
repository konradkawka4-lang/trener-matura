'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { ADMIN_COOKIE, isAdmin, verifyPassword } from '@/lib/admin-session'
import { createServiceClient } from '@/lib/supabase/server'
import { newTasksSchema } from '@/lib/task-schema'

export type ActionState = { ok: boolean; message: string } | null

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const password = formData.get('password')
  if (typeof password !== 'string' || password.length > 200) {
    return { ok: false, message: 'Nieprawidłowe hasło.' }
  }
  const token = verifyPassword(password)
  if (!token) return { ok: false, message: 'Nieprawidłowe hasło.' }

  ;(await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/admin',
    maxAge: 60 * 60 * 8,
  })
  revalidatePath('/admin')
  return { ok: true, message: 'Zalogowano.' }
}

export async function logout() {
  ;(await cookies()).delete({ name: ADMIN_COOKIE, path: '/admin' })
  revalidatePath('/admin')
}

export async function addTasks(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return { ok: false, message: 'Brak uprawnień. Zaloguj się ponownie.' }

  const raw = formData.get('json')
  if (typeof raw !== 'string' || raw.length > 500_000) {
    return { ok: false, message: 'Wklej tablicę zadań w formacie JSON (maks. 500 KB).' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, message: 'To nie jest poprawny JSON.' }
  }

  const result = newTasksSchema.safeParse(parsed)
  if (!result.success) {
    const issue = result.error.issues[0]
    const where = issue.path.length ? ` (pole: ${issue.path.join('.')})` : ''
    return { ok: false, message: `Błąd walidacji${where}: ${issue.message}` }
  }

  const rows = result.data.map((task) => ({
    section: task.section,
    question: task.question,
    options: task.options,
    correct_answer: task.correct_answer,
    explanation: task.explanation,
    points: task.points,
    svg: task.svg ?? null,
  }))

  const supabase = createServiceClient()
  const { error } = await supabase.from('tasks').insert(rows)
  if (error) return { ok: false, message: `Błąd bazy danych: ${error.message}` }

  revalidatePath('/')
  return { ok: true, message: `Dodano ${result.data.length} zadań do bazy.` }
}
