import { createFileRoute, Outlet } from '@tanstack/react-router'
import { Wallet } from 'lucide-react'

import { ThemeToggle } from '@/components/theme-toggle'

// Real app: beforeLoad → if signed in, redirect to /dashboard (see auth.md).
export const Route = createFileRoute('/_auth')({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-6 bg-muted/40 p-4 py-10">
      <div className="absolute top-3 right-3">
        <ThemeToggle />
      </div>
      <div className="flex items-center gap-2 text-lg font-semibold">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Wallet className="size-5" />
        </span>
        Expense Tracker
      </div>
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </div>
  )
}
