import { createFileRoute, Outlet, useMatches } from '@tanstack/react-router'
import { Plus } from 'lucide-react'

import { AppSidebar } from '@/components/app-sidebar'
import { ExpenseDialogProvider, useExpenseDialog } from '@/components/expense-dialog'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { currentUser } from '@/mockup/data'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Page title shown in the app header. */
    title?: string
  }
}

// Real app: beforeLoad → getSession(); no session → redirect to /sign-in?redirect=<path> (see auth.md).
// The user then comes from route context instead of mock data.
export const Route = createFileRoute('/_app')({
  component: AppLayout,
})

function AppLayout() {
  return (
    <SidebarProvider>
      <ExpenseDialogProvider>
        <AppSidebar user={currentUser} />
        <SidebarInset>
          <AppHeader />
          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4 md:p-6">
            <Outlet />
          </main>
        </SidebarInset>
      </ExpenseDialogProvider>
    </SidebarProvider>
  )
}

function AppHeader() {
  const { openNew } = useExpenseDialog()
  const title = useMatches({
    select: (matches) => [...matches].reverse().find((m) => m.staticData.title)?.staticData.title,
  })
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur md:px-6">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
      <h1 className="truncate text-base font-semibold">{title}</h1>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <Button onClick={openNew} aria-label="Add expense">
          <Plus />
          <span className="hidden sm:inline">Add expense</span>
        </Button>
      </div>
    </header>
  )
}
