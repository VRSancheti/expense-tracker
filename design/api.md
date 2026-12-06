# Server functions

All app data goes through **TanStack Start server functions** (`createServerFn`) in
`src/server/*.ts`, called from TanStack Query (`queryOptions` for reads, `useMutation` for writes).
Auth actions (sign up, sign in, password, delete account) use better-auth's client and API
instead; see `auth.md`.

## Rules that apply to every function

- **Auth:** every function below uses `authMiddleware` (see `auth.md`). No session → 401.
  `userId` always comes from the session, **never from the input**.
- **Validation:** every input is parsed with the zod schema shown (`.inputValidator(schema)`).
  Invalid input → 400 with zod's field errors.
- **Scoping:** every Prisma query includes `userId` in its `where`. A row that doesn't exist *or*
  belongs to someone else → `NotFound` (404).
- **Money** crosses the wire as integer paise (`amountPaise`). The form converts rupees to paise
  with string arithmetic (`"1250.5"` → `125050`), never floating-point maths.
- **Dates** cross the wire as `"YYYY-MM-DD"` strings and are stored in a Postgres `date` column.
  "Today" is computed in Asia/Kolkata on the server.
- **Errors** are returned as `{ code, message, fieldErrors? }` with codes `UNAUTHORIZED`,
  `NOT_FOUND`, `VALIDATION`, `CONFLICT`, `INTERNAL`.

## Shared zod pieces

```ts
const id = z.cuid()
const isoDate = z.iso.date() // "YYYY-MM-DD"
const paymentMethod = z.enum(['CASH', 'UPI', 'CARD', 'OTHER'])
const categoryColor = z.enum(['orange', 'green', 'blue', 'pink', 'yellow', 'violet', 'red', 'cyan', 'teal', 'slate'])
const categoryIcon = z.enum(['utensils', 'shopping-basket', 'car', 'shopping-bag', 'receipt', 'house',
  'heart-pulse', 'clapperboard', 'circle-ellipsis', 'plane', 'graduation-cap', 'gift', 'fuel',
  'smartphone', 'paw-print', 'dumbbell'])
const amountPaise = z.int().min(1).max(1_000_000_000) // ₹0.01 to ₹1 crore
const note = z.string().trim().max(200).transform((s) => s || null).nullable()
const categoryName = z.string().trim().min(1).max(40)

// spentOn: valid date, from 2000-01-01 to 1 year after today (IST)
const spentOn = isoDate
  .refine((d) => d >= '2000-01-01', "Date can't be before 1 Jan 2000")
  .refine(notMoreThanOneYearAhead, 'Date can be at most 1 year ahead')
```

## Shared output types

```ts
type CategoryDTO = {
  id: string; name: string; color: CategoryColor; icon: CategoryIcon; isFallback: boolean
}
type ExpenseDTO = {
  id: string
  amountPaise: number
  spentOn: string            // "YYYY-MM-DD"
  paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'OTHER'
  note: string | null
  category: CategoryDTO
  createdAt: string          // ISO timestamp
  updatedAt: string
}
```

---

## Session

### `getSession`
- **Input:** none.
- **Output:** `{ user: { id, name, email, createdAt } } | null`
- **Auth:** public (it is how the route guards find out whether someone is signed in).
- **Tables:** `session`, `user` (via `auth.api.getSession`, usually from the cookie cache).

## Dashboard

### `getDashboard`
- **Input:** none (`z.object({})`). "This month", "last month" and "today" are computed on the server in Asia/Kolkata.
- **Output:**
  ```ts
  {
    month: { label: string; from: string; to: string }      // "December 2026", "2026-12-01", "2026-12-31"
    lastMonth: { label: string; from: string; to: string }  // "November 2026", "2026-11-01", "2026-11-30"
    monthTotalPaise: number          // this month, 1st to today
    lastMonthToDatePaise: number     // last month, 1st to the same day of the month (like-for-like)
    lastMonthToDateTo: string        // that same day, e.g. "2026-11-06" (clamped to the month's last day,
                                     // so 31 March compares with 1–28/29 February)
    lastMonthTotalPaise: number      // all of last month
    byCategory: Array<{ category: CategoryDTO; totalPaise: number; share: number }> // highest first, this month only, share 0–1
    recent: ExpenseDTO[]                                 // 5 most recent: spentOn desc, createdAt desc
    hasAnyExpenses: boolean
  }
  ```
- **Auth:** signed in; own data only.
- **Tables:** `expense` (three `aggregate` sums, one `groupBy` by `categoryId`, one `findMany` take 5), `category`.

## Expenses

### `listExpenses`
- **Input:**
  ```ts
  z.object({
    from: isoDate.optional(),
    to: isoDate.optional(),                 // inclusive; refine: from <= to
    categoryId: id.optional(),              // same name as the `categoryId` URL search param
    method: paymentMethod.optional(),
    q: z.string().trim().max(100).optional(),   // case-insensitive "contains" on note
    sort: z.enum(['date', 'amount', 'category']).default('date'),
    dir: z.enum(['asc', 'desc']).default('desc'),
    page: z.int().min(1).default(1),
  })
  ```
  The input is exactly the `/expenses` URL search params (same names), so the route passes its
  validated search straight through. Page size is fixed at 20 on the server. Ties are broken by
  `createdAt desc`, then `id`.
