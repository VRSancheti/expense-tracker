import { useForm } from '@tanstack/react-form'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import { z } from 'zod'

import { fieldErrors } from '@/components/field-errors'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { safeRedirect } from '@/lib/redirect'
import { signInSchema } from '@/lib/schemas'
import { MockStateSwitcher, useMockState, useMockStateRef } from '@/mockup/state'

export const Route = createFileRoute('/_auth/sign-in')({
  // Where to go after signing in (only same-site paths are followed).
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  component: SignInPage,
})

const SERVER_ERRORS = {
  'wrong-password': 'Incorrect email or password.',
  'network-error': "Couldn't reach the server. Try again.",
} as const

function SignInPage() {
  const router = useRouter()
  const { redirect } = Route.useSearch()
  const mock = useMockState()
  const mockRef = useMockStateRef()
  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: signInSchema },
    onSubmit: async () => {
      // Real app: authClient.signIn.email({ email, password }).
      await new Promise((r) => setTimeout(r, 600))
      if (mockRef.current in SERVER_ERRORS) return // the error alert is already showing
      // Only same-site paths are followed (auth.md → safeRedirect); anything else → /dashboard.
      router.history.push(safeRedirect(redirect, window.location.origin))
    },
  })
  const serverError = mock === 'wrong-password' || mock === 'network-error' ? SERVER_ERRORS[mock] : null

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Sign in</CardTitle>
          <CardDescription>Welcome back. Enter your email and password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit()
            }}
          >
            <FieldGroup>
              {serverError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertDescription>{serverError}</AlertDescription>
                </Alert>
              )}
              <form.Field name="email">
                {(field) => {
                  const { invalid, errors } = fieldErrors(field.state.meta)
                  return (
                    <Field data-invalid={invalid}>
                      <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                      <Input
                        id={field.name}
                        type="email"
                        autoComplete="email"
                        placeholder="priya@example.com"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={invalid}
                        disabled={mock === 'submitting'}
                      />
                      {invalid && <FieldError errors={errors} />}
                    </Field>
                  )
                }}
              </form.Field>
              <form.Field name="password">
                {(field) => {
                  const { invalid, errors } = fieldErrors(field.state.meta)
                  return (
                    <Field data-invalid={invalid}>
                      <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                      <Input
                        id={field.name}
                        type="password"
                        autoComplete="current-password"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={invalid}
                        disabled={mock === 'submitting'}
                      />
                      {invalid && <FieldError errors={errors} />}
                    </Field>
                  )
                }}
              </form.Field>
              <form.Subscribe selector={(s) => s.isSubmitting}>
                {(isSubmitting) => {
                  const busy = isSubmitting || mock === 'submitting'
                  return (
                    <Button type="submit" className="w-full" disabled={busy}>
                      {busy && <Spinner />} Sign in
                    </Button>
                  )
                }}
              </form.Subscribe>
              <p className="text-center text-xs text-muted-foreground">
                Mockup: any email and password will do (e.g. priya@example.com / password123).
              </p>
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          New here?&nbsp;
          <Link to="/sign-up" className="font-medium text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </CardFooter>
      </Card>
      <MockStateSwitcher states={['data', 'submitting', 'wrong-password', 'network-error']} />
    </>
  )
}
