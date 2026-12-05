import { useForm } from '@tanstack/react-form'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { signUpSchema } from '@/lib/schemas'
import { MockStateSwitcher, useMockState } from '@/mockup/state'

export const Route = createFileRoute('/_auth/sign-up')({
  component: SignUpPage,
})

const FIELDS = [
  { name: 'name', label: 'Name', type: 'text', autoComplete: 'name', placeholder: 'Priya Sharma' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'priya@example.com' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', placeholder: '' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password', placeholder: '' },
] as const

function SignUpPage() {
  const navigate = useNavigate()
  const mock = useMockState()
  const form = useForm({
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    validators: { onSubmit: signUpSchema },
    onSubmit: async () => {
      // Real app: authClient.signUp.email(...) → user, session and 9 default categories are created.
      await new Promise((r) => setTimeout(r, 700))
      toast.success('Welcome! Your account is ready.')
      await navigate({ to: '/dashboard' })
    },
  })

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Create an account</CardTitle>
          <CardDescription>Track where your money goes. It takes a minute.</CardDescription>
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
              {mock === 'error' && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertDescription>An account with this email already exists.</AlertDescription>
                </Alert>
              )}
              {FIELDS.map((f) => (
                <form.Field key={f.name} name={f.name}>
                  {(field) => {
                    const invalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={invalid}>
                        <FieldLabel htmlFor={field.name}>{f.label}</FieldLabel>
                        <Input
                          id={field.name}
                          type={f.type}
                          autoComplete={f.autoComplete}
                          placeholder={f.placeholder}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-invalid={invalid}
                          disabled={mock === 'loading'}
                        />
                        {f.name === 'password' && !invalid && <FieldDescription>At least 8 characters.</FieldDescription>}
                        {invalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>
              ))}
              <form.Subscribe selector={(s) => s.isSubmitting}>
                {(isSubmitting) => {
                  const busy = isSubmitting || mock === 'loading'
                  return (
                    <Button type="submit" className="w-full" disabled={busy}>
                      {busy && <Spinner />} Create account
                    </Button>
                  )
                }}
              </form.Subscribe>
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          Already have an account?&nbsp;
          <Link to="/sign-in" className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </CardFooter>
      </Card>
      <MockStateSwitcher states={['data', 'loading', 'error']} />
    </>
  )
}
