# Decisions and open questions

The reviewer answered the design questions on 05 Dec 2026, accepting the recommended answers
except where noted below.

An independent design review on 06 Dec 2026 led to D37–D44 and changes to D10 and D28.

## Decisions

| # | Decision | Reason |
|---|---|---|
| D1 | **Email and password only**; no OAuth. | Matches the brief; smallest auth surface. |
| D2 | **No email verification and no password reset by email.** | Both need a mail provider (keys, domain setup) that's out of scope. Planned as a follow-up (see F1). |
| D3 | **Settings page** with change name, change password, sign out other devices, delete account. | Users need a way to manage and remove their account and data. |
| D4 | **Sessions last 7 days**, renewed while active (better-auth defaults). | Sensible default for a personal app. |
| D5 | **9 default categories** at sign-up, including a protected **Other**. | Covers typical Indian household spending; Other is the safe place to move expenses. |
| D6 | Categories have a **colour and icon from fixed lists**. | Keeps the chart and table readable and consistent; no uploads. |
| D7 | **Deleting a category with expenses asks where to move them** (default Other); the database blocks deleting a category that still has expenses. | No expense is ever left without a category or deleted by accident. |
| D8 | **No category archiving.** | Delete-and-move covers the need; less complexity. |
| D9 | **Amount: more than ₹0, at most ₹1 crore, up to 2 decimals**, stored as integer paise (`Int`). | Paise rule from the brief; ₹1 crore (10⁹ paise) fits a 32-bit integer and covers any personal expense. |
| D10 | **Dates from 1 Jan 2000 to 1 year ahead.** The floor is also a database check. | Future dates let users log planned payments (e.g. next month's rent); both limits catch typos like 2062 or 0202. |
| D11 | **Note optional, max 200 characters.** | Enough for a description; keeps rows tidy. |
| D12 | **Payment methods: Cash, UPI, Card, Other**, a fixed Postgres enum. | Reviewer added **Other** to the brief's three. A fixed list keeps filters simple. |
| D13 | **Add/edit is a dialog (desktop) or bottom sheet (mobile)**, plus a deep-linkable `/expenses/$expenseId` page. | Fast entry from anywhere, and every expense still has a URL. |
| D14 | **Hard delete** of expenses after a confirm; no undo or soft delete. | Simpler; it's personal data with no audit need. |
| D15 | **"This month" is the calendar month in Asia/Kolkata**; the dashboard also shows last month for comparison. | Matches the brief's default time zone. |
| D16 | **Donut chart** for spending by category (shadcn Chart / Recharts), with a ranked list beside it. | A donut reads well for parts of a whole; the list gives exact numbers and works on small screens. |
| D17 | **Expenses table: sortable by date, amount, category; default newest first; 20 per page; filters, sort and page in the URL.** Server-side sorting and paging. | Shareable, refresh-safe views; scales beyond what the browser should hold. |
| D18 | **Note text search** in addition to the required filters. | Cheap to add, very useful ("swiggy"). |
| D19 | **"Total for current filters"** above the table. | Answers "how much on X between A and B?" directly. |
| D20 | **No CSV export** for now. | Out of scope; see F2. |
| D21 | **Time zone fixed to Asia/Kolkata** for everyone; no per-user setting. | Matches the brief; dates themselves are time-zone-free calendar dates anyway. |
| D22 | **Dates displayed as `05 Dec 2026`** (en-IN, `dd MMM yyyy`). | Unambiguous (no 05/12 vs 12/05 confusion). |
| D23 | **Mockups: auth screens are shown, but navigation is open**; "Sign in" goes to the dashboard. | Lets the reviewer reach every screen without a backend. |
| D24 | **Design branch is `claude/design`** with one PR. | Reviewer's choice; Pages deploys from `claude/*` branches. |
| D25 | **Same-owner rule enforced in the database**: expense (`categoryId`, `userId`) → category (`id`, `userId`) composite foreign key. | Defence in depth: even a bug in a server function can't attach someone else's category. |
| D26 | **Expense → category foreign key uses `NO ACTION`, not `RESTRICT`.** | Both block deleting a used category, but `NO ACTION` is checked at the end of the statement, so deleting a user (which cascades to categories and expenses together) doesn't fail. |
| D27 | **Category uniqueness uses a stored `normalizedName`** (trimmed, lowercased) with a unique index. | Prisma can't declare an index on `lower(name)`; a stored column keeps it visible in the schema. |
| D28 | **Check constraints `amountPaise > 0 AND amountPaise <= 1000000000` and `spentOn >= '2000-01-01'`** added as hand-written SQL in the first migration. | Prisma can't express check constraints; the database should still refuse amounts and dates the app would never accept. |
| D29 | **IDs are cuids** for app tables; better-auth generates its own ids. | Matches better-auth's string ids; not guessable or sequential. |
| D30 | **Prisma 7** (current stable, 7.10.x) with the `prisma-client` generator, `prisma.config.ts`, and the **Neon driver adapter** (`@prisma/adapter-neon`) at runtime with the pooled URL; migrations use the direct URL. | Prisma 7's recommended Neon setup. Prisma 8 is still a release candidate. |
| D31 | **Theme (light/dark)** follows the system by default with a toggle in the header, saved in local storage. | Required in the mockups; costs little to keep in the app. |
| D32 | **App name: "Expense Tracker"**. | Neutral placeholder; easy to change later. |
| D33 | **shadcn/ui style `radix-nova`** (Radix primitives, neutral colours, lucide icons, Geist font). | Current shadcn default; the mockups and the real app use the same `components.json` settings so components port as-is. |
| D34 | **Library versions are pinned by the mockups' `package-lock.json`**: React 19, Tailwind CSS 4, TanStack Router 1.170, TanStack Table 9, TanStack Form 1, zod 4, Recharts 3 (via shadcn Chart). The build phase starts from the same major versions. | Approved screens then port without API changes (TanStack Table 9's `useTable` / `tableFeatures` API differs from v8). |
| D35 | **shadcn's `cn` helper comes from the `cn` package** (`src/lib/utils.ts` re-exports it), exactly as the current shadcn CLI generates it. | Don't hand-edit generated components; the real app gets the same output from the CLI. |
| D36 | **Mockups use file-based routes with the same file names as the real app**, plus hash history (GitHub Pages) and two mockup-only routes (`/` index, `/database`). Mockup-only code lives in `src/mockup/`. | Route files and components port straight across; mock data and the state switcher are easy to drop. |
| D37 | **Sign-in `redirect` goes through one `safeRedirect` helper**: the value must match `^/(?![/\\])` and `new URL(value, origin).origin` must equal the app's origin; otherwise `/dashboard`. | "Starts with `/`" also accepts `//evil.com` and `/\evil.com`, which browsers treat as other sites (an open redirect). Found in design review. |
| D38 | **better-auth rate limits are stored in the database** (`rateLimit` table, `storage: "database"`). | The default in-memory store is per serverless instance on Vercel, so brute-force protection on sign-in would mostly be lost. One small row per IP and endpoint is cheap. |
| D39 | **The better-auth CLI is `npx auth`** (the `auth` package, version-matched to better-auth 1.7); the auth tables in `schema.prisma` were generated with it. | `@better-auth/cli` stopped at 1.4. Generating rather than hand-writing keeps the schema exactly what better-auth expects. |
| D40 | **Dashboard compares like for like**: this month so far vs the same days of last month, plus last month's full total. | Comparing a part month with a full month always looks like "less" early in the month, which is misleading. |
| D41 | **The category filter is called `categoryId` everywhere** (URL, `listExpenses` input, docs). | One name means the route can pass its search params straight to the server function. |
| D42 | **The add-expense form defaults to the last-used category**, returned by `listCategories` as `lastUsedCategoryId`. | Most people log several expenses of the same kind in a row; this saves a tap without another request. |
| D43 | **"One Other per user" is a partial unique index in `schema.prisma`**, using Prisma 7's `partialIndexes` preview feature. | The database enforces the rule, and because Prisma knows about the index, later migrations won't try to drop it (they would if it were hand-written SQL). The feature is in preview; if it causes trouble, move the index to migration SQL. |
| D44 | **Expense list index is (`userId`, `spentOn` desc, `createdAt` desc)**, with no separate `categoryId` index. | Matches the default sort exactly, so "5 most recent" and page 1 need no extra sort. The (`userId`, `categoryId`) index already covers the category-delete check. |

## Assumptions (tell us if any are wrong)

- A1. Only India-based users; English only; INR only (as in the brief).
- A2. A single user will have at most a few thousand expenses, so no extra indexes for payment
  method or note search are needed (see `database.md`).
- A3. "Most recent expenses" on the dashboard means by expense date, with entry time breaking ties,
  not by when they were typed in.
- A4. The `redirect` after sign-in only goes to paths inside the app.
- A5. Mockup data is generated relative to the day the page is opened, so "this month" always has data.

## Open questions

- Q1. **Recurring expenses** (rent, subscriptions): out of scope for v1? *Assumed: yes, out of scope.*
- Q2. **Budgets per category** (e.g. "₹8,000 on food this month"): out of scope for v1? *Assumed: yes.*

## Future work (not in this design)

- F1. Email verification and password reset (needs a mail provider such as Resend).
- F2. CSV export of the filtered expense list.
- F3. Recurring expenses and budgets (Q1, Q2).
