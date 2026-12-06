// MOCKUP ONLY. Lets the reviewer flip each screen between the states pages.md lists for it:
// data, loading, empty, load error, and server-side form errors.
// In the real app these come from TanStack Query (isPending / data / error) and from mutation errors.
import { useRouterState } from '@tanstack/react-router'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const LABELS = {
  data: 'Data',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
  'empty-month': 'None this month',
  submitting: 'Submitting',
  'wrong-password': 'Wrong password',
  'network-error': 'Network error',
  'email-taken': 'Email taken',
  'save-error': 'Save fails',
  'duplicate-name': 'Name taken',
} as const

export type MockState = keyof typeof LABELS

const Ctx = createContext<{ state: MockState; setState: (s: MockState) => void } | null>(null)

export function MockStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MockState>('data')
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  // Every screen starts in its normal "data" state.
  useEffect(() => setState('data'), [pathname])
  return <Ctx.Provider value={{ state, setState }}>{children}</Ctx.Provider>
}

export function useMockState(): MockState {
  return useContext(Ctx)?.state ?? 'data'
}

/** The current mock state, readable inside async callbacks (e.g. a form's onSubmit). */
export function useMockStateRef() {
  const state = useMockState()
  const ref = useRef(state)
  ref.current = state
  return ref
}

/** Pill at the bottom of a screen. Pass the states that make sense for that screen. */
export function MockStateSwitcher({ states = ['data', 'loading', 'empty', 'error'] }: { states?: MockState[] }) {
  const ctx = useContext(Ctx)
  if (!ctx) return null
  return (
    <div className="pointer-events-none sticky bottom-3 z-40 mt-6 flex justify-center">
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-dashed border-amber-500/60 bg-amber-50/95 px-3 py-1.5 text-xs text-amber-900 shadow-sm backdrop-blur dark:bg-amber-950/90 dark:text-amber-100">
        <span className="font-medium">Mockup state</span>
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          className="flex-wrap justify-center"
          value={ctx.state}
          onValueChange={(v) => v && ctx.setState(v as MockState)}
        >
          {states.map((s) => (
            <ToggleGroupItem key={s} value={s} className="h-7 px-2 text-xs">
              {LABELS[s]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  )
}
