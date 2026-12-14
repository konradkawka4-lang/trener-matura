'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { login, type ActionState } from '@/app/admin/actions'

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(login, null)

  return (
    <form action={action} className="flex max-w-sm flex-col gap-4 rounded-lg border bg-card p-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-medium">
          Hasło administratora
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="h-10 rounded-md border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Logowanie…' : 'Zaloguj'}
      </Button>
    </form>
  )
}
