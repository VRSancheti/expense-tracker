// MOCKUP ONLY. Shows which branch and commit this build came from, plus a link back to the index.
import { Link } from '@tanstack/react-router'
import { LayoutGrid } from 'lucide-react'

const branch = import.meta.env.VITE_BRANCH || 'local'
const commit = (import.meta.env.VITE_COMMIT || 'dev').slice(0, 7)

export function MockFooter() {
  return (
    <footer className="border-t border-dashed px-4 py-3 text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <Link to="/" className="inline-flex items-center gap-1.5 font-medium hover:text-foreground">
          <LayoutGrid className="size-3.5" /> All screens
        </Link>
        <span className="font-mono">
          Design mockup · {branch} @ {commit}
        </span>
      </div>
    </footer>
  )
}
