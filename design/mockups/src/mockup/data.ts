// MOCKUP ONLY. Dummy data and fake "server functions" with the same shapes as design/api.md.
// In the real app these are TanStack Start server functions backed by Prisma.
import type { Category, PaymentMethod } from '@/lib/categories'
import { addDays, monthRange, todayIST } from '@/lib/format'
import type { ExpensesSearch } from '@/lib/schemas'

export type Expense = {
  id: string
  amountPaise: number
  spentOn: string
  paymentMethod: PaymentMethod
  note: string | null
  category: Category
  createdAt: string
  updatedAt: string
}

// Deterministic pseudo-random numbers so the mockups look the same on every load.
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A cuid-shaped id ("c" + 24 lowercase letters/digits), like the real app's ids, so z.cuid() accepts it. */
function cuidFactory(seed: number) {
  const rand = mulberry32(seed)
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz'
  return () => 'c' + Array.from({ length: 24 }, () => chars[Math.floor(rand() * 36)]).join('')
}
const nextCategoryId = cuidFactory(7)
const nextExpenseId = cuidFactory(11)

export const currentUser = {
  // better-auth user ids are random strings, not cuids.
  id: 'rBq7Kd2xYt9LmW4pZs1vNe6H',
  name: 'Priya Sharma',
  email: 'priya@example.com', // same as the dev seed user in database.md
  createdAt: '2026-08-14T10:12:00.000Z',
}

// `key` is mockup-only, used to build the dummy data below.
const categoryDefs = [
  { key: 'food', name: 'Food & Dining', color: 'orange', icon: 'utensils', isFallback: false },
  { key: 'groc', name: 'Groceries', color: 'green', icon: 'shopping-basket', isFallback: false },
  { key: 'tran', name: 'Transport', color: 'blue', icon: 'car', isFallback: false },
  { key: 'shop', name: 'Shopping', color: 'pink', icon: 'shopping-bag', isFallback: false },
  { key: 'bill', name: 'Bills & Utilities', color: 'yellow', icon: 'receipt', isFallback: false },
  { key: 'rent', name: 'Rent', color: 'violet', icon: 'house', isFallback: false },
  { key: 'hlth', name: 'Health', color: 'red', icon: 'heart-pulse', isFallback: false },
  { key: 'ent', name: 'Entertainment', color: 'cyan', icon: 'clapperboard', isFallback: false },
  { key: 'trav', name: 'Travel', color: 'teal', icon: 'plane', isFallback: false },
  { key: 'other', name: 'Other', color: 'slate', icon: 'circle-ellipsis', isFallback: true },
] as const

const byKey: Record<string, Category> = {}
export const categories: Category[] = categoryDefs.map(({ key, ...c }) => {
  const category: Category = { id: nextCategoryId(), ...c }
  byKey[key] = category
  return category
})

const byId = Object.fromEntries(categories.map((c) => [c.id, c]))

