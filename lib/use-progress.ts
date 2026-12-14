'use client'

import { useCallback, useSyncExternalStore } from 'react'

export type TaskAttempt = { selected: number; correct: boolean }
export type Progress = Record<string, TaskAttempt>

const STORAGE_KEY = 'matura-progress-v1'
const EMPTY: Progress = {}
const listeners = new Set<() => void>()

let cachedRaw: string | null = null
let cachedValue: Progress = EMPTY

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

function write(next: Progress | null) {
  if (next === null) window.localStorage.removeItem(STORAGE_KEY)
  else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useProgress() {
  const progress = useSyncExternalStore(subscribe, read, () => EMPTY)

  const saveAttempt = useCallback((taskId: number, attempt: TaskAttempt) => {
    write({ ...read(), [String(taskId)]: attempt })
  }, [])

  const resetProgress = useCallback(() => write(null), [])

  return { progress, saveAttempt, resetProgress }
}
