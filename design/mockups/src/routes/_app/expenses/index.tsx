import { createColumnHelper, FlexRender, tableFeatures, useTable } from '@tanstack/react-table'
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarIcon,
  Ellipsis,
  FilterX,
  Pencil,
  Plus,
  ReceiptIndianRupee,
  Search,
  SearchX,
  Trash2,
} from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import type { DateRange } from 'react-day-picker'

import { DeleteExpenseButton, useExpenseDialog } from '@/components/expense-dialog'
import { EmptyState, ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  CategoryAvatar,
  CategoryBadge,
  PAYMENT_METHOD_KEYS,
  PAYMENT_METHODS,
  type PaymentMethod,
} from '@/lib/categories'
import { dateToIso, formatDate, formatINR, isoToDate, monthRange, todayIST } from '@/lib/format'
import { expensesSearchSchema, type ExpensesSearch } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { categories, expenses, listExpenses, type Expense } from '@/mockup/data'
import { MockStateSwitcher, useMockState } from '@/mockup/state'

export const Route = createFileRoute('/_app/expenses/')({
  staticData: { title: 'Expenses' },
  // Filters, sort and page live in the URL (see pages.md).
  validateSearch: expensesSearchSchema,
  component: ExpensesPage,
})

type SortKey = NonNullable<ExpensesSearch['sort']>

function useSetSearch() {
  const navigate = useNavigate({ from: Route.fullPath })
  return (patch: Partial<ExpensesSearch>, opts?: { keepPage?: boolean }) =>
    navigate({
      search: (prev) => ({ ...prev, ...(opts?.keepPage ? {} : { page: undefined }), ...patch }),
      replace: true,
    })
}

function ExpensesPage() {
  const search = Route.useSearch()
  const mock = useMockState()
  const { openNew, openEdit } = useExpenseDialog()
  const hasFilters = Boolean(search.from || search.to || search.categoryId || search.method || search.q)
  const result = listExpenses(search)

  // Mockup: "Save fails" opens the edit dialog with the save-failure alert showing.
  useEffect(() => {
    if (mock === 'save-error') openEdit(expenses[0])
  }, [mock, openEdit])

  let body
  if (mock === 'loading') body = <TableSkeleton />
  else if (mock === 'error') body = <ErrorState title="Couldn't load expenses." />
  else if (mock === 'empty' && !hasFilters)
    body = (
      <EmptyState
        icon={<ReceiptIndianRupee />}
        title="No expenses yet"
        description="Everything you spend shows up here, newest first."
        action={
          <Button onClick={openNew}>
            <Plus /> Add expense
          </Button>
        }
      />
    )
  else if (mock === 'empty' || result.totalCount === 0) body = <NoMatches />
  else body = <ExpensesResults result={result} search={search} />

  return (
    <>
      <FilterBar search={search} hasFilters={hasFilters} />
      {body}
      <MockStateSwitcher states={['data', 'loading', 'empty', 'error', 'save-error']} />
    </>
  )
}

// ---------- filters ----------

function FilterBar({ search, hasFilters }: { search: ExpensesSearch; hasFilters: boolean }) {
  const setSearch = useSetSearch()
  const [q, setQ] = useState(search.q ?? '')
  return (
    <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
      <InputGroup className="md:w-60">
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          placeholder="Search notes"
          aria-label="Search notes"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setSearch({ q: e.target.value || undefined })
          }}
        />
      </InputGroup>
      <div className="grid grid-cols-2 gap-2 md:flex">
        <DateRangeFilter from={search.from} to={search.to} onChange={(from, to) => setSearch({ from, to })} />
        <Select
          value={search.categoryId ?? 'all'}
          onValueChange={(v) => setSearch({ categoryId: v === 'all' ? undefined : v })}
        >
          <SelectTrigger className="w-full md:w-44" aria-label="Category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={search.method ?? 'all'}
          onValueChange={(v) => setSearch({ method: v === 'all' ? undefined : (v as PaymentMethod) })}
        >
          <SelectTrigger className="w-full md:w-40" aria-label="Payment method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All methods</SelectItem>
            {PAYMENT_METHOD_KEYS.map((m) => (
              <SelectItem key={m} value={m}>
                {PAYMENT_METHODS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setQ('')
              setSearch({ from: undefined, to: undefined, categoryId: undefined, method: undefined, q: undefined })
            }}
          >
            <FilterX /> Clear filters
          </Button>
        )}
      </div>
    </div>
  )
}