type Template = { cat: string; notes: string[]; min: number; max: number; methods: PaymentMethod[] }
const daily: Template[] = [
  {
    cat: 'food',
    notes: [
      'Chai and samosa',
      'Swiggy – biryani',
      'Zomato – dosa',
      'Lunch at office canteen',
      'Dinner at Saravana Bhavan',
      'Haldiram’s snacks',
      'Filter coffee',
    ],
    min: 40,
    max: 650,
    methods: ['UPI', 'UPI', 'UPI', 'CASH', 'CARD'],
  },
  {
    cat: 'tran',
    notes: ['Auto to Andheri station', 'Uber to airport', 'Ola to office', 'Metro card recharge', 'Rapido bike'],
    min: 30,
    max: 900,
    methods: ['UPI', 'UPI', 'CASH'],
  },
  {
    cat: 'groc',
    notes: [
      'BigBasket order',
      'Blinkit – milk and bread',
      'Vegetables from the market',
      'DMart monthly stock',
      'Zepto order',
    ],
    min: 120,
    max: 3500,
    methods: ['UPI', 'UPI', 'CARD', 'CASH'],
  },
  {
    cat: 'shop',
    notes: [
      'Myntra – kurta',
      'Amazon – phone cover',
      'Flipkart – headphones',
      'Decathlon shoes',
      'Books from Crossword',
    ],
    min: 300,
    max: 6500,
    methods: ['CARD', 'UPI'],
  },
  {
    cat: 'ent',
    notes: [
      'PVR movie tickets',
      'BookMyShow – concert',
      'Netflix subscription',
      'Spotify Premium',
      'Bowling with friends',
    ],
    min: 119,
    max: 2500,
    methods: ['CARD', 'UPI'],
  },
  {
    cat: 'hlth',
    notes: ['Apollo Pharmacy', 'Doctor consultation', 'Gym protein', 'Blood test – Thyrocare'],
    min: 150,
    max: 2200,
    methods: ['UPI', 'CARD', 'CASH'],
  },
  {
    cat: 'other',
    notes: ['Gift for Ananya’s birthday', 'Donation – temple', 'Courier charges', ''],
    min: 50,
    max: 1500,
    methods: ['UPI', 'CASH', 'OTHER'],
  },
]

function buildExpenses(): Expense[] {
  const rand = mulberry32(42)
  const pick = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)]
  const today = todayIST()
  const out: Omit<Expense, 'id'>[] = []
  const add = (spentOn: string, cat: string, note: string, paise: number, method: PaymentMethod, hour: number) => {
    const createdAt = new Date(
      `${spentOn}T${String(hour).padStart(2, '0')}:${String(Math.floor(rand() * 60)).padStart(2, '0')}:00+05:30`,
    ).toISOString()
    out.push({
      spentOn,
      category: byKey[cat],
      note: note || null,
      amountPaise: paise,
      paymentMethod: method,
      createdAt,
      updatedAt: createdAt,
    })
  }
  // Monthly fixed costs for the last 4 months (on the 1st to 10th).
  for (let m = -3; m <= 0; m++) {
    const { from } = monthRange(today, m)
    const due = (day: number) => addDays(from, day - 1)
    if (due(1) <= today) add(due(1), 'rent', 'Flat rent – Koramangala', 2200000, 'UPI', 9)
    if (due(5) <= today) add(due(5), 'bill', 'BESCOM electricity bill', 180000 + Math.floor(rand() * 90000), 'UPI', 20)
    if (due(7) <= today) add(due(7), 'bill', 'Jio postpaid', 59900, 'CARD', 11)
    if (due(10) <= today) add(due(10), 'bill', 'ACT Fibernet broadband', 117800, 'CARD', 10)
  }
  // Day-to-day spending.
  for (let i = 0; i < 120; i++) {
    const back = Math.floor(rand() * 115)
    const spentOn = addDays(today, -back)
    const t = pick(daily.concat(daily.slice(0, 3))) // food, transport and groceries are most common
    const rupees = Math.round(t.min + rand() * (t.max - t.min))
    const paise = rand() < 0.2 ? rupees * 100 + 50 : rupees * 100
    add(spentOn, t.cat, pick(t.notes), paise, pick(t.methods), 8 + Math.floor(rand() * 14))
  }
  // One trip.
  add(addDays(today, -40), 'trav', 'IndiGo flight to Jaipur', 1245000, 'CARD', 22)
  add(addDays(today, -38), 'trav', 'Hotel in Jaipur, 2 nights', 864000, 'CARD', 13)

  out.sort((a, b) =>
    a.spentOn === b.spentOn ? b.createdAt.localeCompare(a.createdAt) : b.spentOn.localeCompare(a.spentOn),
  )
  return out.map((e) => ({ ...e, id: nextExpenseId() }))
}

export const expenses: Expense[] = buildExpenses()

// ---------- fake server functions (same inputs and outputs as api.md) ----------

