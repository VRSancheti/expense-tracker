# Auth

## Library and setup

- **better-auth** with its **Prisma adapter** (`provider: "postgresql"`), running inside TanStack
  Start's server (`src/lib/auth.ts`), with its handler mounted at the server route
  `src/routes/api/auth/$.ts` (`/api/auth/*`), following better-auth's TanStack Start guide and
  using its `tanstackStartCookies` plugin so cookies set inside server functions reach the browser.
- The React side uses `createAuthClient` from `better-auth/react` (`src/lib/auth-client.ts`).
- Tables `user`, `session`, `account`, `verification` and `rateLimit` are generated with the
  better-auth CLI, `npx auth generate` (the `auth` package, which matches better-auth 1.7); see
  `database.md`.

## Sign-in methods

- **Email and password only.** No OAuth, magic links or passkeys.
- Password: 8 to 128 characters (better-auth's `minPasswordLength` / `maxPasswordLength`).
  better-auth hashes it (scrypt) and stores the hash in `account.password`.
- **No email verification** (`requireEmailVerification: false`). Users can use the app straight away.
- **No password reset by email** for now (no mail provider). See `decisions.md`.
- Sign-in failures return one generic message ("Incorrect email or password.").
- **Rate limiting** uses better-auth's built-in limiter with
  `rateLimit: { enabled: true, storage: "database" }`. Its default in-memory store doesn't work on
  Vercel: each serverless instance keeps its own counts, so an attacker spread across instances
  would barely be slowed down. Storing counters in the `rateLimit` table makes every instance share
  them. The defaults stay as they are: 100 requests per 10 seconds generally, and stricter limits
  on the sign-in and sign-up endpoints (3 per 10 seconds per IP address).

## Sessions

- Database sessions (the `session` table) with an HTTP-only, `Secure`, `SameSite=Lax` cookie.
- Lifetime **7 days**, renewed when used if it is more than 1 day old (better-auth defaults
  `expiresIn: 7d`, `updateAge: 1d`).
- Cookie cache enabled for 5 minutes so most requests don't hit the `session` table.
- **Sign out** deletes the current session. **Sign out of all other devices** (Settings) revokes
  every other session. Changing the password revokes other sessions when the box is ticked.

## Protecting routes and data

1. **Route guards** (TanStack Router `beforeLoad`):
   - `_app.tsx` calls a `getSession` server function. No session → `redirect({ to: '/sign-in', search: { redirect: location.href } })`.
     The session (user id, name, email) goes into route context for child routes.
   - `_auth.tsx` (sign-in, sign-up): session present → redirect to `/dashboard`.
   - `index.tsx` (`/`): redirect to `/dashboard` or `/sign-in`.
   - The `redirect` search param is only followed if it is a **same-site path** (prevents open
     redirects), checked by one shared helper, `safeRedirect(value)`:
     1. It must match `^/(?![/\\])`: it starts with exactly one `/`, not followed by another `/` or
        a `\`. This rejects `https://evil.com`, `//evil.com` and `/\evil.com`, which browsers
        treat as other sites.
     2. It is then parsed with `new URL(value, window.location.origin)` (on the server, the app's
        `BETTER_AUTH_URL`), and the parsed URL's `origin` must equal the app's origin.
     3. If either check fails, or the value is missing, the user goes to `/dashboard` instead.
     The helper returns `pathname + search + hash` of the parsed URL, never the raw value.
2. **Server functions** (the real security boundary): every app server function uses one shared
   middleware, `authMiddleware`, which reads the session from the request headers with
   `auth.api.getSession({ headers })`. No session → throws a 401 error. The user id is passed to
   the handler in context. **Handlers never accept a user id from the client.**
3. **Every query is scoped** with `where: { userId: context.user.id, ... }`. Fetching or changing
   another user's row by id behaves as if it doesn't exist (404), so ids can't be probed.
4. On a 401 from any server function (e.g. the session expired in another tab), the client
   redirects to `/sign-in?redirect=<current path>`.

## What happens at sign-up

1. The client calls `authClient.signUp.email({ name, email, password })`.
2. better-auth creates the `user` and its `account` (with the password hash) and a `session`, and
   sets the cookie (`autoSignIn: true`).
3. A better-auth **`databaseHooks.user.create.after`** hook creates the 9 default categories
   (listed in `database.md`) for the new user id in one `createMany`. If it fails, the error is
   logged and the categories are created the first time `listCategories` finds none, so the user
   is never left without an Other category.
4. The client navigates to `/dashboard`.

## Account changes

| Action | better-auth API | Notes |
|---|---|---|
| Change name | `authClient.updateUser({ name })` | |
| Change password | `authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions })` | |
| Sign out | `authClient.signOut()` | Then navigate to `/sign-in`. |
| Sign out other devices | `authClient.revokeOtherSessions()` | |
| Delete account | `authClient.deleteUser({ password })` | Needs `user.deleteUser.enabled: true`. Cascades to every table (see `database.md`). |

Email change is not offered (it would need verification emails).

## Environment variables (documented in `.env.example` in the build phase)

| Variable | Used for |
|---|---|
| `BETTER_AUTH_SECRET` | Signs cookies and tokens. 32+ random characters. |
| `BETTER_AUTH_URL` | The app's public URL (e.g. `https://expense-tracker.vercel.app`; `http://localhost:3000` in development). |
| `DATABASE_URL` | Neon **pooled** connection string, used at runtime. |
| `DIRECT_DATABASE_URL` | Neon **direct** connection string, used only by Prisma migrations. |
