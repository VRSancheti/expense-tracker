// MOCKUP ONLY. Lets the reviewer flip each screen between its data, loading, empty and error states.
// In the real app the state comes from TanStack Query (isPending / data / error).
import { useRouterState } from '@tanstack/react-router'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export type MockState = 'data' | 'loading' | 'empty' | 'error'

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

const LABELS: Record<MockState, string> = { data: 'Data', loading: 'Loading', empty: 'Empty', error: 'Error' }

/** Sticky pill at the bottom of a screen. Pass the states that make sense for that screen. */
export function MockStateSwitcher({ states = ['data', 'loading', 'empty', 'error'] }: { states?: MockState[] }) {
  const ctx = useContext(Ctx)
  if (!ctx) return null
  return (
    <div className="pointer-events-none sticky bottom-3 z-40 mt-6 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-dashed border-amber-500/60 bg-amber-50/95 px-3 py-1.5 text-xs text-amber-900 shadow-sm backdrop-blur dark:bg-amber-950/90 dark:text-amber-100">
        <span className="font-medium">Mockup state</span>
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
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
