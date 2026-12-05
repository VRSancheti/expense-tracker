# Project rules

## About the app
A personal expense tracker. Users sign up with email and password. Each user sees only their own data.
- Expenses: amount (INR), date, category, note, payment method (cash / UPI / card). Add, edit, delete.
- Categories: each user manages their own. A default set is created at sign-up.
- Dashboard: this month's total, spending by category (chart), 5 most recent expenses.
- Expenses page: sortable, filterable table (date range, category, payment method) with pagination.
- Out of scope: admin role, file uploads, multi-currency, sharing between users.

Locale rules:
- Store money as whole paise (integer), never floats. Display as INR (₹1,23,456.00, en-IN format).
- An expense's date is a calendar date (no time), so it never shifts across time zones.
  The default time zone is Asia/Kolkata.

## Phase gate (read first)
This project has two phases: **Design** and **Build**.

- **Design phase**: active while `design/APPROVED.md` does NOT exist on `main`.
  - You may ONLY create or edit files inside `design/`.
  - Do not scaffold the real app, change files at the repo root, or edit `.github/`
    (the Pages workflow already exists).
  - Keep all design work on ONE branch with ONE pull request. Push each revision to that same
    branch, because every push republishes the mockups site.
  - Never create `design/APPROVED.md` yourself. Only the reviewer does that.
- **Build phase**: active once `design/APPROVED.md` exists on `main`.
  - Everything in `design/` is the source of truth. Don't edit `design/` unless asked.
  - If the code needs to differ from the design (a page, a field, a route, a table),
    STOP and ask. Don't change it quietly.
  - Before writing code in a new session, propose a plan and wait for approval.
  - Work in milestones, with one branch and one PR per milestone.
  - Before every push, `npm run build` and the TypeScript type check must pass.

## Stack (fixed; do not substitute)
| Concern | Choice |
|---|---|
| Framework | TanStack Start (React, TypeScript strict) with TanStack Router file-based routes |
| Data fetching | TanStack Query; TanStack Form and TanStack Table where they fit |
| UI | shadcn/ui on Tailwind CSS, using lucide-react icons |
| Auth | better-auth with its Prisma adapter |
| ORM | Prisma |
| Database | PostgreSQL, hosted on Neon |
| Hosting | Vercel (app), Neon (DB) |
| Package manager | npm (commit `package-lock.json`) |

### Stack conventions
- Server logic goes in TanStack Start server functions. Validate every input with zod.
  Every query must be scoped to the signed-in user's id. Never trust a user id sent from the client.
- Deploy to Vercel using TanStack Start's current recommended Vercel setup.
- Prisma + Neon: use the current Prisma version's recommended Neon setup. Use a pooled connection
  string at runtime and a direct (non-pooled) connection for migrations.
- Database safety: run migrations only against the development database (a separate Neon branch).
  Never run destructive commands (`prisma migrate reset`, `db push --force-reset`, dropping tables)
  without asking first.
- better-auth owns the `user`, `session`, `account` and `verification` tables. Generate or extend them
  with the better-auth CLI. Don't hand-roll a conflicting schema. App tables relate to `user.id`.
- Add shadcn components with the shadcn CLI. Don't copy-paste or fork them unless a change is needed.
- Mobile-first: every page must work at 375px wide.
- Secrets: never commit `.env` files or secrets. Document every env var in `.env.example`.
  `node_modules/`, `dist/`, build output and `.env*` (except `.env.example`) must be gitignored.

## Design-phase deliverables (all inside `design/`)
- `pages.md`: sitemap; every route as a TanStack Router file path (e.g. `src/routes/_app/expenses/$expenseId.tsx`);
  for each page: purpose, who can access it, data shown, actions, and loading/empty/error states.
- `mockups/`: a standalone **Vite + React + TypeScript + Tailwind + shadcn/ui** app with one screen
  per page, realistic dummy data (Indian names, INR amounts), and working navigation between screens. Requirements:
  - Use the same shadcn components the real app will use, so approved screens port straight across.
  - Use TanStack Router with hash history, so deep links work on GitHub Pages and routes port to the real app.
  - Read the Vite `base` from `process.env.BASE_PATH` (default `/`).
  - Show a small footer with `import.meta.env.VITE_BRANCH` and the first 7 characters of
    `import.meta.env.VITE_COMMIT`, so the reviewer knows which version they're looking at.
  - Include an index screen listing every page, and a light/dark toggle.
  - Show each page's empty, loading and error states (e.g. a small state switcher on each screen).
  - Include a **Database** screen that renders the ER diagram (use the `mermaid` package) and lists each
    table with its fields in plain language, so the database can be reviewed on a phone.
    Import the diagram from `../database.md` at build time (Vite `?raw`) so there is one source of truth.
  - Give it its own `.gitignore` (`node_modules/`, `dist/`), and commit its `package-lock.json`.
  - `npm run build` must output static files to `design/mockups/dist` and must pass before every push.
- `database.md`: **the reviewer's main database document.** Start with a Mermaid `erDiagram`
  showing every table, its key fields and relationships. Then, in plain language: what each table stores,
  what happens on delete (cascade/restrict), indexes and why, business rules, and the seed-data plan.
- `schema.prisma`: draft Prisma schema (includes better-auth tables) for the build phase. The reviewer
  won't read it closely, so it must match `database.md` exactly. Any mismatch is a bug.
- `api.md`: every server function: name, input (zod shape), output, auth rule, tables touched.
- `auth.md`: sign-in methods, protected routes, session handling, what happens at sign-up (default categories).
- `decisions.md`: open questions and decisions with reasons (state the assumption if unsure).