/** `noExpensesThisMonth` is mockup-only: it hides this month's expenses to show that state. */
export function getDashboard({ noExpensesThisMonth = false } = {}) {
  const today = todayIST()
  const month = monthRange(today)
  const lastMonth = monthRange(today, -1)
  // Same day of last month, clamped to its last day (31 Mar → 28/29 Feb).
  const dayOfMonth = Number(today.slice(8, 10))
  const lastMonthDays = Number(lastMonth.to.slice(8, 10))
  const lastMonthToDateTo = addDays(lastMonth.from, Math.min(dayOfMonth, lastMonthDays) - 1)
  const all = noExpensesThisMonth ? expenses.filter((e) => e.spentOn < month.from) : expenses
  const inRange = (e: Expense, r: { from: string; to: string }) => e.spentOn >= r.from && e.spentOn <= r.to
  const sum = (xs: Expense[]) => xs.reduce((s, e) => s + e.amountPaise, 0)
  const thisMonth = all.filter((e) => inRange(e, month))
  const monthTotalPaise = sum(thisMonth)
  const lastMonthTotalPaise = sum(all.filter((e) => inRange(e, lastMonth)))
  const lastMonthToDatePaise = sum(all.filter((e) => inRange(e, { from: lastMonth.from, to: lastMonthToDateTo })))
  const totals = new Map<string, number>()
  for (const e of thisMonth) totals.set(e.category.id, (totals.get(e.category.id) ?? 0) + e.amountPaise)
  const byCategory = [...totals.entries()]
    .map(([id, totalPaise]) => ({
      category: byId[id],
      totalPaise,
      share: monthTotalPaise ? totalPaise / monthTotalPaise : 0,
    }))
    .sort((a, b) => b.totalPaise - a.totalPaise)
  return {
    month,
    lastMonth,
    monthTotalPaise,
    lastMonthToDatePaise,
    lastMonthToDateTo,
    lastMonthTotalPaise,
    byCategory,
    recent: all.slice(0, 5),
    hasAnyExpenses: all.length > 0,
  }
}

export const PAGE_SIZE = 20

export function listExpenses(search: ExpensesSearch) {
  const q = search.q?.toLowerCase()
  let rows = expenses.filter(
    (e) =>
      (!search.from || e.spentOn >= search.from) &&
      (!search.to || e.spentOn <= search.to) &&
      (!search.categoryId || e.category.id === search.categoryId) &&
      (!search.method || e.paymentMethod === search.method) &&
      (!q || (e.note ?? '').toLowerCase().includes(q)),
  )
  const sort = search.sort ?? 'date'
  const dir = search.dir === 'asc' ? 1 : -1
  rows = [...rows].sort((a, b) => {
    const primary =
      sort === 'amount'
        ? a.amountPaise - b.amountPaise
        : sort === 'category'
          ? a.category.name.localeCompare(b.category.name)
          : a.spentOn.localeCompare(b.spentOn)
    return primary !== 0 ? primary * dir : b.createdAt.localeCompare(a.createdAt)
  })
  const totalCount = rows.length
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const page = Math.min(search.page ?? 1, pageCount)
  return {
    rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    page,
    pageSize: PAGE_SIZE,
    totalCount,
    pageCount,
    sumPaise: rows.reduce((s, e) => s + e.amountPaise, 0),
  }
}

export function getExpense(id: string): Expense | undefined {
  return expenses.find((e) => e.id === id)
}

export function listCategories() {
  const sorted = [...categories].sort((a, b) =>
    a.isFallback === b.isFallback ? a.name.localeCompare(b.name) : a.isFallback ? 1 : -1,
  )
  const lastEntered = [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  return {
    categories: sorted.map((c) => {
      const mine = expenses.filter((e) => e.category.id === c.id)
      return { ...c, expenseCount: mine.length, totalPaise: mine.reduce((s, e) => s + e.amountPaise, 0) }
    }),
    lastUsedCategoryId: lastEntered?.category.id ?? null,
  }
}
