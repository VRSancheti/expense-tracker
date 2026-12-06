// MOCKUP ONLY. Index of every screen. (In the real app, `/` just redirects; see pages.md.)
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ChevronRight,
  Database,
  FileQuestion,
  LayoutDashboard,
  LogIn,
  ReceiptIndianRupee,
  ReceiptText,
  Settings,
  Tags,
  UserPlus,
  Wallet,
} from 'lucide-react'

import { ThemeToggle } from '@/components/theme-toggle'
import { Card } from '@/components/ui/card'
import { expenses } from '@/mockup/data'

export const Route = createFileRoute('/')({
  component: IndexPage,
})

const sample = expenses[0]

const GROUPS = [
  {
    title: 'Signed out',
    items: [
      { to: '/sign-in', label: 'Sign in', path: '/sign-in', icon: LogIn, about: 'Email and password.' },
      {
        to: '/sign-up',
        label: 'Sign up',
        path: '/sign-up',
        icon: UserPlus,
        about: 'Creates the account and 9 default categories.',
      },
    ],
  },
  {
    title: 'Signed in',
    items: [
      {
        to: '/dashboard',
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        about: "This month's total, spending by category, 5 most recent.",
      },
      {
        to: '/expenses',
        label: 'Expenses',
        path: '/expenses',
        icon: ReceiptIndianRupee,
        about: 'Sortable, filterable, paginated list. Add / edit dialog opens from here.',
      },
      {
        to: '/expenses/$expenseId',
        params: { expenseId: sample.id },
        label: 'Expense detail',
        path: '/expenses/$expenseId',
        icon: ReceiptText,
        about: 'Linkable page for one expense: view, edit, delete.',
      },
      {
        to: '/categories',
        label: 'Categories',
        path: '/categories',
        icon: Tags,
        about: 'Create, edit, delete (moves expenses first).',
      },
      {
        to: '/settings',
        label: 'Settings',
        path: '/settings',
        icon: Settings,
        about: 'Name, password, sessions, delete account.',
      },
    ],
  },
  {
    title: 'Other',
    items: [
      {
        href: '#/this-page-does-not-exist',
        label: 'Not found',
        path: '(any unknown URL)',
        icon: FileQuestion,
        about: 'Shown for unknown links.',
      },
      {
        to: '/database',
        label: 'Database',
        path: 'mockup only',
        icon: Database,
        about: 'ER diagram and every table in plain language.',
      },
    ],
  },
] as const

function IndexPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 py-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wallet className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold">Expense Tracker · design mockups</h1>
            <p className="text-sm text-muted-foreground">
              Every screen with dummy data. Each one has a state switcher at the bottom for loading, empty and error.
            </p>
          </div>
        </div>
        <ThemeToggle />
      </header>
      {GROUPS.map((group) => (
        <section key={group.title} className="flex flex-col gap-2">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{group.title}</h2>
          <Card className="gap-0 divide-y py-0">
            {group.items.map((item) => {
              const inner = (
                <>
                  <item.icon className="size-5 shrink-0 text-muted-foreground" />
                  <span className="grid min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium">{item.label}</span>
                      <code className="text-xs text-muted-foreground">{item.path}</code>
                    </span>
                    <span className="text-sm text-muted-foreground">{item.about}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </>
              )
              const cls = 'flex items-center gap-3 px-4 py-3 transition hover:bg-muted/60'
              if ('href' in item)
                return (
                  <a key={item.label} href={item.href} className={cls}>
                    {inner}
                  </a>
                )
              return (
                <Link key={item.label} to={item.to} params={'params' in item ? item.params : undefined} className={cls}>
                  {inner}
                </Link>
              )
            })}
          </Card>
        </section>
      ))}
    </main>
  )
}