- **Output:**
  ```ts
  { rows: ExpenseDTO[]; page: number; pageSize: 20; totalCount: number; pageCount: number; sumPaise: number }
  ```
  `sumPaise` is the total of **all** rows matching the filters (not just this page).
- **Auth:** signed in; own data only. An unknown `categoryId` simply matches nothing.
- **Tables:** `expense` (`findMany`, `count`, `aggregate` in one transaction), `category` (join for sort by name and for the DTO).

### `getExpense`
- **Input:** `z.object({ id })`
- **Output:** `ExpenseDTO`
- **Auth:** signed in; own expense only, else `NOT_FOUND`.
- **Tables:** `expense`, `category`.

### `createExpense`
- **Input:**
  ```ts
  z.object({ amountPaise, spentOn, categoryId: id, paymentMethod, note: note.optional() })
  ```
- **Output:** `ExpenseDTO`
- **Auth:** signed in. `categoryId` must be one of the user's categories, else `VALIDATION`
  ("Choose a category"). The database's composite foreign key enforces this too.
- **Tables:** `category` (read), `expense` (insert).
- **Invalidates:** `dashboard`, `expenses`, `categories` (counts, totals, last used).

### `updateExpense`
- **Input:** `z.object({ id, amountPaise, spentOn, categoryId: id, paymentMethod, note: note.optional() })`
  (full replace, the form always sends every field).
- **Output:** `ExpenseDTO`
- **Auth:** signed in; own expense and own category only.
- **Tables:** `category` (read), `expense` (`updateMany where { id, userId }`, then read back; 0 rows → `NOT_FOUND`).
- **Invalidates:** `dashboard`, `expenses`, `expense(id)`, `categories` (counts and totals).

### `deleteExpense`
- **Input:** `z.object({ id })`
- **Output:** `{ id: string }`
- **Auth:** signed in; own expense only (`deleteMany where { id, userId }`; 0 rows → `NOT_FOUND`).
- **Tables:** `expense`.
- **Invalidates:** `dashboard`, `expenses`, `categories` (counts).

## Categories

### `listCategories`
- **Input:** none.
- **Output:**
  ```ts
  {
    categories: Array<CategoryDTO & { expenseCount: number; totalPaise: number }> // A to Z, Other last
    lastUsedCategoryId: string | null  // category of the most recently entered expense (createdAt desc);
                                       // the add-expense form defaults to it, else to Other
  }
  ```
- **Auth:** signed in; own data only. If the user has no categories at all (the sign-up hook
  failed), the defaults are created first.
- **Tables:** `category`, `expense` (`groupBy categoryId` for counts and totals, `findFirst` ordered by `createdAt desc` for `lastUsedCategoryId`).

### `createCategory`
- **Input:** `z.object({ name: categoryName, color: categoryColor, icon: categoryIcon })`
- **Output:** `CategoryDTO`
- **Auth:** signed in. `normalizedName` is computed on the server; a duplicate → `CONFLICT`
  ("You already have a category called Rent."). `isFallback` is always `false`.
- **Tables:** `category`.

### `updateCategory`
- **Input:** `z.object({ id, name: categoryName, color: categoryColor, icon: categoryIcon })`
- **Output:** `CategoryDTO`
- **Auth:** signed in; own category only. For the Other category, a changed name → `VALIDATION`
  ("The Other category can't be renamed"). Duplicate name → `CONFLICT`.
- **Tables:** `category`.
- **Invalidates:** `categories`, `dashboard`, `expenses` (names and colours appear there).

### `deleteCategory`
- **Input:** `z.object({ id, moveExpensesTo: id.optional() })`
- **Output:** `{ id: string; movedCount: number }`
- **Auth / rules:** signed in; own category only.
  - The Other category → `VALIDATION` ("The Other category can't be deleted").
  - If it has expenses and `moveExpensesTo` is missing → `CONFLICT` with `{ expenseCount }`, so
    the UI can ask where to move them.
  - `moveExpensesTo` must be another of the user's own categories, not the one being deleted.
  - In one transaction: `expense.updateMany({ where: { userId, categoryId: id }, data: { categoryId: moveExpensesTo } })`,
    then `category.deleteMany({ where: { id, userId } })`.
- **Tables:** `category`, `expense`.
- **Invalidates:** `categories`, `dashboard`, `expenses`.

## Query keys (TanStack Query)

| Key | Function |
|---|---|
| `['session']` | `getSession` |
| `['dashboard']` | `getDashboard` |
| `['expenses', search]` | `listExpenses` (uses `placeholderData: keepPreviousData` so the table doesn't flash) |
| `['expense', id]` | `getExpense` |
| `['categories']` | `listCategories` |

Route loaders call `queryClient.ensureQueryData(...)` so data is fetched during server-side
rendering and navigation, and components read it with `useSuspenseQuery`.
