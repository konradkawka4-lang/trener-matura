'use client'

import { cn } from '@/lib/utils'
import type { Progress } from '@/lib/use-progress'
import type { Task } from '@/lib/task-schema'

type SectionTabsProps = {
  sections: string[]
  tasks: Task[]
  progress: Progress
  activeSection: string
  onSelect: (section: string) => void
}

export function SectionTabs({ sections, tasks, progress, activeSection, onSelect }: SectionTabsProps) {
  return (
    <nav aria-label="Działy">
      <ul className="flex flex-wrap gap-2">
        {sections.map((section) => {
          const inSection = tasks.filter((t) => t.section === section)
          const done = inSection.filter((t) => progress[String(t.id)]).length
          const active = section === activeSection
          return (
            <li key={section}>
              <button
                type="button"
                onClick={() => onSelect(section)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card text-foreground hover:border-primary hover:text-primary',
                )}
              >
                {section}
                <span className={cn('font-mono text-xs', active ? 'opacity-80' : 'text-muted-foreground')}>
                  {done}/{inSection.length}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
