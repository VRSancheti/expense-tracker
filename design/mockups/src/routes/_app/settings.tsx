import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AlertCircle, LogOut, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { initials } from '@/components/app-sidebar'
import { fieldErrors } from '@/components/field-errors'
import { ErrorState } from '@/components/states'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { changePasswordSchema, deleteAccountSchema, profileSchema } from '@/lib/schemas'
import { currentUser } from '@/mockup/data'
import { MockStateSwitcher, useMockState, useMockStateRef } from '@/mockup/state'

export const Route = createFileRoute('/_app/settings')({
  staticData: { title: 'Settings' },
  component: SettingsPage,
})

const memberSince = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
}).format(new Date(currentUser.createdAt))

const pretendNetwork = () => new Promise((r) => setTimeout(r, 700))

function SettingsPage() {
  const mock = useMockState()
  let body
  if (mock === 'loading')
    body = (
      <Card>
        <CardHeader className="gap-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    )
  else if (mock === 'error') body = <ErrorState title="Couldn't load your account." />
  else
    body = (
      // Remount the forms when the mock state changes so the server errors appear/disappear.
      <div key={mock} className="flex flex-col gap-4">
        <ProfileCard />
        <PasswordCard />
        <SessionsCard />
        <DeleteAccountCard />
      </div>
    )
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {mock === 'save-error' && (
        <p className="rounded-md border border-dashed border-amber-500/60 px-3 py-2 text-xs text-muted-foreground">
          Mockup: every form below shows the error the server would return. Open Delete account to see its error too.
        </p>
      )}
      {body}
      <MockStateSwitcher states={['data', 'loading', 'error', 'save-error']} />
    </div>
  )
}

function ProfileCard() {
  const mock = useMockState()
  const mockRef = useMockStateRef()
  const [failed, setFailed] = useState(mock === 'save-error')
  const form = useForm({
    defaultValues: { name: currentUser.name },
    validators: { onSubmit: profileSchema },
    onSubmit: async () => {
      // Real app: authClient.updateUser({ name })
      setFailed(false)
      await pretendNetwork()
      if (mockRef.current === 'save-error') return setFailed(true)
      toast.success('Name updated')
    },
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Member since {memberSince}</CardDescription>
      </CardHeader>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Subscribe selector={(s) => [s.isSubmitting, s.values.name] as const}>
          {([isSubmitting, name]) => (
            <>
              <CardContent>
                <fieldset disabled={isSubmitting} className="min-w-0">
                  <FieldGroup>
                    {failed && (
                      <Alert variant="destructive">
                        <AlertCircle />
                        <AlertDescription>Couldn't save your name. Try again.</AlertDescription>
                      </Alert>
                    )}
                    <div className="flex items-center gap-3">
                      <Avatar className="size-12">
                        <AvatarFallback>{initials(name.trim() || currentUser.name)}</AvatarFallback>
                      </Avatar>
                      <div className="grid text-sm">
                        <span className="font-medium">{name.trim() || currentUser.name}</span>
                        <span className="text-muted-foreground">{currentUser.email}</span>
                      </div>
                    </div>
                    <form.Field name="name">
                      {(field) => {
                        const { invalid, errors } = fieldErrors(field.state.meta)
                        return (
                          <Field data-invalid={invalid}>
                            <FieldLabel htmlFor="name">Name</FieldLabel>
                            <Input
                              id="name"
                              autoComplete="name"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) => field.handleChange(e.target.value)}
                              aria-invalid={invalid}
                            />
                            {invalid && <FieldError errors={errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>
                    <Field>
                      <FieldLabel htmlFor="email">Email</FieldLabel>
                      <Input id="email" value={currentUser.email} disabled />
                      <FieldDescription>Your email can't be changed.</FieldDescription>
                    </Field>
                  </FieldGroup>
                </fieldset>
              </CardContent>
              <CardFooter className="mt-6 justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Spinner />} Save
                </Button>
              </CardFooter>
            </>
          )}
        </form.Subscribe>
      </form>
    </Card>
  )
}

const PASSWORD_FIELDS = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
] as const

function PasswordCard() {
  const mock = useMockState()
  const mockRef = useMockStateRef()
  // Error returned by the server, shown under "Current password".
  const [wrongCurrent, setWrongCurrent] = useState(mock === 'save-error')
  const form = useForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '', revokeOtherSessions: true },
    validators: { onSubmit: changePasswordSchema },
    onSubmit: async ({ formApi }) => {
      // Real app: authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions })
      setWrongCurrent(false)
      await pretendNetwork()
      if (mockRef.current === 'save-error') return setWrongCurrent(true)
      toast.success('Password changed')
      formApi.reset()
    },
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>At least 8 characters.</CardDescription>
      </CardHeader>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <>
              <CardContent>
                <fieldset disabled={isSubmitting} className="min-w-0">
                  <FieldGroup>
                    {PASSWORD_FIELDS.map((f) => (
                      <form.Field key={f.name} name={f.name}>
                        {(field) => {
                          const { invalid, errors } = fieldErrors(
                            field.state.meta,
                            f.name === 'currentPassword' && wrongCurrent ? 'Current password is incorrect.' : null,
                          )
                          return (
                            <Field data-invalid={invalid}>
                              <FieldLabel htmlFor={f.name}>{f.label}</FieldLabel>
                              <Input
                                id={f.name}
                                type="password"
                                autoComplete={f.autoComplete}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) => {
                                  if (f.name === 'currentPassword') setWrongCurrent(false)
                                  field.handleChange(e.target.value)
                                }}
                                aria-invalid={invalid}
                              />
                              {invalid && <FieldError errors={errors} />}
                            </Field>
                          )
                        }}
                      </form.Field>
                    ))}
                    <form.Field name="revokeOtherSessions">
                      {(field) => (
                        <Field orientation="horizontal">
                          <Checkbox
                            id="revoke"
                            checked={field.state.value}
                            onCheckedChange={(v) => field.handleChange(v === true)}
                          />
                          <Label htmlFor="revoke" className="font-normal">
                            Sign out of other devices
                          </Label>
                        </Field>
                      )}
                    </form.Field>
                  </FieldGroup>
                </fieldset>
              </CardContent>
              <CardFooter className="mt-6 justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Spinner />} Change password
                </Button>
              </CardFooter>
            </>
          )}
        </form.Subscribe>
      </form>
    </Card>
  )
}

