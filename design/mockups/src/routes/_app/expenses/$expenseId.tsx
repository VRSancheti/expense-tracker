import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft, FileQuestion, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'

import { DeleteExpenseButton } from '@/components/expense-dialog'
import { ExpenseForm } from '@/components/expense-form'
import { EmptyState, ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { CategoryBadge, PAYMENT_METHODS } from '@/lib/categories'
import { formatDate, formatDateTime, formatINR } from '@/lib/format'
import { getExpense, type Expense } from '@/mockup/data'
import { MockStateSwitcher, useMockState } from '@/mockup/state'

export const Route = createFileRoute('/_app/expenses/$expenseId')({
  staticData: { title: 'Expense' },
  component: ExpenseDetailPage,
})

function ExpenseDetailPage() {
  const { expenseId } = Route.useParams()
  const mock = useMockState()
  const expense = getExpense(expenseId)
  const router = useRouter()

  let body
  if (mock === 'loading') body = <DetailSkeleton />
  else if (mock === 'error') body = <ErrorState title="Couldn't load this expense." />
  else if (mock === 'empty' || !expense)
    body = (
      <EmptyState
        icon={<FileQuestion />}
        title="Expense not found"
        description="This expense doesn't exist or was deleted."
        action={
          <Button asChild>
            <Link to="/expenses">Back to expenses</Link>
          </Button>
        }
      />
    )
  else body = <ExpenseDetail key={expense.id} expense={expense} />

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          onClick={() => (router.history.canGoBack() ? router.history.back() : router.navigate({ to: '/expenses' }))}
        >
          <ArrowLeft /> Back to expenses
        </Button>
      </div>
      {body}
      <MockStateSwitcher states={['data', 'loading', 'empty', 'error', 'save-error']} />
    </div>
  )
}

function ExpenseDetail({ expense: e }: { expense: Expense }) {
  const [editing, setEditing] = useState(false)
  const navigate = useNavigate()
  const mock = useMockState()
  // Mockup: "Save fails" opens the edit form with the save-failure alert showing.
  useEffect(() => {
    if (mock === 'save-error') setEditing(true)
  }, [mock])

  if (editing) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Edit expense</CardTitle>
          <CardDescription>Changes are saved when you press Save changes.</CardDescription>
        </CardHeader>
        <CardContent>
          <ExpenseForm expense={e} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
        </CardContent>
      </Card>
    )
  }

  const rows: [string, React.ReactNode][] = [
    ['Date', formatDate(e.spentOn)],
    ['Category', <CategoryBadge key="c" category={e.category} />],
    ['Payment method', PAYMENT_METHODS[e.paymentMethod]],
    ['Note', e.note ?? <span className="text-muted-foreground">No note</span>],
  ]
  return (
    <Card>
      <CardHeader>
        <CardDescription>Amount</CardDescription>
        <CardTitle className="text-4xl font-semibold tabular-nums">{formatINR(e.amountPaise)}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[8rem_1fr] items-start gap-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <Separator className="my-4" />
        <p className="text-xs text-muted-foreground">
          Added {formatDateTime(e.createdAt)}
          {e.updatedAt !== e.createdAt && ` · Last edited ${formatDateTime(e.updatedAt)}`}
        </p>
      </CardContent>
      <CardFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <DeleteExpenseButton expense={e} onDeleted={() => void navigate({ to: '/expenses' })} />
        <Button onClick={() => setEditing(true)} className="w-full sm:w-auto">
          <Pencil /> Edit
        </Button>
      </CardFooter>
    </Card>
  )
}

function DetailSkeleton() {
  return (
    <Card>
      <CardHeader className="gap-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-48" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 flex-1" />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
