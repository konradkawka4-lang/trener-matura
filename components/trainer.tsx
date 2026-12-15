'use client'

import { useMemo, useState } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, ClipboardCheck } from 'lucide-react'
import { MockExam } from '@/components/mock-exam'
import { ProgressHeader } from '@/components/progress-header'
import { SectionTabs } from '@/components/section-tabs'
import { TaskCard } from '@/components/task-card'
import { Button } from '@/components/ui/button'
import { useProgress, type TaskAttempt } from '@/lib/use-progress'
import type { Task } from '@/lib/task-schema'
import { cn } from '@/lib/utils'

type TrainerProps = { tasks: Task[]; sections: string[] }
type Mode = 'practice' | 'review' | 'exam'

export function Trainer({ tasks, sections }: TrainerProps) {
  const { progress, wrongIds, saveAttempt, recordExamAttempts, resetProgress } = useProgress()

  const orderedTasks = useMemo(
    () => sections.flatMap((s) => tasks.filter((t) => t.section === s)),
    [tasks, sections],
  )
  const [mode, setMode] = useState<Mode>('practice')
  const [currentId, setCurrentId] = useState<number | null>(orderedTasks[0]?.id ?? null)

  const [reviewTaskId, setReviewTaskId] = useState<number | null>(null)
  const [reviewAttempt, setReviewAttempt] = useState<{ taskId: number; attempt: TaskAttempt } | null>(null)
  const [reviewNonce, setReviewNonce] = useState(0)

  const wrongTasks = useMemo(
    () => orderedTasks.filter((t) => wrongIds.includes(t.id)),
    [orderedTasks, wrongIds],
  )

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
    setReviewAttempt(null)
    setReviewTaskId(null)
    setMode('practice')
    setCurrentId(orderedTasks[0].id)
  }

  const startReview = () => {
    if (wrongTasks.length === 0) return
    setReviewAttempt(null)
    setReviewTaskId(wrongTasks[0].id)
    setReviewNonce((n) => n + 1)
    setMode('review')
  }

  const exitReview = () => {
    setReviewAttempt(null)
    setReviewTaskId(null)
    setMode('practice')
  }

  if (mode === 'exam') {
    return (
      <MockExam
        tasks={orderedTasks}
        onFinish={recordExamAttempts}
        onExit={() => setMode('practice')}
      />
    )
  }

  if (mode === 'review') {
    const reviewQueue = orderedTasks.filter(
      (t) => wrongIds.includes(t.id) || (reviewAttempt !== null && t.id === reviewAttempt.taskId),
    )
    const currentReviewTask = reviewQueue.find((t) => t.id === reviewTaskId) ?? reviewQueue[0] ?? null
    const reviewIndex = currentReviewTask
      ? reviewQueue.findIndex((t) => t.id === currentReviewTask.id)
      : -1

    const handleNextReview = () => {
      if (!currentReviewTask) {
        exitReview()
        return
      }
      const currentOrderIndex = orderedTasks.findIndex((t) => t.id === currentReviewTask.id)
      const nextTask =
        wrongTasks.find((t) => orderedTasks.findIndex((o) => o.id === t.id) > currentOrderIndex) ??
        wrongTasks[0]
      setReviewAttempt(null)
      setReviewNonce((n) => n + 1)
      setReviewTaskId(nextTask?.id ?? null)
    }

    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-5">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs uppercase tracking-widest text-destructive">
              Powtórka błędnych zadań
            </p>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              Rozwiąż ponownie ({wrongTasks.length} do poprawy)
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={exitReview}>
            <ArrowLeft aria-hidden="true" />
            Wróć do trybu nauki
          </Button>
        </header>

        {currentReviewTask ? (
          <>
            <nav aria-label="Błędne zadania do powtórki">
              <ul className="flex flex-wrap gap-2">
                {reviewQueue.map((task, idx) => {
                  const active = task.id === currentReviewTask.id
                  const justCorrected =
                    reviewAttempt?.taskId === task.id && reviewAttempt.attempt.correct
                  return (
                    <li key={task.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (task.id === currentReviewTask.id) return
                          setReviewAttempt(null)
                          setReviewNonce((n) => n + 1)
                          setReviewTaskId(task.id)
                        }}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-card text-foreground hover:border-primary hover:text-primary',
                        )}
                      >
                        <span>Zadanie {idx + 1}</span>
                        <span className={cn('font-mono text-xs', active ? 'opacity-80' : 'text-muted-foreground')}>
                          {justCorrected ? 'Poprawione' : task.section}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </nav>

            <TaskCard
              key={`review-${currentReviewTask.id}-${reviewNonce}`}
              task={currentReviewTask}
              label={`Powtórka · ${currentReviewTask.section} · ${reviewIndex + 1} z ${reviewQueue.length}`}
              savedAttempt={
                reviewAttempt?.taskId === currentReviewTask.id ? reviewAttempt.attempt : undefined
              }
              onCheck={(attempt) => {
                saveAttempt(currentReviewTask.id, attempt)
                setReviewAttempt({ taskId: currentReviewTask.id, attempt })
              }}
              nextLabel={wrongTasks.length === 0 ? 'Zakończ powtórkę' : 'Następne błędne zadanie'}
              onNext={handleNextReview}
              onRetry={() => {
                setReviewAttempt(null)
                setReviewNonce((n) => n + 1)
              }}
            />
          </>
        ) : (
          <section className="flex flex-col items-start gap-4 rounded-lg border bg-card p-6 shadow-sm md:p-8">
            <div className="flex items-center gap-3 text-primary">
              <CheckCircle2 aria-hidden="true" className="size-6 shrink-0" />
              <h2 className="text-xl font-semibold">
                Wszystkie błędne zadania zostały rozwiązane poprawnie!
              </h2>
            </div>
            <p className="text-muted-foreground">
              Lista błędnych zadań jest teraz pusta. Możesz wrócić do nauki lub uruchomić próbny arkusz.
            </p>
            <Button size="lg" onClick={exitReview}>
              <ArrowLeft aria-hidden="true" />
              Wróć do ekranu głównego
            </Button>
          </section>
        )}
      </div>
    )
  }

  return (
    <>
      <ProgressHeader tasks={orderedTasks} progress={progress} onReset={handleReset} />

      <div className="flex flex-wrap gap-3">
        <Button
          variant={wrongTasks.length > 0 ? 'destructive' : 'outline'}
          size="lg"
          disabled={wrongTasks.length === 0}
          onClick={startReview}
        >
          <AlertCircle aria-hidden="true" />
          Powtórz błędne zadania ({wrongTasks.length})
        </Button>

        <Button variant="outline" size="lg" onClick={() => setMode('exam')}>
          <ClipboardCheck aria-hidden="true" />
          Próbny arkusz (25 zadań · 90 min)
        </Button>
      </div>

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