function DateRangeFilter({
  from,
  to,
  onChange,
}: {
  from?: string
  to?: string
  onChange: (from?: string, to?: string) => void
}) {
  const [open, setOpen] = useState(false)
  const today = todayIST()
  const presets = [
    { ...monthRange(today), label: 'This month' },
    { ...monthRange(today, -1), label: 'Last month' },
    { label: 'Last 3 months', from: monthRange(today, -2).from, to: monthRange(today).to },
    { label: 'This year', from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` },
  ]
  const preset = presets.find((p) => p.from === from && p.to === to)
  const label = preset
    ? preset.label
    : from && to
      ? `${formatDate(from)} – ${formatDate(to)}`
      : from
        ? `From ${formatDate(from)}`
        : to
          ? `Until ${formatDate(to)}`
          : 'All dates'
  const selected: DateRange | undefined = from
    ? { from: isoToDate(from), to: to ? isoToDate(to) : undefined }
    : undefined
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn('w-full justify-start font-normal md:w-auto', !from && !to && 'text-muted-foreground')}
        >
          <CalendarIcon />
          <span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-wrap gap-1 border-b p-2 sm:w-36 sm:flex-col sm:border-r sm:border-b-0">
            {presets.map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant={preset?.label === p.label ? 'secondary' : 'ghost'}
                className="justify-start"
                onClick={() => {
                  onChange(p.from, p.to)
                  setOpen(false)
                }}
              >
                {p.label}
              </Button>
            ))}
            <Button
              size="sm"
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onChange(undefined, undefined)
                setOpen(false)
              }}
            >
              All dates
            </Button>
          </div>
          <Calendar
            mode="range"
            selected={selected}
            defaultMonth={selected?.from}
            onSelect={(r) => onChange(r?.from ? dateToIso(r.from) : undefined, r?.to ? dateToIso(r.to) : undefined)}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

// ---------- results ----------

type Result = ReturnType<typeof listExpenses>

const features = tableFeatures({})
const col = createColumnHelper<typeof features, Expense>()

function ExpensesResults({ result, search }: { result: Result; search: ExpensesSearch }) {
  const sort: SortKey = search.sort ?? 'date'
  const dir = search.dir ?? 'desc'
  const from = (result.page - 1) * result.pageSize + 1
  const to = from + result.rows.length - 1
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p>
          <span className="text-muted-foreground">Total for current filters: </span>
          <span className="font-semibold tabular-nums">{formatINR(result.sumPaise)}</span>
          <span className="text-muted-foreground"> · {result.totalCount} expenses</span>
        </p>
        <MobileSort sort={sort} dir={dir} />
      </div>
      <ExpensesTable rows={result.rows} sort={sort} dir={dir} />
      <MobileList rows={result.rows} />
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Showing {from}–{to} of {result.totalCount}
        </p>
        <PageLinks page={result.page} pageCount={result.pageCount} />
      </div>
    </>
  )
}

function SortButton({
  label,
  sortKey,
  sort,
  dir,
  alignRight,
}: {
  label: string
  sortKey: SortKey
  sort: SortKey
  dir: 'asc' | 'desc'
  alignRight?: boolean
}) {
  const setSearch = useSetSearch()
  const active = sort === sortKey
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn('-mx-2 h-8', alignRight && 'ml-auto flex')}
      onClick={() => setSearch({ sort: sortKey, dir: active && dir === 'desc' ? 'asc' : 'desc' })}
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      {label}
      <Icon className={cn(!active && 'text-muted-foreground/60')} />
    </Button>
  )
}

function ExpensesTable({ rows, sort, dir }: { rows: Expense[]; sort: SortKey; dir: 'asc' | 'desc' }) {
  const { openEdit } = useExpenseDialog()
  const navigate = useNavigate()
  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('spentOn', {
          header: () => <SortButton label="Date" sortKey="date" sort={sort} dir={dir} />,
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{formatDate(info.getValue())}</span>,
        }),
        col.accessor('category', {
          header: () => <SortButton label="Category" sortKey="category" sort={sort} dir={dir} />,
          cell: (info) => <CategoryBadge category={info.getValue()} />,
        }),
        col.accessor('note', {
          header: 'Note',
          cell: (info) => (
            <span className="line-clamp-1 max-w-80">
              {info.getValue() ?? <span className="text-muted-foreground">—</span>}
            </span>
          ),
        }),
        col.accessor('paymentMethod', {
          header: 'Method',
          cell: (info) => PAYMENT_METHODS[info.getValue()],
        }),
        col.accessor('amountPaise', {
          header: () => <SortButton label="Amount" sortKey="amount" sort={sort} dir={dir} alignRight />,
          cell: (info) => (
            <span className="block text-right font-medium tabular-nums">{formatINR(info.getValue())}</span>
          ),
        }),
        col.display({
          id: 'actions',
          header: () => <span className="sr-only">Actions</span>,
          cell: ({ row }) => <RowMenu expense={row.original} onEdit={() => openEdit(row.original)} />,
        }),
      ]),
    [sort, dir, openEdit],
  )
  const table = useTable({ features, columns, data: rows, getRowId: (r) => r.id })

  return (
    <Card className="hidden py-0 md:block">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead key={header.id} className={cn(header.column.id === 'actions' && 'w-12')}>
                  {header.isPlaceholder ? null : <FlexRender header={header} />}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              className="cursor-pointer"
              onClick={(e) => {
                // React passes clicks from portals (the row menu and its Delete dialog) up to this
                // row even though they're drawn elsewhere in the page, so only react to clicks that
                // really happened inside the row, and not on its buttons.
                const target = e.target as HTMLElement
                if (!e.currentTarget.contains(target) || target.closest('button,a,[role=menu]')) return
                void navigate({ to: '/expenses/$expenseId', params: { expenseId: row.original.id } })
              }}
            >
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id}>
                  <FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}

function RowMenu({ expense, onEdit }: { expense: Expense; onEdit: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Expense actions">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/expenses/$expenseId" params={{ expenseId: expense.id }}>
            Open details
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DeleteExpenseButton
          expense={expense}
          trigger={
            <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
              <Trash2 /> Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileSort({ sort, dir }: { sort: SortKey; dir: 'asc' | 'desc' }) {
  const setSearch = useSetSearch()
  const options = [
    { value: 'date-desc', label: 'Newest first' },
    { value: 'date-asc', label: 'Oldest first' },
    { value: 'amount-desc', label: 'Highest amount' },
    { value: 'amount-asc', label: 'Lowest amount' },
    { value: 'category-asc', label: 'Category A–Z' },
  ]
  return (
    <Select
      value={`${sort}-${dir}`}
      onValueChange={(v) => {
        const [s, d] = v.split('-') as [SortKey, 'asc' | 'desc']
        setSearch({ sort: s, dir: d })
      }}
    >
      <SelectTrigger size="sm" className="md:hidden" aria-label="Sort">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function MobileList({ rows }: { rows: Expense[] }) {
  return (
    <Card className="divide-y py-0 md:hidden">
      {rows.map((e) => (
        <Link
          key={e.id}
          to="/expenses/$expenseId"
          params={{ expenseId: e.id }}
          className="flex items-center gap-3 px-3 py-3 active:bg-muted"
        >
          <CategoryAvatar category={e.category} />
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-medium">{e.note ?? e.category.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {e.category.name} · {PAYMENT_METHODS[e.paymentMethod]}
            </span>
          </span>
          <span className="grid text-right">
            <span className="text-sm font-medium tabular-nums">{formatINR(e.amountPaise)}</span>
            <span className="text-xs text-muted-foreground">{formatDate(e.spentOn)}</span>
          </span>
        </Link>
      ))}
    </Card>
  )
}

function PageLinks({ page, pageCount }: { page: number; pageCount: number }) {
  const router = useRouter()
  const navigate = useNavigate({ from: Route.fullPath })
  if (pageCount <= 1) return null
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1,
  )
  // Real <a href> for each page (so links can be opened in a new tab), client-side navigation on click.
  const linkProps = (p: number) => ({
    href: router.history.createHref(
      router.buildLocation({ to: '/expenses', search: (prev) => ({ ...prev, page: p }) }).href,
    ),
    onClick: (e: React.MouseEvent) => {
      e.preventDefault()
      void navigate({ search: (prev) => ({ ...prev, page: p }) })
    },
  })
  return (
    <Pagination className="mx-0 w-auto">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            {...linkProps(page - 1)}
            aria-disabled={page === 1}
            className={cn(page === 1 && 'pointer-events-none opacity-50')}
          />
        </PaginationItem>
        {pages.map((p, i) => (
          <Fragment key={p}>
            {i > 0 && p - pages[i - 1] > 1 && (
              <PaginationItem className="hidden sm:block">
                <PaginationEllipsis />
              </PaginationItem>
            )}
            <PaginationItem className="hidden sm:block">
              <PaginationLink {...linkProps(p)} isActive={p === page}>
                {p}
              </PaginationLink>
            </PaginationItem>
          </Fragment>
        ))}
        <PaginationItem>
          <PaginationNext
            {...linkProps(page + 1)}
            aria-disabled={page === pageCount}
            className={cn(page === pageCount && 'pointer-events-none opacity-50')}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

function NoMatches() {
  const setSearch = useSetSearch()
  return (
    <EmptyState
      icon={<SearchX />}
      title="No expenses match these filters"
      description="Try a wider date range or clear the filters."
      action={
        <Button
          variant="outline"
          onClick={() =>
            setSearch({ from: undefined, to: undefined, categoryId: undefined, method: undefined, q: undefined })
          }
        >
          <FilterX /> Clear filters
        </Button>
      }
    />
  )
}

function TableSkeleton() {
  return (
    <>
      <Skeleton className="h-5 w-72 max-w-full" />
      <Card className="gap-0 divide-y py-0">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="hidden h-5 w-28 rounded-full md:block" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </Card>
    </>
  )
}
