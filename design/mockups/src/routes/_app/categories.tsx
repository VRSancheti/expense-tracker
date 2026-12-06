import { useForm } from '@tanstack/react-form'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Ellipsis, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { fieldErrors } from '@/components/field-errors'
import { EmptyState, ErrorState } from '@/components/states'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  CATEGORY_COLOR_KEYS,
  CATEGORY_COLORS,
  CATEGORY_ICON_KEYS,
  CATEGORY_ICONS,
  CategoryAvatar,
  type Category,
} from '@/lib/categories'
import { formatINR } from '@/lib/format'
import { categoryFormSchema } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { listCategories } from '@/mockup/data'
import { MockStateSwitcher, useMockState, useMockStateRef } from '@/mockup/state'

export const Route = createFileRoute('/_app/categories')({
  staticData: { title: 'Categories' },
  component: CategoriesPage,
})

type Row = ReturnType<typeof listCategories>['categories'][number]

function CategoriesPage() {
  const mock = useMockState()
  const [editing, setEditing] = useState<Row | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Row | null>(null)
  const rows = listCategories().categories

  // Mockup: "Name taken" opens New category with a name that already exists, showing the server's error.
  useEffect(() => {
    if (mock === 'duplicate-name') setEditing('new')
  }, [mock])

  let body
  if (mock === 'loading') body = <ListSkeleton />
  else if (mock === 'error') body = <ErrorState title="Couldn't load your categories." />
  else if (mock === 'empty')
    body = (
      <EmptyState
        icon={<Tags />}
        title="No categories"
        description="Categories group your expenses, like Groceries or Rent."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus /> New category
          </Button>
        }
      />
    )
  else
    body = (
      <Card className="gap-0 divide-y py-0">
        {rows.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
            <CategoryAvatar category={c} className="size-9" />
            <div className="grid min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate font-medium">{c.name}</span>
                {c.isFallback && <Badge variant="secondary">Default</Badge>}
              </span>
              <Link
                to="/expenses"
                search={{ categoryId: c.id }}
                className="w-fit text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                {c.expenseCount} {c.expenseCount === 1 ? 'expense' : 'expenses'}
              </Link>
            </div>
            <span className="text-sm font-medium tabular-nums">{formatINR(c.totalPaise)}</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${c.name}`}>
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setEditing(c)}>
                  <Pencil /> Edit
                </DropdownMenuItem>
                {!c.isFallback && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(c)}>
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </Card>
    )

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Group your expenses your way. <span className="whitespace-nowrap">“Other” can't be deleted.</span>
        </p>
        <Button variant="outline" onClick={() => setEditing('new')}>
          <Plus /> New category
        </Button>
      </div>
      {body}
      <CategoryDialog
        key={`${editing === 'new' ? 'new' : (editing?.id ?? 'closed')}-${mock}`}
        category={editing === 'new' ? undefined : (editing ?? undefined)}
        existingNames={rows.map((r) => r.name)}
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      />
      <DeleteCategoryDialog
        category={deleting}
        others={rows.filter((r) => r.id !== deleting?.id)}
        onClose={() => setDeleting(null)}
      />
      <MockStateSwitcher states={['data', 'loading', 'empty', 'error', 'duplicate-name']} />
    </>
  )
}

function CategoryDialog({
  category,
  existingNames,
  open,
  onOpenChange,
}: {
  category?: Category
  existingNames: string[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const mock = useMockState()
  const mockRef = useMockStateRef()
  // Error returned by the server (CONFLICT), shown under the name field.
  const [nameTaken, setNameTaken] = useState<string | null>(
    mock === 'duplicate-name' && !category ? 'You already have a category called Rent.' : null,
  )
  const form = useForm({
    defaultValues: {
      name: category?.name ?? (mock === 'duplicate-name' ? 'Rent' : ''),
      color: category?.color ?? 'teal',
      icon: category?.icon ?? 'gift',
    },
    validators: { onSubmit: categoryFormSchema },
    onSubmit: async ({ value }) => {
      setNameTaken(null)
      await new Promise((r) => setTimeout(r, 600))
      // Mockup stand-in for the server's case-insensitive uniqueness check.
      const name = value.name.trim()
      const clash = existingNames.find((n) => n.toLowerCase() === name.toLowerCase() && n !== category?.name)
      if (clash || mockRef.current === 'duplicate-name') {
        setNameTaken(`You already have a category called ${clash ?? name}.`)
        return
      }
      toast.success(category ? 'Category updated' : 'Category created')
      onOpenChange(false)
    },
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogDescription>Pick a name, colour and icon.</DialogDescription>
        </DialogHeader>
        <form
          id="category-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(isSubmitting) => (
              // Disables every field while saving.
              <fieldset disabled={isSubmitting} className="min-w-0">
                <FieldGroup className="gap-5">
                  <form.Field name="name">
                    {(field) => {
                      const { invalid, errors } = fieldErrors(field.state.meta, nameTaken)
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                          <Input
                            id={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => {
                              setNameTaken(null)
                              field.handleChange(e.target.value)
                            }}
                            aria-invalid={invalid}
                            placeholder="e.g. Pets"
                            disabled={category?.isFallback}
                            maxLength={40}
                          />
                          {category?.isFallback && (
                            <FieldDescription>The Other category can't be renamed.</FieldDescription>
                          )}
                          {invalid && <FieldError errors={errors} />}
                        </Field>
                      )
                    }}
                  </form.Field>
                  <form.Field name="color">
                    {(field) => (
                      <Field>
                        <FieldLabel>Colour</FieldLabel>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
                          {CATEGORY_COLOR_KEYS.map((key) => (
                            <button
                              key={key}
                              type="button"
                              role="radio"
                              aria-checked={field.state.value === key}
                              aria-label={key}
                              onClick={() => field.handleChange(key)}
                              className={cn(
                                'size-8 rounded-full ring-offset-2 ring-offset-background transition',
                                field.state.value === key && 'ring-2 ring-foreground',
                              )}
                              style={{ backgroundColor: CATEGORY_COLORS[key] }}
                            />
                          ))}
                        </div>
                      </Field>
                    )}
                  </form.Field>
                  <form.Field name="icon">
                    {(field) => (
                      <Field>
                        <FieldLabel>Icon</FieldLabel>
                        <form.Subscribe selector={(s) => s.values.color}>
                          {(color) => (
                            <div
                              className="grid grid-cols-6 gap-1.5 sm:grid-cols-8"
                              role="radiogroup"
                              aria-label="Icon"
                            >
                              {CATEGORY_ICON_KEYS.map((key) => {
                                const Icon = CATEGORY_ICONS[key]
                                const selected = field.state.value === key
                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    aria-label={key}
                                    onClick={() => field.handleChange(key)}
                                    className={cn(
                                      'flex aspect-square items-center justify-center rounded-md border transition hover:bg-muted',
                                      selected && 'border-transparent ring-2 ring-foreground',
                                    )}
                                    style={
                                      selected
                                        ? {
                                            backgroundColor: `${CATEGORY_COLORS[color]}26`,
                                            color: CATEGORY_COLORS[color],
                                          }
                                        : undefined
                                    }
                                  >
                                    <Icon className="size-4" />
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </form.Subscribe>
                      </Field>
                    )}
                  </form.Field>
                </FieldGroup>
              </fieldset>
            )}
          </form.Subscribe>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(isSubmitting) => (
              <Button type="submit" form="category-form" disabled={isSubmitting}>
                {isSubmitting && <Spinner />}
                {category ? 'Save changes' : 'Create category'}
              </Button>
            )}
          </form.Subscribe>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeleteCategoryDialog({
  category,
  others,
  onClose,
}: {
  category: Row | null
  others: Row[]
  onClose: () => void
}) {
  const fallback = others.find((o) => o.isFallback)
  const [target, setTarget] = useState<string | undefined>()
  const moveTo = target ?? fallback?.id
  const count = category?.expenseCount ?? 0
  return (
    <AlertDialog open={category !== null} onOpenChange={(o) => !o && (onClose(), setTarget(undefined))}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{category?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {count === 0
              ? 'It has no expenses, so nothing else changes.'
              : `It has ${count} ${count === 1 ? 'expense' : 'expenses'}. Choose where to move ${count === 1 ? 'it' : 'them'} before deleting.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {count > 0 && (
          <Field>
            <FieldLabel htmlFor="move-to">Move {count} expenses to</FieldLabel>
            <Select value={moveTo} onValueChange={setTarget}>
              <SelectTrigger id="move-to" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {others.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    <CategoryAvatar category={o} className="size-5 [&_svg]:size-3" />
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              const name = others.find((o) => o.id === moveTo)?.name
              toast.success(
                count
                  ? `Moved ${count} expenses to ${name} and deleted “${category?.name}”`
                  : `Deleted “${category?.name}”`,
              )
            }}
          >
            {count ? 'Move and delete' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ListSkeleton() {
  return (
    <Card className="gap-0 divide-y py-0">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </Card>
  )
}
