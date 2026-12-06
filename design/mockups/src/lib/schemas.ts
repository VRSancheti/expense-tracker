// zod schemas shared by forms and (in the real app) server functions. Mirrors design/api.md.
import { z } from 'zod'

import { CATEGORY_COLOR_KEYS, CATEGORY_ICON_KEYS, PAYMENT_METHOD_KEYS } from '@/lib/categories'
import { addDays, rupeesToPaise, todayIST } from '@/lib/format'

export const paymentMethodSchema = z.enum(PAYMENT_METHOD_KEYS)
export const isoDateSchema = z.iso.date()
export const MAX_AMOUNT_PAISE = 1_000_000_000 // ₹1 crore
export const MIN_SPENT_ON = '2000-01-01'

/** Amount typed in rupees. Reports only the first problem, so the user sees one message at a time. */
export const amountInputSchema = z.string().superRefine((raw, ctx) => {
  const v = raw.trim()
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
  if (!v) return fail('Enter an amount')
  const paise = rupeesToPaise(v)
  if (paise === null) return fail('Enter an amount like 1250 or 1250.50')
  if (paise <= 0) return fail('Amount must be more than ₹0')
  if (paise > MAX_AMOUNT_PAISE) return fail('Amount can be at most ₹1,00,00,000')
})

/** Expense date: from 1 Jan 2000 to 1 year after today (IST). */
export const spentOnSchema = z.string().superRefine((v, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
  if (!isoDateSchema.safeParse(v).success) return fail('Pick a date')
  if (v < MIN_SPENT_ON) return fail("Date can't be before 1 Jan 2000")
  if (v > addDays(todayIST(), 365)) return fail('Date can be at most 1 year ahead')
})

/** Search params for /expenses (validateSearch). */
export const expensesSearchSchema = z.object({
  from: isoDateSchema.optional().catch(undefined),
  to: isoDateSchema.optional().catch(undefined),
  categoryId: z.string().optional().catch(undefined),
  method: paymentMethodSchema.optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  sort: z.enum(['date', 'amount', 'category']).optional().catch(undefined),
  dir: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
})
export type ExpensesSearch = z.infer<typeof expensesSearchSchema>

/** The add/edit expense form (amount typed in rupees, converted to paise on submit). */
export const expenseFormSchema = z.object({
  amount: amountInputSchema,
  spentOn: spentOnSchema,
  categoryId: z.string().min(1, 'Choose a category'),
  paymentMethod: paymentMethodSchema,
  note: z.string().max(200, 'Note can be at most 200 characters'),
})
export type ExpenseFormValues = z.infer<typeof expenseFormSchema>

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(40, 'Name can be at most 40 characters'),
  color: z.enum(CATEGORY_COLOR_KEYS),
  icon: z.enum(CATEGORY_ICON_KEYS),
})
export type CategoryFormValues = z.infer<typeof categoryFormSchema>

export const signInSchema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})

const personNameSchema = z.string().trim().min(1, 'Enter your name').max(60, 'Name can be at most 60 characters')
const newPasswordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(128, 'Password can be at most 128 characters')

export const signUpSchema = z
  .object({
    name: personNameSchema,
    email: z.email('Enter a valid email'),
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

// ---------- Settings ----------

export const profileSchema = z.object({ name: personNameSchema })

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
    revokeOtherSessions: z.boolean(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password'),
})
