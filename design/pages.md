# Pages

## Sitemap

```
/                     → redirects to /dashboard (signed in) or /sign-in (signed out)
├── /sign-in          public (signed-in users are sent to /dashboard)
├── /sign-up          public (signed-in users are sent to /dashboard)
└── (signed in only, app shell with sidebar)
    ├── /dashboard
    ├── /expenses                 ?from&to&categoryId&method&q&sort&dir&page
    │   └── /expenses/$expenseId
    ├── /categories
    └── /settings
(any unknown path)    → Not found page
```

The **Add / Edit expense** form is a dialog (desktop) or bottom sheet (mobile), opened from the
header's "Add expense" button on every app page and from rows on the Dashboard and Expenses
pages. It is a component, not a route. `/expenses/$expenseId` is the deep-linkable page for one
expense.

## Route files (TanStack Router, file-based, real app)

| Route | File | Notes |
|---|---|---|
| (root) | `src/routes/__root.tsx` | HTML shell, providers (Query, theme, toaster), `notFoundComponent`. |
| `/` | `src/routes/index.tsx` | `beforeLoad` only: redirect by session. |
| (layout) | `src/routes/_auth.tsx` | Centered card layout. `beforeLoad`: signed in → redirect to `/dashboard`. |
| `/sign-in` | `src/routes/_auth/sign-in.tsx` | Search: `redirect?` (where to go after sign-in). |
| `/sign-up` | `src/routes/_auth/sign-up.tsx` | |
| (layout) | `src/routes/_app.tsx` | Sidebar + header shell. `beforeLoad`: no session → redirect to `/sign-in?redirect=<current path>`. |
| `/dashboard` | `src/routes/_app/dashboard.tsx` | |
| `/expenses` | `src/routes/_app/expenses/index.tsx` | `validateSearch` with zod (see below). |
| `/expenses/$expenseId` | `src/routes/_app/expenses/$expenseId.tsx` | |
| `/categories` | `src/routes/_app/categories.tsx` | |
| `/settings` | `src/routes/_app/settings.tsx` | |

