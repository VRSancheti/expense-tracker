import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { FileQuestion } from 'lucide-react'

import { EmptyState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { MockFooter } from '@/mockup/footer'
import { MockStateProvider } from '@/mockup/state'

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
})

function RootLayout() {
  return (
    <TooltipProvider>
      <MockStateProvider>
        <div className="flex min-h-svh flex-col">
          <div className="flex flex-1 flex-col">
            <Outlet />
          </div>
          <MockFooter />
        </div>
        <Toaster richColors position="top-center" />
      </MockStateProvider>
    </TooltipProvider>
  )
}

/** Shown for any unknown URL. */
export function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md">
        <EmptyState
          icon={<FileQuestion />}
          title="Page not found"
          description="The page you're looking for doesn't exist or has moved."
          action={
            <Button asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          }
        />
      </div>
    </main>
  )
}
