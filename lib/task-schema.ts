import { z } from 'zod'

export const newTaskSchema = z
  .object({
    section: z.string().trim().min(1).max(60),
    question: z.string().trim().min(1).max(2000),
    options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
    correct_answer: z.number().int().min(0).max(5),
    explanation: z.string().trim().max(4000).default(''),
    points: z.number().int().min(1).max(10).default(1),
    svg: z
      .string()
      .trim()
      .max(50_000)
      .nullable()
      .optional()
      .transform((val) => (typeof val === 'string' && val.length === 0 ? null : val)),
  })
  .strict()
  .refine((task) => task.correct_answer < task.options.length, {
    message: 'correct_answer musi wskazywać istniejącą odpowiedź',
    path: ['correct_answer'],
  })

const LETTER_KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

/**
 * Accepts the "matura" format too: `category` instead of `section`, options as
 * an { A, B, C, D } object, a letter as `correct_answer`, and `steps` as the
 * explanation. Anything that is not recognisable is passed through unchanged
 * so the strict schema reports the real problem.
 */
function normalizeTask(input: unknown): unknown {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return input
  const raw = input as Record<string, unknown>
  const isMaturaFormat =
    'category' in raw || 'steps' in raw || (typeof raw.options === 'object' && !Array.isArray(raw.options))
  if (!isMaturaFormat) return input

  const { category, section, options, correct_answer, steps, explanation, ...rest } = raw

  let normalizedOptions: unknown = options
  let letters: string[] = []
  if (typeof options === 'object' && options !== null && !Array.isArray(options)) {
    const optionMap = options as Record<string, unknown>
    letters = LETTER_KEYS.filter((letter) => letter in optionMap)
    normalizedOptions = letters.map((letter) => optionMap[letter])
  }

  let normalizedAnswer: unknown = correct_answer
  if (typeof correct_answer === 'string') {
    const index = (letters.length ? letters : LETTER_KEYS).indexOf(correct_answer.trim().toUpperCase())
    normalizedAnswer = index === -1 ? correct_answer : index
  }

  const normalizedExplanation =
    Array.isArray(steps) && steps.every((step) => typeof step === 'string')
      ? steps.map((step) => step.trim()).join('\n')
      : explanation

  return {
    ...rest,
    section: category ?? section,
    options: normalizedOptions,
    correct_answer: normalizedAnswer,
    ...(normalizedExplanation !== undefined && { explanation: normalizedExplanation }),
  }
}

export const importTaskSchema = z.preprocess(normalizeTask, newTaskSchema)

export const newTasksSchema = z.array(importTaskSchema).min(1).max(100)

export type NewTask = z.infer<typeof newTaskSchema>

export type Task = NewTask & { id: number }
