'use client'

import { useMemo, useState } from 'react'
import { ProgressHeader } from '@/components/progress-header'
import { SectionTabs } from '@/components/section-tabs'
import { TaskCard } from '@/components/task-card'
import { useProgress } from '@/lib/use-progress'
import type { Task } from '@/lib/task-schema'

type TrainerProps = { tasks: Task[]; sections: string[] }

export function Trainer({ tasks, sections }: TrainerProps) {
  const { progress, saveAttempt, resetProgress } = useProgress()

  const orderedTasks = useMemo(
    () => sections.flatMap((s) => tasks.filter((t) => t.section === s)),
    [tasks, sections],
  )
  const [currentId, setCurrentId] = useState<number | null>(orderedTasks[0]?.id ?? null)

  const current = orderedTasks.find((t) => t.id === currentId) ?? orderedTasks[0]

  if (!current) {
    return (
      <p className="rounded-lg border bg-card p-6 text-muted-foreground">
        Brak zadań w bazie. Dodaj je w panelu /admin.
      </p>
    )
  }

  const sectionTasks = orderedTasks.filter((t) => t.section === current.section)
  const positionInSection = sectionTasks.findIndex((t) => t.id === current.id)

  const goNext = () => {
    const index = orderedTasks.findIndex((t) => t.id === current.id)
    setCurrentId(orderedTasks[(index + 1) % orderedTasks.length].id)
  }

  const goRandom = () => {
    const others = orderedTasks.filter((t) => t.id !== current.id)
    if (others.length === 0) return
    const unsolved = others.filter((t) => !progress[String(t.id)])
    const pool = unsolved.length > 0 ? unsolved : others
    setCurrentId(pool[Math.floor(Math.random() * pool.length)].id)
  }

  const handleReset = () => {
    resetProgress()
    setCurrentId(orderedTasks[0].id)
  }

  return (
    <>
      <ProgressHeader tasks={orderedTasks} progress={progress} onReset={handleReset} />
      <SectionTabs
        sections={sections}
        tasks={orderedTasks}
        progress={progress}
        activeSection={current.section}
        onSelect={(section) => {
          const first = orderedTasks.find((t) => t.section === section)
          if (first) setCurrentId(first.id)
        }}
      />
      <TaskCard
        key={current.id}
        task={current}
        label={`${current.section} · zadanie ${positionInSection + 1} z ${sectionTasks.length}`}
        savedAttempt={progress[String(current.id)]}
        onCheck={(attempt) => saveAttempt(current.id, attempt)}
        onNext={goNext}
        onRandom={goRandom}
      />
    </>
  )
}
