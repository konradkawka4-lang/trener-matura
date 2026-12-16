'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Clock, RotateCcw, X } from 'lucide-react'
import { CkeFormulasLink } from '@/components/cke-formulas-link'
import { MathText } from '@/components/math-text'
import { Explanation, LETTERS } from '@/components/task-card'
import { TaskDiagram } from '@/components/task-diagram'
import { Button } from '@/components/ui/button'
import type { Task } from '@/lib/task-schema'
import { cn } from '@/lib/utils'

const EXAM_TASK_COUNT = 25
const EXAM_DURATION_SECONDS = 90 * 60
const PASS_THRESHOLD_PERCENT = 30

type ExamResultItem = {
  taskId: number
  selected: number | null
  correct: boolean
}

type MockExamProps = {
  tasks: Task[]
  onFinish: (results: ExamResultItem[]) => void
  onExit: () => void
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function drawExamTasks(tasks: Task[], count = EXAM_TASK_COUNT): Task[] {
  if (tasks.length <= count) return shuffleArray(tasks)

  const bySection = new Map<string, Task[]>()
  for (const task of tasks) {
    const bucket = bySection.get(task.section)
    if (bucket) bucket.push(task)
    else bySection.set(task.section, [task])
  }

  const queues = shuffleArray(Array.from(bySection.values())).map((bucket) => shuffleArray(bucket))
  const picked: Task[] = []

  while (picked.length < count) {
    let addedInRound = false
    for (const queue of queues) {
      const next = queue.shift()
      if (next) {
        picked.push(next)
        addedInRound = true
        if (picked.length === count) break
      }
    }
    if (!addedInRound) break
  }

  return shuffleArray(picked)
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatPercent(percent: number): string {
  return `${Number(percent.toFixed(1)).toString().replace('.', ',')}%`
}

export function MockExam({ tasks, onFinish, onExit }: MockExamProps) {
  const [examTasks, setExamTasks] = useState<Task[]>(() => drawExamTasks(tasks))
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [phase, setPhase] = useState<'active' | 'finished'>('active')
  const [timedOut, setTimedOut] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(EXAM_DURATION_SECONDS)
  const [endTime, setEndTime] = useState(() => Date.now() + EXAM_DURATION_SECONDS * 1000)

  const answersRef = useRef(answers)
  answersRef.current = answers

  const examTasksRef = useRef(examTasks)
  examTasksRef.current = examTasks

  const finishedRef = useRef(false)

  const submitExam = useCallback(
    (isTimeout: boolean) => {
      if (finishedRef.current) return
      finishedRef.current = true
      setTimedOut(isTimeout)
      setPhase('finished')
      if (isTimeout) setSecondsLeft(0)

      const results: ExamResultItem[] = examTasksRef.current.map((task) => {
        const selected = answersRef.current[task.id] ?? null
        return {
          taskId: task.id,
          selected,
          correct: selected !== null && selected === task.correct_answer,
        }
      })
      onFinish(results)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [onFinish],
  )

  useEffect(() => {
    if (phase !== 'active') return
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining === 0) {
        submitExam(true)
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [phase, endTime, submitExam])

  const startNewExam = () => {
    finishedRef.current = false
    const freshTasks = drawExamTasks(tasks)
    setExamTasks(freshTasks)
    setAnswers({})
    setTimedOut(false)
    setSecondsLeft(EXAM_DURATION_SECONDS)
    setEndTime(Date.now() + EXAM_DURATION_SECONDS * 1000)
    setPhase('active')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const answeredCount = examTasks.filter((t) => answers[t.id] !== undefined).length

  const handleManualFinish = () => {
    const unanswered = examTasks.length - answeredCount
    if (
      unanswered > 0 &&
      !window.confirm(
        `Nie odpowiedziano jeszcze na ${unanswered} z ${examTasks.length} zadań. Czy na pewno zakończyć i sprawdzić arkusz?`,
      )
    ) {
      return
    }
    submitExam(false)
  }

  const handleExit = () => {
    if (
      phase === 'active' &&
      answeredCount > 0 &&
      !window.confirm('Przerwać próbny arkusz? Zaznaczone odpowiedzi nie zostaną sprawdzone.')
    ) {
      return
    }
    onExit()
  }

  if (phase === 'active') {
    const lowTime = secondsLeft <= 5 * 60
    return (
      <div className="flex flex-col gap-6">
        <div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card/95 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-0.5">
            <p className="font-mono text-xs uppercase tracking-widest text-primary">
              Próbny arkusz · {examTasks.length} zadań
            </p>
            <p className="text-sm font-medium">
              Odpowiedziano: {answeredCount} / {examTasks.length}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="timer"
              aria-live="off"
              aria-label={`Pozostały czas: ${formatClock(secondsLeft)}`}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-base font-semibold tabular-nums',
                lowTime
                  ? 'border-destructive bg-destructive/10 text-destructive'
                  : 'border-border bg-secondary text-foreground',
              )}
            >
              <Clock aria-hidden="true" className="size-4" />
              {formatClock(secondsLeft)}
            </div>

            <CkeFormulasLink />
            <Button variant="outline" size="sm" onClick={handleExit}>
              <ArrowLeft aria-hidden="true" />
              Wróć
            </Button>
            <Button size="sm" onClick={handleManualFinish}>
              Zakończ i sprawdź arkusz
            </Button>
          </div>
        </div>

        {tasks.length < EXAM_TASK_COUNT && (
          <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
            W bazie znajduje się obecnie {tasks.length} zadań – arkusz zawiera wszystkie dostępne zadania.
          </p>
        )}

        <div className="flex flex-col gap-6">
          {examTasks.map((task, taskIndex) => {
            const selected = answers[task.id]
            return (
              <section
                key={task.id}
                aria-labelledby={`exam-task-${task.id}-title`}
                className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm md:p-8"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    Zadanie {taskIndex + 1} z {examTasks.length} · {task.section}
                  </p>
                  <p className="shrink-0 rounded-sm bg-secondary px-2 py-1 font-mono text-xs text-secondary-foreground">
                    {task.points} pkt
                  </p>
                </div>

                <TaskDiagram svg={task.svg} />

                <h2
                  id={`exam-task-${task.id}-title`}
                  className="text-pretty text-lg font-medium leading-relaxed md:text-xl"
                >
                  <MathText text={task.question} />
                </h2>

                <fieldset className="flex flex-col gap-2.5">
                  <legend className="sr-only">Wybierz odpowiedź do zadania {taskIndex + 1}</legend>
                  {task.options.map((option, optionIndex) => {
                    const isSelected = selected === optionIndex
                    return (
                      <label
                        key={optionIndex}
                        className={cn(
                          'flex cursor-pointer items-center gap-4 rounded-md border bg-card p-3.5 transition-colors hover:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring',
                          isSelected && 'border-primary bg-accent',
                        )}
                      >
                        <input
                          type="radio"
                          name={`exam-task-${task.id}`}
                          value={optionIndex}
                          checked={isSelected}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [task.id]: optionIndex,
                            }))
                          }
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-semibold',
                            isSelected && 'border-primary bg-primary text-primary-foreground',
                          )}
                        >
                          {LETTERS[optionIndex]}
                        </span>
                        <span className="flex-1 font-mono text-base">
                          <MathText text={option} />
                        </span>
                      </label>
                    )
                  })}
                </fieldset>
              </section>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            Udzielono odpowiedzi na {answeredCount} z {examTasks.length} zadań.
          </p>
          <Button size="lg" onClick={handleManualFinish}>
            Zakończ i sprawdź arkusz
          </Button>
        </div>
      </div>
    )
  }

  const maxPoints = examTasks.reduce((sum, task) => sum + task.points, 0)
  const correctTasks = examTasks.filter((task) => answers[task.id] === task.correct_answer)
  const earnedPoints = correctTasks.reduce((sum, task) => sum + task.points, 0)
  const exactPercent = maxPoints > 0 ? (earnedPoints / maxPoints) * 100 : 0
  const passed = maxPoints > 0 && earnedPoints * 100 >= maxPoints * PASS_THRESHOLD_PERCENT
  const elapsedSeconds = EXAM_DURATION_SECONDS - secondsLeft

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="exam-summary-title"
        className="flex flex-col gap-6 rounded-lg border bg-card p-6 shadow-sm md:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs uppercase tracking-widest text-primary">
              Próbny arkusz · podsumowanie
            </p>
            <h2 id="exam-summary-title" className="text-2xl font-semibold tracking-tight md:text-3xl">
              Wynik egzaminu
            </h2>
            {timedOut && (
              <p className="text-sm text-muted-foreground">
                Czas (90:00) upłynął — arkusz został automatycznie zakończony i sprawdzony.
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onExit}>
            <ArrowLeft aria-hidden="true" />
            Wróć do nauki
          </Button>
        </div>

        <div
          role="status"
          className={cn(
            'flex items-start gap-3 rounded-md border-l-4 p-4',
            passed ? 'border-primary bg-accent text-foreground' : 'border-destructive bg-destructive/10 text-foreground',
          )}
        >
          {passed ? (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          ) : (
            <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
          )}
          <div className="flex flex-col gap-0.5">
            <p className={cn('font-semibold', passed ? 'text-primary' : 'text-destructive')}>
              {passed
                ? 'Próg zdawalności (30%) przekroczony – egzamin zdany!'
                : 'Próg zdawalności (30%) nieprzekroczony'}
            </p>
            <p className="text-sm text-muted-foreground">
              Do zdania matury z matematyki na poziomie podstawowym wymagane jest co najmniej 30% punktów.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border bg-background p-3.5">
            <p className="font-mono text-xs uppercase text-muted-foreground">Punkty</p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {earnedPoints} / {maxPoints} pkt
            </p>
          </div>
          <div className="rounded-md border bg-background p-3.5">
            <p className="font-mono text-xs uppercase text-muted-foreground">Wynik %</p>
            <p className={cn('mt-1 font-mono text-xl font-semibold', passed ? 'text-primary' : 'text-destructive')}>
              {formatPercent(exactPercent)}
            </p>
          </div>
          <div className="rounded-md border bg-background p-3.5">
            <p className="font-mono text-xs uppercase text-muted-foreground">Poprawne</p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {correctTasks.length} / {examTasks.length}
            </p>
          </div>
          <div className="rounded-md border bg-background p-3.5">
            <p className="font-mono text-xs uppercase text-muted-foreground">Czas pracy</p>
            <p className="mt-1 font-mono text-xl font-semibold">{formatClock(elapsedSeconds)}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={startNewExam}>
            <RotateCcw aria-hidden="true" />
            Nowy próbny arkusz
          </Button>
          <Button size="lg" variant="outline" onClick={onExit}>
            Wróć do ekranu głównego
          </Button>
        </div>
      </section>

      <div className="flex flex-col gap-4">
        <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Szczegółowy przegląd wszystkich pytań ({examTasks.length})
        </h3>

        {examTasks.map((task, taskIndex) => {
          const studentChoice = answers[task.id]
          const isUnanswered = studentChoice === undefined
          const isTaskCorrect = !isUnanswered && studentChoice === task.correct_answer

          return (
            <article
              key={task.id}
              className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm md:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  Zadanie {taskIndex + 1} z {examTasks.length} · {task.section}
                </p>
                <span
                  className={cn(
                    'rounded-sm px-2.5 py-1 font-mono text-xs font-medium',
                    isTaskCorrect
                      ? 'bg-accent text-primary'
                      : isUnanswered
                        ? 'bg-secondary text-muted-foreground'
                        : 'bg-destructive/10 text-destructive',
                  )}
                >
                  {isTaskCorrect
                    ? `Poprawna · +${task.points} pkt`
                    : isUnanswered
                      ? `Brak odpowiedzi · 0 / ${task.points} pkt`
                      : `Błędna · 0 / ${task.points} pkt`}
                </span>
              </div>

              <TaskDiagram svg={task.svg} />

              <h4 className="text-pretty text-lg font-medium leading-relaxed md:text-xl">
                <MathText text={task.question} />
              </h4>

              <div className="flex flex-col gap-2.5">
                {task.options.map((option, optionIndex) => {
                  const isStudentPick = studentChoice === optionIndex
                  const isCorrectOption = task.correct_answer === optionIndex
                  return (
                    <div
                      key={optionIndex}
                      className={cn(
                        'flex items-center gap-4 rounded-md border bg-card p-3.5',
                        isCorrectOption && 'border-primary bg-accent',
                        isStudentPick && !isCorrectOption && 'border-destructive',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-semibold',
                          isCorrectOption && 'border-primary bg-primary text-primary-foreground',
                          isStudentPick && !isCorrectOption && 'border-destructive bg-destructive text-destructive-foreground',
                        )}
                      >
                        {LETTERS[optionIndex]}
                      </span>
                      <span className="flex-1 font-mono text-base">
                        <MathText text={option} />
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        {isStudentPick && (
                          <span
                            className={cn(
                              'rounded-sm px-2 py-0.5 font-mono text-xs',
                              isCorrectOption
                                ? 'bg-primary/15 text-primary'
                                : 'bg-destructive/10 text-destructive',
                            )}
                          >
                            Twoja odpowiedź
                          </span>
                        )}
                        {isCorrectOption && (
                          <Check aria-label="Poprawna odpowiedź" className="size-5 text-primary" />
                        )}
                        {isStudentPick && !isCorrectOption && (
                          <X aria-label="Twoja błędna odpowiedź" className="size-5 text-destructive" />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div
                className={cn(
                  'flex flex-col gap-2 rounded-md border-l-4 bg-secondary p-4',
                  isTaskCorrect ? 'border-primary' : 'border-destructive',
                )}
              >
                <p className={cn('font-semibold', isTaskCorrect ? 'text-primary' : 'text-destructive')}>
                  {isTaskCorrect
                    ? `Dobrze! +${task.points} pkt`
                    : isUnanswered
                      ? `Nie udzielono odpowiedzi. Poprawna odpowiedź to ${LETTERS[task.correct_answer]}.`
                      : `Wybrano ${LETTERS[studentChoice]}, a poprawna odpowiedź to ${LETTERS[task.correct_answer]}.`}
                </p>
                <Explanation text={task.explanation} />
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
