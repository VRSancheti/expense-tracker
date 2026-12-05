import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'

import { DatePicker } from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CategoryAvatar, PAYMENT_METHOD_KEYS, PAYMENT_METHODS, type PaymentMethod } from '@/lib/categories'
import { paiseToRupeesInput, rupeesToPaise, todayIST } from '@/lib/format'
import { expenseFormSchema, type ExpenseFormValues } from '@/lib/schemas'
import { categories, type Expense } from '@/mockup/data'

const fallbackCategoryId = categories.find((c) => c.isFallback)!.id

export function expenseToFormValues(expense?: Expense): ExpenseFormValues {
  if (!expense) {
    return { amount: '', spentOn: todayIST(), categoryId: fallbackCategoryId, paymentMethod: 'UPI', note: '' }
  }
  return {
    amount: paiseToRupeesInput(expense.amountPaise),
    spentOn: expense.spentOn,
    categoryId: expense.category.id,
    paymentMethod: expense.paymentMethod,
    note: expense.note ?? '',
  }
}

/**
 * Add / edit expense form (TanStack Form + zod). On submit the real app converts the amount to
 * paise and calls createExpense / updateExpense (see api.md).
 */
export function ExpenseForm({
  expense,
  onDone,
  onCancel,
}: {
  expense?: Expense
  onDone?: () => void
  onCancel?: () => void
}) {
  const form = useForm({
    defaultValues: expenseToFormValues(expense),
    validators: { onSubmit: expenseFormSchema },
    onSubmit: async ({ value }) => {
      const amountPaise = rupeesToPaise(value.amount)
      await new Promise((r) => setTimeout(r, 700)) // pretend network
      void amountPaise
      toast.success(expense ? 'Expense updated' : 'Expense added')
      onDone?.()
    },
  })

  return (
    <form
      id="expense-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-5">
        <form.Field name="amount">
          {(field) => {
            const invalid = field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Amount</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>
                    <InputGroupText>₹</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput
                    id={field.name}
                    name={field.name}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    className="text-lg tabular-nums"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={invalid}
                    autoFocus={!expense}
                  />
                </InputGroup>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <form.Field name="spentOn">
            {(field) => {
              const invalid = field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={field.name}>Date</FieldLabel>
                  <DatePicker
                    id={field.name}
                    value={field.state.value}
                    onChange={field.handleChange}
                    onBlur={field.handleBlur}
                    invalid={invalid}
                  />
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>

          <form.Field name="categoryId">
            {(field) => {
              const invalid = field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={field.name}>Category</FieldLabel>
                  <Select value={field.state.value} onValueChange={field.handleChange}>
                    <SelectTrigger id={field.name} className="w-full" aria-invalid={invalid} onBlur={field.handleBlur}>
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          <CategoryAvatar category={c} className="size-5 [&_svg]:size-3" />
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
        </div>

        <form.Field name="paymentMethod">
          {(field) => (
            <Field>
              <FieldLabel>Payment method</FieldLabel>
              <ToggleGroup
                type="single"
                variant="outline"
                className="w-full"
                value={field.state.value}
                onValueChange={(v) => v && field.handleChange(v as PaymentMethod)}
              >
                {PAYMENT_METHOD_KEYS.map((m) => (
                  <ToggleGroupItem key={m} value={m} className="flex-1">
                    {PAYMENT_METHODS[m]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
          )}
        </form.Field>

        <form.Field name="note">
          {(field) => {
            const invalid = field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor={field.name}>
                    Note <span className="font-normal text-muted-foreground">(optional)</span>
                  </FieldLabel>
                  <span className="text-xs text-muted-foreground tabular-nums">{field.state.value.length}/200</span>
                </div>
                <Textarea
                  id={field.name}
                  name={field.name}
                  rows={2}
                  placeholder="e.g. Dinner at Saravana Bhavan"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {onCancel && (
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                  Cancel
                </Button>
              )}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner />}
                {expense ? 'Save changes' : 'Add expense'}
              </Button>
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
