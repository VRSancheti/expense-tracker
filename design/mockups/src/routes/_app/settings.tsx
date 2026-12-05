import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { LogOut, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { initials } from '@/components/app-sidebar'
import { ErrorState } from '@/components/states'
import {
  AlertDialog,
  AlertDialogAction,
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
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { currentUser } from '@/mockup/data'
import { MockStateSwitcher, useMockState } from '@/mockup/state'

export const Route = createFileRoute('/_app/settings')({
  staticData: { title: 'Settings' },
  component: SettingsPage,
})

const memberSince = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(
  new Date(currentUser.createdAt),
)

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
  else body = <SettingsContent />
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {body}
      <MockStateSwitcher states={['data', 'loading', 'error']} />
    </div>
  )
}

function SettingsContent() {
  const navigate = useNavigate()
  const [name, setName] = useState(currentUser.name)
  const [confirmPassword, setConfirmPassword] = useState('')
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Member since {memberSince}</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <div className="flex items-center gap-3">
              <Avatar className="size-12">
                <AvatarFallback>{initials(name || currentUser.name)}</AvatarFallback>
              </Avatar>
              <div className="grid text-sm">
                <span className="font-medium">{name || currentUser.name}</span>
                <span className="text-muted-foreground">{currentUser.email}</span>
              </div>
            </div>
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" value={currentUser.email} disabled />
              <FieldDescription>Your email can't be changed.</FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end">
          <Button onClick={() => toast.success('Name updated')}>Save</Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>At least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="current-password">Current password</FieldLabel>
              <Input id="current-password" type="password" autoComplete="current-password" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-password">New password</FieldLabel>
              <Input id="new-password" type="password" autoComplete="new-password" />
            </Field>
            <Field>
              <FieldLabel htmlFor="confirm-new-password">Confirm new password</FieldLabel>
              <Input id="confirm-new-password" type="password" autoComplete="new-password" />
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="revoke" defaultChecked />
              <Label htmlFor="revoke" className="font-normal">
                Sign out of other devices
              </Label>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end">
          <Button onClick={() => toast.success('Password changed')}>Change password</Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>Signed in on another phone or laptop? Sign it out from here.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={() => toast.success('Signed out of 2 other devices')}>
            <LogOut /> Sign out of all other devices
          </Button>
        </CardFooter>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">Delete account</CardTitle>
          <CardDescription>
            Permanently deletes your account, all your expenses and all your categories. This can't be undone.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <AlertDialog onOpenChange={() => setConfirmPassword('')}>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 /> Delete account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  All your expenses and categories will be deleted for good. Enter your password to confirm.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Field>
                <FieldLabel htmlFor="delete-password">Password</FieldLabel>
                <Input
                  id="delete-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Field>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={!confirmPassword}
                  onClick={() => {
                    toast.success('Your account was deleted')
                    void navigate({ to: '/sign-in' })
                  }}
                >
                  Delete account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
    </>
  )
}
