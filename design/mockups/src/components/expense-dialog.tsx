import { useLocation } from '@tanstack/react-router'
import { Trash2 } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { ExpenseForm } from '@/components/expense-form'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useIsMobile } from '@/hooks/use-mobile'
import { formatDate, formatINR } from '@/lib/format'
import type { Expense } from '@/mockup/data'

type Ctx = { openNew: () => void; openEdit: (expense: Expense) => void }
const ExpenseDialogContext = createContext<Ctx | null>(null)

export function useExpenseDialog(): Ctx {
  const ctx = useContext(ExpenseDialogContext)
  if (!ctx) throw new Error('useExpenseDialog must be used inside ExpenseDialogProvider')
  return ctx
}

/** Add / edit expense: a dialog on desktop, a bottom sheet on mobile. Opened from anywhere in the app shell. */
export function ExpenseDialogProvider({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  // Close when the user navigates away (e.g. browser Back), since the app shell stays mounted.
  const pathname = useLocation({ select: (l) => l.pathname })
  useEffect(() => setOpen(false), [pathname])
  const [expense, setExpense] = useState<Expense | undefined>()
  const [formKey, setFormKey] = useState(0)

  const openNew = useCallback(() => {
    setExpense(undefined)
    setFormKey((k) => k + 1)
    setOpen(true)
  }, [])
  const openEdit = useCallback((e: Expense) => {
    setExpense(e)
    setFormKey((k) => k + 1)
    setOpen(true)
  }, [])

  const title = expense ? 'Edit expense' : 'Add expense'
  const description = expense
    ? `${formatINR(expense.amountPaise)} on ${formatDate(expense.spentOn)}`
    : 'Amounts are in Indian rupees.'
  const body = (
    <>
      <ExpenseForm key={formKey} expense={expense} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
      {expense && (
        <div className="mt-4 border-t pt-4">
          <DeleteExpenseButton expense={expense} onDeleted={() => setOpen(false)} />
        </div>
      )}
    </>
  )

  return (
    <ExpenseDialogContext.Provider value={{ openNew, openEdit }}>
      {children}
      {isMobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="bottom" className="max-h-[92svh] overflow-y-auto rounded-t-xl">
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>{description}</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-6">{body}</div>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            {body}
          </DialogContent>
        </Dialog>
      )}
    </ExpenseDialogContext.Provider>
  )
}

/** "Delete expense" with a confirmation step. Deletion is permanent (no undo). */
export function DeleteExpenseButton({
  expense,
  onDeleted,
  trigger,
}: {
  expense: Expense
  onDeleted?: () => void
  trigger?: ReactNode
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button type="button" variant="ghost" className="text-destructive hover:text-destructive">
            <Trash2 /> Delete expense
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
          <AlertDialogDescription>
            {formatINR(expense.amountPaise)} · {expense.category.name} · {formatDate(expense.spentOn)}
            {expense.note ? ` · “${expense.note}”` : ''}. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              toast.success('Expense deleted')
              onDeleted?.()
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
