import 'server-only'
import { createPublicClient } from '@/lib/supabase/server'
import type { Task } from '@/lib/task-schema'

export const SECTION_ORDER = ['Funkcje', 'Ciągi', 'Równania i nierówności', 'Planimetria']

export async function getTasks(): Promise<Task[]> {
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('tasks')
    .select('id, section, question, options, correct_answer, explanation, points, svg')
    .order('id', { ascending: true })

  if (error) throw new Error(`Nie udało się pobrać zadań: ${error.message}`)
  return (data ?? []) as Task[]
}

export function getSections(tasks: Task[]): string[] {
  const unique = Array.from(new Set(tasks.map((t) => t.section)))
  return unique.sort((a, b) => {
    const ia = SECTION_ORDER.indexOf(a)
    const ib = SECTION_ORDER.indexOf(b)
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  })
}
