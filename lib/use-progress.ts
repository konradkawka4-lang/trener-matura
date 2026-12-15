'use client'

import { useCallback, useSyncExternalStore } from 'react'

export type TaskAttempt = { selected: number; correct: boolean }
export type Progress = Record<string, TaskAttempt>

const STORAGE_KEY = 'matura-progress-v1'
const WRONG_STORAGE_KEY = 'matura-wrong-tasks-v1'
const EMPTY: Progress = {}
const EMPTY_WRONG: number[] = []
const listeners = new Set<() => void>()

let cachedRaw: string | null = null
let cachedValue: Progress = EMPTY

let cachedWrongRaw: string | null | undefined = undefined
let cachedWrongValue: number[] = EMPTY_WRONG

function read(): Progress {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (raw === cachedRaw) return cachedValue
  cachedRaw = raw
  try {
    const parsed = raw ? JSON.parse(raw) : EMPTY
    cachedValue = parsed && typeof parsed === 'object' ? parsed : EMPTY
  } catch {
    cachedValue = EMPTY
  }
  return cachedValue
}

function readWrongIds(): number[] {
  const raw = window.localStorage.getItem(WRONG_STORAGE_KEY)
  if (raw === null) {
    const derived = Object.entries(read())
      .filter(([, attempt]) => !attempt.correct)
      .map(([id]) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0)
    const derivedKey = derived.length > 0 ? `__derived__:${derived.join(',')}` : null
    if (derivedKey === cachedWrongRaw) return cachedWrongValue
    cachedWrongRaw = derivedKey
    cachedWrongValue = derived.length > 0 ? derived : EMPTY_WRONG
    return cachedWrongValue
  }
  if (raw === cachedWrongRaw) return cachedWrongValue
  cachedWrongRaw = raw
  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const normalized = Array.from(
        new Set(parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0)),
      )
      cachedWrongValue = normalized.length > 0 ? normalized : EMPTY_WRONG
    } else {
      cachedWrongValue = EMPTY_WRONG
    }
  } catch {
    cachedWrongValue = EMPTY_WRONG
  }
  return cachedWrongValue
}

function notify() {
  listeners.forEach((l) => l())
}

function write(next: Progress | null) {
  if (next === null) window.localStorage.removeItem(STORAGE_KEY)
  else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  notify()
}

function writeWrongIds(next: number[] | null) {
  if (next === null) window.localStorage.removeItem(WRONG_STORAGE_KEY)
  else window.localStorage.setItem(WRONG_STORAGE_KEY, JSON.stringify(next))
  notify()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === WRONG_STORAGE_KEY || e.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useProgress() {
  const progress = useSyncExternalStore(subscribe, read, () => EMPTY)
  const wrongIds = useSyncExternalStore(subscribe, readWrongIds, () => EMPTY_WRONG)

  const saveAttempt = useCallback((taskId: number, attempt: TaskAttempt) => {
    write({ ...read(), [String(taskId)]: attempt })
    const currentWrong = readWrongIds()
    if (attempt.correct) {
      if (currentWrong.includes(taskId)) {
        writeWrongIds(currentWrong.filter((id) => id !== taskId))
      } else if (window.localStorage.getItem(WRONG_STORAGE_KEY) === null) {
        writeWrongIds([])
      }
    } else if (!currentWrong.includes(taskId)) {
      writeWrongIds([...currentWrong, taskId])
    }
  }, [])

  const recordExamAttempts = useCallback(
    (results: Array<{ taskId: number; selected: number | null; correct: boolean }>) => {
      const nextWrong = new Set(readWrongIds())
      for (const item of results) {
        if (item.selected === null) continue
        if (item.correct) nextWrong.delete(item.taskId)
        else nextWrong.add(item.taskId)
      }
      writeWrongIds(Array.from(nextWrong))
    },
    [],
  )

  const resetProgress = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY)
    window.localStorage.removeItem(WRONG_STORAGE_KEY)
    notify()
  }, [])

  return { progress, wrongIds, saveAttempt, recordExamAttempts, resetProgress }
}