Mockup-only routes (not ported): `/` is the screen index (the real app's `/` just redirects) and
`/database` is the database review screen. In the mockups, `src/routes/` uses the same file names
as the table above.

## Shared layout

**App shell (`_app.tsx`).** Left sidebar on desktop; on mobile (< 768px) the sidebar is a slide-in
sheet opened from a menu button. Sidebar: app name ("Expense Tracker"), links to Dashboard, Expenses,
Categories, Settings; user's name and email at the bottom with a Sign out item. Header: menu
button (mobile), page title, light/dark toggle, **Add expense** button (icon-only on mobile).

**Formatting everywhere.** Money as `₹1,23,456.00` (en-IN, always 2 decimals). Dates as
`05 Dec 2026`. "Today" and "this month" are in Asia/Kolkata.

**Loading, empty and error states, generally.** Loading shows skeletons in the shape of the
content (not a full-page spinner). Errors show an inline alert with the message and a **Try
again** button that refetches. Mutations show a spinner on the submit button, disable the form's
fields, and show a toast on success; a failed save shows an error inside the form, which keeps
its values. In the mockups, a state switcher at the bottom of each screen shows every state the
screen lists, including server-side form errors.

---

## Sign in: `/sign-in`

- **Purpose:** Let an existing user sign in.
- **Access:** Public. Signed-in users are redirected to `/dashboard`.
- **Data shown:** Nothing from the database.
- **Actions:** Enter email and password → **Sign in**. On success go to the `redirect` search
  param only if it passes `safeRedirect` (see `auth.md`): it must match `^/(?![/\\])` (so
  `//evil.com` and `/\evil.com` are rejected), and `new URL(value, origin)` must have the app's
  origin. Otherwise go to `/dashboard`. Link to **Create an account** (`/sign-up`).
- **Validation:** Email must be a valid email; password required.
- **States:**
  - Loading: not applicable (no data); while submitting, the button shows a spinner and the form is disabled.
  - Empty: not applicable.
  - Error: "Incorrect email or password." above the form (same message for unknown email, so
    accounts can't be discovered). Network failure: "Couldn't reach the server. Try again." above
    the form. Too many attempts (rate limit): "Too many attempts. Wait a minute and try again."

## Sign up: `/sign-up`

- **Purpose:** Create an account.
- **Access:** Public. Signed-in users are redirected to `/dashboard`.
- **Data shown:** Nothing from the database.
- **Actions:** Enter name, email, password, confirm password → **Create account**. On success the
  user is signed in, their 9 default categories exist, and they land on `/dashboard`. Link to
  **Sign in** instead.
- **Validation:** Name 1 to 60 characters ("Name can be at most 60 characters"); valid email;
  password 8 to 128 characters; confirm must match ("Passwords don't match").
- **States:**
  - Loading: submitting state as on Sign in.
  - Empty: not applicable.
  - Error: "An account with this email already exists." under the email field; other failures
    (e.g. network) as an alert above the form.

## Dashboard: `/dashboard`

- **Purpose:** See at a glance how much has been spent this month and where it went.
- **Access:** Signed-in users; shows only their own data.
- **Data shown** (one `getDashboard` call):
  - **This month** total so far (e.g. "December 2026 · ₹48,215.00"), compared like for like
    with the same days of last month: "₹3,120.00 less than 1–6 Nov" (or "more than"), plus
    "November total ₹68,491.35". If today's day of the month doesn't exist in last month (e.g.
    31 March vs February), last month's whole month is used.
  - **Spending by category** for this month: donut chart in each category's colour, plus a list of
    categories with amount and share (%), highest first.
  - **Recent expenses**: the 5 most recent (by date, then entry time): category icon, note (or
    category name if no note), date, payment method, amount.
- **Actions:** **Add expense** (header). Click a recent expense → `/expenses/$expenseId`.
  **View all** → `/expenses`. Click a category in the list → `/expenses?categoryId=<id>&from=<1st of month>&to=<last of month>`.
- **States:**
  - Loading: skeleton cards for the total, the chart (circle) and 5 list rows.
  - Empty (no expenses at all): illustration-free empty card "No expenses yet" with an
    **Add your first expense** button. If there are expenses but none this month, the total shows
    ₹0.00 and the chart card says "Nothing spent this month yet"; recent expenses still show.
  - Error: alert "Couldn't load your dashboard." with **Try again**.

## Expenses: `/expenses`

- **Purpose:** Find, review and manage all expenses.
- **Access:** Signed-in users; only their own expenses.
- **Search params** (zod, all optional, kept in the URL so the view can be shared and survives refresh):
  `from`, `to` (`YYYY-MM-DD`, inclusive), `categoryId`, `method`
  (`CASH | UPI | CARD | OTHER`), `q` (note text, max 100), `sort` (`date | amount | category`,
  default `date`), `dir` (`asc | desc`, default `desc`), `page` (≥ 1, default 1). Page size is 20.
  These names are exactly the `listExpenses` input (see `api.md`).
- **Data shown:**
  - Filter bar: date range picker (with presets: This month, Last month, Last 3 months, This year),
    category select, payment method select, note search box, **Clear filters**.
  - "Total for current filters: ₹X · N expenses".
  - Table (TanStack Table, server-side sort and paging): Date, Category (badge with icon and colour),
    Note, Payment method, Amount (right-aligned). Row menu: Edit, Delete.
  - On mobile (< 768px) the same rows render as a stacked list: note and category on the left,
    amount and date on the right; tapping opens `/expenses/$expenseId`. A sort select replaces the
    clickable column headers.
  - Pagination: Previous / page numbers / Next, "Showing 21–40 of 132".
- **Actions:** Change filters (resets to page 1), sort by clicking Date, Category or Amount
  headers, page, **Add expense**, Edit (opens the expense dialog), Delete (confirm dialog → toast),
  click a row → `/expenses/$expenseId`.
- **States:**
  - Loading: table with 8 skeleton rows; filter bar stays usable. On page/sort/filter change, the
    previous rows stay visible but dimmed until the new page arrives.
  - Empty, no expenses at all: "No expenses yet" with **Add expense**.
  - Empty, filters match nothing: "No expenses match these filters" with **Clear filters**.
  - Error: alert "Couldn't load expenses." with **Try again**.

## Expense detail: `/expenses/$expenseId`

- **Purpose:** A linkable page for one expense, where it can be edited or deleted.
- **Access:** Signed-in users; only their own expense. Another user's id, or a deleted one, shows
  the not-found state (never "forbidden", so ids can't be probed).
- **Data shown:** Amount (large), date, category, payment method, note, "Added 03 Dec 2026, 9:41 pm"
  and "Last edited …" (IST).
- **Actions:** **Edit** (same form, inline on this page), **Delete** (confirm → toast → back to
  `/expenses`), **Back to expenses** (keeps the previous filters via browser history).
- **States:**
  - Loading: skeleton of the detail card.
  - Empty / not found: "This expense doesn't exist or was deleted." with **Back to expenses**.
  - Error: alert with **Try again**.

## Add / Edit expense (dialog / bottom sheet, not a route)

- **Fields** (TanStack Form + zod):
  - **Amount** (₹), required, more than 0, at most ₹1,00,00,000, up to 2 decimals; numeric keyboard on mobile.
  - **Date**, required, defaults to today (IST), date picker, from 1 Jan 2000 to 1 year ahead.
  - **Category**, required, select of the user's categories. Defaults to the category of the most
    recently entered expense (`lastUsedCategoryId` from `listCategories`), else Other.
  - **Payment method**, required, segmented control: Cash, UPI, Card, Other (default UPI).
  - **Note**, optional, max 200 characters, with a counter.
- **Actions:** **Save** (create or update → toast "Expense added" / "Expense updated", close,
  refresh affected queries), **Cancel**. In edit mode, a **Delete** button too.
- **States:** submitting (button spinner, fields disabled); field errors under each field; save
  failure as an alert inside the dialog (the form keeps its values).

## Categories: `/categories`

- **Purpose:** Manage the user's own categories.
- **Access:** Signed-in users; only their own categories.
- **Data shown:** List of categories (A to Z, Other last): colour dot and icon, name, number of
  expenses, and total spent all-time. Other shows a "Default" badge.
- **Actions:**
  - **New category**: dialog with name, colour (10 swatches), icon (16 icons).
  - **Edit**: same dialog. For Other, name is read-only.
  - **Delete** (not offered for Other): if the category has no expenses, a simple confirm. If it
    has expenses: "Move 12 expenses to:" select (defaults to Other), then **Move and delete**.
  - Click the expense count → `/expenses?categoryId=<id>`.
- **Validation:** Name 1 to 40 characters, unique (ignoring case): "You already have a category called Rent."
- **States:**
  - Loading: 6 skeleton rows.
  - Empty: can't normally happen (Other always exists), but if the list is empty it shows
    "No categories" with **New category**.
  - Error: alert with **Try again**.

## Settings: `/settings`

- **Purpose:** Manage the account.
- **Access:** Signed-in users; their own account only.
- **Data shown:** Name, email (read-only), member since.
- **Actions** (each form uses TanStack Form + zod; the button shows a spinner and the fields are
  disabled while saving):
  - **Profile**: change name (1 to 60 characters) → **Save**.
  - **Password**: current password (required), new password (8 to 128 characters), confirm (must
    match: "Passwords don't match") → **Change password**. Option (checked by default) "Sign out
    of other devices".
  - **Sessions**: **Sign out of all other devices**.
  - **Danger zone**: **Delete account**, a confirm dialog that requires typing the password;
    deletes the user and all their categories and expenses, then goes to `/sign-in`. A wrong
    password shows "Password is incorrect." under the field and keeps the dialog open.
- **States:**
  - Loading: skeleton of the profile card.
  - Empty: not applicable.
  - Error (loading the account): alert with **Try again**.
  - Save errors from the server appear under the field they're about: "Current password is
    incorrect." (Password), "Password is incorrect." (Delete account); other failures as an alert
    inside that form's card.

## Not found (root `notFoundComponent`)

- **Purpose:** Any unknown URL.
- **Access:** Everyone.
- **Data shown:** "Page not found" and a button to `/dashboard` (signed in) or `/sign-in`.
- **States:** none.

## Mockup-only screens

- **Index (`/`)**: list of every screen above with links, plus the Database screen.
- **Database (`/database`)**: renders the ER diagram from `design/database.md` and lists each
  table and its fields in plain language, readable on a phone.
