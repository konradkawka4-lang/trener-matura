import { Trainer } from '@/components/trainer'
import { getSections, getTasks } from '@/lib/tasks'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const tasks = await getTasks()
  const sections = getSections(tasks)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8 md:py-12">
      <Trainer tasks={tasks} sections={sections} />
    </main>
  )
}
