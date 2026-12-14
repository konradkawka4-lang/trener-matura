'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { addTasks, type ActionState } from '@/app/admin/actions'
import { cn } from '@/lib/utils'

const EXAMPLE = `[
  {
    "section": "Planimetria",
    "question": "Obwód kwadratu o przekątnej 4√2 jest równy:",
    "options": ["16", "8", "16√2", "32"],
    "correct_answer": 0,
    "explanation": "Bok a = d/√2 = 4, więc obwód = 4a = 16.",
    "points": 1
  }
]`

export function ImportTasksForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(addTasks, null)

  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg border bg-card p-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="json" className="text-sm font-medium">
          Tablica zadań w formacie JSON
        </label>
        <p id="json-help" className="text-sm leading-relaxed text-muted-foreground">
          Wymagane pola: <code className="font-mono">section</code>, <code className="font-mono">question</code>,{' '}
          <code className="font-mono">options</code> (2–6 odpowiedzi) i{' '}
          <code className="font-mono">correct_answer</code> (indeks od 0, czyli A = 0). Opcjonalne:{' '}
          <code className="font-mono">explanation</code>, <code className="font-mono">points</code>. Działa też format
          z <code className="font-mono">category</code>, odpowiedziami <code className="font-mono">{'{ "A": … }'}</code>,
          literą w <code className="font-mono">correct_answer</code> i tablicą{' '}
          <code className="font-mono">steps</code>. Wzory zapisuj w LaTeX między znakami{' '}
          <code className="font-mono">$…$</code>. Maks. 100 zadań naraz.
        </p>
        <textarea
          id="json"
          name="json"
          required
          rows={16}
          spellCheck={false}
          aria-describedby="json-help"
          placeholder={EXAMPLE}
          className="rounded-md border bg-background p-3 font-mono text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {state && (
        <p
          role={state.ok ? 'status' : 'alert'}
          className={cn('text-sm font-medium', state.ok ? 'text-primary' : 'text-destructive')}
        >
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="self-start">
        {pending ? 'Zapisywanie…' : 'Dodaj zadania do bazy'}
      </Button>
    </form>
  )
}
