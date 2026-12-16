'use client'

import { useState } from 'react'
import { ArrowRight, Check, RotateCcw, Shuffle, X } from 'lucide-react'
import { MathText } from '@/components/math-text'
import { TaskDiagram } from '@/components/task-diagram'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { TaskAttempt } from '@/lib/use-progress'
import type { Task } from '@/lib/task-schema'

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export function Explanation({ text }: { text: string }) {
  const steps = text
    .split('\n')
    .map((step) => step.trim())
    .filter(Boolean)
  if (steps.length === 0) return null
  if (steps.length === 1) {
    return (
      <p className="leading-relaxed text-secondary-foreground">
        <MathText text={steps[0]} />
      </p>
    )
  }
  return (
    <ol className="flex list-decimal flex-col gap-2 pl-5 leading-relaxed text-secondary-foreground marker:font-mono marker:text-muted-foreground">
      {steps.map((step, index) => (
        <li key={index}>
          <MathText text={step} />
        </li>
      ))}
    </ol>
  )
}

type TaskCardProps = {
  task: Task
  label: string
  savedAttempt?: TaskAttempt
  onCheck: (attempt: TaskAttempt) => void
  onNext: () => void
  onRandom?: () => void
  nextLabel?: string
  onRetry?: () => void
}

export function TaskCard({
  task,
  label,
  savedAttempt,
  onCheck,
  onNext,
  onRandom,
  nextLabel = 'Następne zadanie',
  onRetry,
}: TaskCardProps) {
  const [selected, setSelected] = useState<number | null>(savedAttempt?.selected ?? null)
  const checked = savedAttempt !== undefined
  const shownSelection = checked ? savedAttempt.selected : selected

  return (
    <section
      aria-labelledby={`task-${task.id}-title`}
      className="flex flex-col gap-6 rounded-lg border bg-card p-5 shadow-sm md:p-8"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
        <p className="shrink-0 rounded-sm bg-secondary px-2 py-1 font-mono text-xs text-secondary-foreground">
          {task.points} pkt
        </p>
      </div>

      <TaskDiagram svg={task.svg} />

      <h2 id={`task-${task.id}-title`} className="text-pretty text-xl font-medium leading-relaxed md:text-2xl">
        <MathText text={task.question} />
      </h2>

      <fieldset className="flex flex-col gap-3" disabled={checked}>
        <legend className="sr-only">Wybierz odpowiedź</legend>
        {task.options.map((option, index) => {
          const isSelected = shownSelection === index
          const isCorrect = index === task.correct_answer
          return (
            <label
              key={index}
              className={cn(
                'flex cursor-pointer items-center gap-4 rounded-md border bg-card p-4 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                !checked && 'hover:border-primary',
                !checked && isSelected && 'border-primary bg-accent',
                checked && 'cursor-default',
                checked && isCorrect && 'border-primary bg-accent',
                checked && isSelected && !isCorrect && 'border-destructive',
              )}
            >
              <input
                type="radio"
                name={`task-${task.id}`}
                value={index}
                checked={isSelected}
                onChange={() => setSelected(index)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-semibold',
                  (isSelected || (checked && isCorrect)) && 'border-primary bg-primary text-primary-foreground',
                  checked && isSelected && !isCorrect && 'border-destructive bg-destructive text-destructive-foreground',
                )}
              >
                {LETTERS[index]}
              </span>
              <span className="flex-1 font-mono text-base">
                <MathText text={option} />
              </span>
              {checked && isCorrect && <Check aria-label="Poprawna odpowiedź" className="size-5 text-primary" />}
              {checked && isSelected && !isCorrect && (
                <X aria-label="Twoja błędna odpowiedź" className="size-5 text-destructive" />
              )}
            </label>
          )
        })}
      </fieldset>

      {!checked ? (
        <Button
          size="lg"
          className="self-start"
          disabled={selected === null}
          onClick={() => {
            if (selected === null) return
            onCheck({ selected, correct: selected === task.correct_answer })
          }}
        >
          Sprawdź odpowiedź
        </Button>
      ) : (
        <div className="flex flex-col gap-5">
          <div
            role="status"
            className={cn(
              'flex flex-col gap-2 rounded-md border-l-4 bg-secondary p-4',
              savedAttempt.correct ? 'border-primary' : 'border-destructive',
            )}
          >
            <p className={cn('font-semibold', savedAttempt.correct ? 'text-primary' : 'text-destructive')}>
              {savedAttempt.correct
                ? `Dobrze! +${task.points} pkt`
                : `Niestety, poprawna odpowiedź to ${LETTERS[task.correct_answer]}.`}
            </p>
            <Explanation text={task.explanation} />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={onNext}>
              {nextLabel}
              <ArrowRight aria-hidden="true" />
            </Button>
            {!savedAttempt.correct && onRetry && (
              <Button size="lg" variant="outline" onClick={onRetry}>
                <RotateCcw aria-hidden="true" />
                Spróbuj ponownie
              </Button>
            )}
            {onRandom && (
              <Button size="lg" variant="outline" onClick={onRandom}>
                <Shuffle aria-hidden="true" />
                Losuj zadanie
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
