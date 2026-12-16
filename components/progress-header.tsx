'use client'

import { RotateCcw } from 'lucide-react'
import { CkeFormulasLink } from '@/components/cke-formulas-link'
import { Button } from '@/components/ui/button'
import type { Progress } from '@/lib/use-progress'
import type { Task } from '@/lib/task-schema'

type ProgressHeaderProps = {
  tasks: Task[]
  progress: Progress
  onReset: () => void
}

export function ProgressHeader({ tasks, progress, onReset }: ProgressHeaderProps) {
  const answered = tasks.filter((t) => progress[String(t.id)])
  const correct = answered.filter((t) => progress[String(t.id)].correct)
  const maxPoints = tasks.reduce((sum, t) => sum + t.points, 0)
  const earned = correct.reduce((sum, t) => sum + t.points, 0)
  const percent = tasks.length ? Math.round((answered.length / tasks.length) * 100) : 0

  return (
    <header className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            Trening zadań maturalnych
          </p>
          <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">
            Trener Maturalny – Matematyka (poziom podstawowy)
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CkeFormulasLink />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (window.confirm('Na pewno usunąć cały zapisany postęp?')) onReset()
            }}
            disabled={answered.length === 0}
          >
            <RotateCcw aria-hidden="true" />
            Resetuj postęp
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border bg-card p-4">
        <div className="flex items-baseline justify-between gap-4 text-sm">
          <span className="font-medium">
            Rozwiązane: {answered.length} / {tasks.length}
          </span>
          <span className="font-mono text-muted-foreground">
            {earned} / {maxPoints} pkt
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Postęp rozwiązywania zadań"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </header>
  )
}