function SessionsCard() {
  const mock = useMockState()
  const [busy, setBusy] = useState(false)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
        <CardDescription>Signed in on another phone or laptop? Sign it out from here.</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button
          variant="outline"
          disabled={busy}
          onClick={async () => {
            // Real app: authClient.revokeOtherSessions()
            setBusy(true)
            await pretendNetwork()
            setBusy(false)
            if (mock === 'save-error') toast.error("Couldn't sign out your other devices. Try again.")
            else toast.success('Signed out of 2 other devices')
          }}
        >
          {busy ? <Spinner /> : <LogOut />} Sign out of all other devices
        </Button>
      </CardFooter>
    </Card>
  )
}

function DeleteAccountCard() {
  const navigate = useNavigate()
  const mock = useMockState()
  const mockRef = useMockStateRef()
  const [open, setOpen] = useState(false)
  // Error returned by the server, shown under the password field.
  const [wrongPassword, setWrongPassword] = useState(mock === 'save-error')
  const form = useForm({
    defaultValues: { password: '' },
    validators: { onSubmit: deleteAccountSchema },
    onSubmit: async () => {
      // Real app: authClient.deleteUser({ password })
      setWrongPassword(false)
      await pretendNetwork()
      if (mockRef.current === 'save-error') return setWrongPassword(true) // dialog stays open
      setOpen(false)
      toast.success('Your account was deleted')
      void navigate({ to: '/sign-in' })
    },
  })
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">Delete account</CardTitle>
        <CardDescription>
          Permanently deletes your account, all your expenses and all your categories. This can't be undone.
        </CardDescription>
      </CardHeader>
      <CardFooter>
        <AlertDialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o)
            if (!o) form.reset()
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 /> Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <form
              noValidate
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                void form.handleSubmit()
              }}
            >
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  All your expenses and categories will be deleted for good. Enter your password to confirm.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <form.Subscribe selector={(s) => s.isSubmitting}>
                {(isSubmitting) => (
                  <>
                    <form.Field name="password">
                      {(field) => {
                        const { invalid, errors } = fieldErrors(
                          field.state.meta,
                          wrongPassword ? 'Password is incorrect.' : null,
                        )
                        return (
                          <Field data-invalid={invalid}>
                            <FieldLabel htmlFor="delete-password">Password</FieldLabel>
                            <Input
                              id="delete-password"
                              type="password"
                              autoComplete="current-password"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) => {
                                setWrongPassword(false)
                                field.handleChange(e.target.value)
                              }}
                              aria-invalid={invalid}
                              disabled={isSubmitting}
                            />
                            {invalid && <FieldError errors={errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>
                    <AlertDialogFooter>
                      <AlertDialogCancel type="button" disabled={isSubmitting}>
                        Cancel
                      </AlertDialogCancel>
                      {/* A plain submit button, so a failed delete keeps the dialog open. */}
                      <Button type="submit" variant="destructive" disabled={isSubmitting}>
                        {isSubmitting && <Spinner />} Delete account
                      </Button>
                    </AlertDialogFooter>
                  </>
                )}
              </form.Subscribe>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  )
}
