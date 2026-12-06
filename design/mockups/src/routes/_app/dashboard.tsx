import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChartPie, Plus, ReceiptIndianRupee } from 'lucide-react'
import { Label, Pie, PieChart } from 'recharts'

import { useExpenseDialog } from '@/components/expense-dialog'
import { EmptyState, ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { CATEGORY_COLORS, CategoryAvatar, PAYMENT_METHODS } from '@/lib/categories'
import { formatDate, formatINR } from '@/lib/format'
import { getDashboard, type Expense } from '@/mockup/data'
import { MockStateSwitcher, useMockState } from '@/mockup/state'

export const Route = createFileRoute('/_app/dashboard')({
  staticData: { title: 'Dashboard' },
  component: DashboardPage,
})

function DashboardPage() {
  const mock = useMockState()
  const { openNew } = useExpenseDialog()

  let content
  if (mock === 'loading') content = <DashboardSkeleton />
  else if (mock === 'error') content = <ErrorState title="Couldn't load your dashboard." />
  else if (mock === 'empty')
    content = (
      <EmptyState
        icon={<ReceiptIndianRupee />}
        title="No expenses yet"
        description="Add your first expense to see this month's total and where your money goes."
        action={
          <Button onClick={openNew}>
            <Plus /> Add your first expense
          </Button>
        }
      />
    )
  else content = <DashboardContent noExpensesThisMonth={mock === 'empty-month'} />

  return (
    <>
      {content}
      <MockStateSwitcher states={['data', 'loading', 'empty', 'empty-month', 'error']} />
    </>
  )
}

function DashboardContent({ noExpensesThisMonth }: { noExpensesThisMonth: boolean }) {
  const d = getDashboard({ noExpensesThisMonth })
  // Like for like: this month so far vs the same days of last month.
  const diff = d.monthTotalPaise - d.lastMonthToDatePaise
  const lastMonthName = d.lastMonth.label.split(' ')[0]
  const lastDay = Number(d.lastMonthToDateTo.slice(8))
  const lastMonthShort = formatDate(d.lastMonthToDateTo).split(' ')[1]
  const sameDays = lastDay === 1 ? `1 ${lastMonthShort}` : `1–${lastDay} ${lastMonthShort}`
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardDescription>This month · {d.month.label}</CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums sm:text-4xl">
            {formatINR(d.monthTotalPaise)}
          </CardTitle>
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <Link to="/expenses" search={{ from: d.month.from, to: d.month.to }}>
                Details
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          {diff <= 0 ? (
            <ArrowDownRight className="size-4 text-emerald-600" />
          ) : (
            <ArrowUpRight className="size-4 text-rose-600" />
          )}
          <span>
            {formatINR(Math.abs(diff))} {diff <= 0 ? 'less' : 'more'} than {sameDays}
          </span>
          <span className="text-muted-foreground/70">
            · {lastMonthName} total {formatINR(d.lastMonthTotalPaise)}
          </span>
        </CardContent>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Spending by category</CardTitle>
          <CardDescription>{d.month.label}</CardDescription>
        </CardHeader>
        <CardContent>
          {d.byCategory.length === 0 ? (
            <EmptyState
              icon={<ChartPie />}
              title="Nothing spent this month yet"
              description="Expenses you add this month will show up here."
            />
          ) : (
            <div className="grid items-center gap-6 sm:grid-cols-2">
              <CategoryDonut data={d.byCategory} totalPaise={d.monthTotalPaise} />
              <ul className="flex flex-col gap-1">
                {d.byCategory.map(({ category, totalPaise, share }) => (
                  <li key={category.id}>
                    <Link
                      to="/expenses"
                      search={{ categoryId: category.id, from: d.month.from, to: d.month.to }}
                      className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[category.color] }}
                      />
                      <span className="flex-1 truncate">{category.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{Math.round(share * 100)}%</span>
                      <span className="w-24 text-right font-medium tabular-nums">{formatINR(totalPaise)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Recent expenses</CardTitle>
          <CardDescription>Your 5 most recent</CardDescription>
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/expenses">
                View all <ArrowRight />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <ul className="-mx-2 flex flex-col">
            {d.recent.map((e) => (
              <RecentRow key={e.id} expense={e} />
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

function RecentRow({ expense: e }: { expense: Expense }) {
  return (
    <li>
      <Link
        to="/expenses/$expenseId"
        params={{ expenseId: e.id }}
        className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted"
      >
        <CategoryAvatar category={e.category} />
        <span className="grid min-w-0 flex-1">
          <span className="truncate text-sm font-medium">{e.note ?? e.category.name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {formatDate(e.spentOn)} · {PAYMENT_METHODS[e.paymentMethod]}
          </span>
        </span>
        <span className="text-sm font-medium tabular-nums">{formatINR(e.amountPaise)}</span>
      </Link>
    </li>
  )
}

function CategoryDonut({
  data,
  totalPaise,
}: {
  data: ReturnType<typeof getDashboard>['byCategory']
  totalPaise: number
}) {
  const chartData = data.map((d) => ({
    key: d.category.id,
    rupees: d.totalPaise / 100,
    fill: CATEGORY_COLORS[d.category.color],
  }))
  const config = Object.fromEntries(
    data.map((d) => [d.category.id, { label: d.category.name, color: CATEGORY_COLORS[d.category.color] }]),
  ) satisfies ChartConfig
  return (
    <ChartContainer config={config} className="mx-auto aspect-square w-full max-w-60">
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              nameKey="key"
              formatter={(v, _n, item) => (
                <div className="flex w-full items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: item.payload.fill }} />
                  <span className="text-muted-foreground">{config[item.payload.key]?.label}</span>
                  <span className="ml-auto font-medium tabular-nums">{formatINR(Math.round(Number(v) * 100))}</span>
                </div>
              )}
            />
          }
        />
        <Pie
          data={chartData}
          dataKey="rupees"
          nameKey="key"
          innerRadius="62%"
          strokeWidth={2}
          stroke="var(--background)"
        >
          <Label
            content={({ viewBox }) => {
              if (!viewBox || !('cx' in viewBox)) return null
              return (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 8} className="fill-muted-foreground text-xs">
                    Total
                  </tspan>
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 12} className="fill-foreground text-sm font-semibold">
                    {formatINR(totalPaise).replace(/\.\d\d$/, '')}
                  </tspan>
                </text>
              )
            }}
          />
        </Pie>
      </PieChart>
    </ChartContainer>
  )
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-5">
        <CardHeader className="gap-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
      </Card>
      <Card className="lg:col-span-3">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="grid items-center gap-6 sm:grid-cols-2">
          <Skeleton className="mx-auto aspect-square w-full max-w-52 rounded-full" />
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
