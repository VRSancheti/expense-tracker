// zod schemas shared by forms and (in the real app) server functions. Mirrors design/api.md.
import { z } from 'zod'

import { CATEGORY_COLOR_KEYS, CATEGORY_ICON_KEYS, PAYMENT_METHOD_KEYS } from '@/lib/categories'
import { addDays, rupeesToPaise, todayIST } from '@/lib/format'

export const paymentMethodSchema = z.enum(PAYMENT_METHOD_KEYS)
export const isoDateSchema = z.iso.date()
export const MAX_AMOUNT_PAISE = 1_000_000_000 // ₹1 crore

/** Search params for /expenses (validateSearch). */
export const expensesSearchSchema = z.object({
  from: isoDateSchema.optional().catch(undefined),
  to: isoDateSchema.optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  method: paymentMethodSchema.optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  sort: z.enum(['date', 'amount', 'category']).optional().catch(undefined),
  dir: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
})
export type ExpensesSearch = z.infer<typeof expensesSearchSchema>

/** The add/edit expense form (amount typed in rupees, converted to paise on submit). */
export const expenseFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, 'Enter an amount')
    .refine((v) => rupeesToPaise(v) !== null, 'Enter an amount like 1250 or 1250.50')
    .refine((v) => (rupeesToPaise(v) ?? 0) > 0, 'Amount must be more than ₹0')
    .refine((v) => (rupeesToPaise(v) ?? 0) <= MAX_AMOUNT_PAISE, 'Amount can be at most ₹1,00,00,000'),
  spentOn: isoDateSchema.refine((d) => d <= addDays(todayIST(), 365), 'Date can be at most 1 year ahead'),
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

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name').max(60),
    email: z.email('Enter a valid email'),
    password: z.string().min(8, 'Use at least 8 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })
