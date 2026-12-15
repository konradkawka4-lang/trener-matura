import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminLoginForm } from '@/components/admin/login-form'
import { ImportTasksForm } from '@/components/admin/import-form'
import { isAdmin, isAdminConfigured } from '@/lib/admin-session'
import { logout } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Panel admina – Trener Maturalny', robots: { index: false } }

export default async function AdminPage() {
  const configured = isAdminConfigured()
  const loggedIn = configured && (await isAdmin())

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Trener Maturalny · panel</p>
          <h1 className="text-3xl font-semibold tracking-tight">Dodawanie zadań</h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
            Wróć do zadań
          </Link>
          {loggedIn && (
            <form action={logout}>
              <button type="submit" className="text-muted-foreground underline-offset-4 hover:underline">
                Wyloguj
              </button>
            </form>
          )}
        </div>
      </header>

      {!configured ? (
        <p className="rounded-lg border bg-card p-6 leading-relaxed text-muted-foreground">
          Panel jest wyłączony: ustaw zmienną środowiskową <code className="font-mono">ADMIN_PASSWORD</code>.
        </p>
      ) : loggedIn ? (
        <ImportTasksForm />
      ) : (
        <AdminLoginForm />
      )}
    </main>
  )
}
