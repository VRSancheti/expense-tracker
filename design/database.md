# Database design

This is the reviewer's main database document. `design/schema.prisma` must match it exactly;
any difference between the two is a bug. The **Database** screen in the mockups renders the diagram
and the table summaries below straight from this file.

## Diagram

```mermaid
erDiagram
  user ||--o{ session : "has"
  user ||--o{ account : "has"
  user ||--o{ category : "owns"
  user ||--o{ expense : "owns"
  category ||--o{ expense : "classifies"

  user {
    string id PK
    string name
    string email UK
    boolean emailVerified
    datetime createdAt
  }
  session {
    string id PK
    string userId FK
    string token UK
    datetime expiresAt
  }
  account {
    string id PK
    string userId FK
    string providerId
    string password "hashed"
  }
  verification {
    string id PK
    string identifier
    string value
    datetime expiresAt
  }
  rateLimit {
    string id PK
    string key UK
    int count
    bigint lastRequest
  }
  category {
    string id PK
    string userId FK
    string name
    string normalizedName "unique per user"
    string color
    string icon
    boolean isFallback "the Other category, one per user"
  }
  expense {
    string id PK
    string userId FK
    string categoryId FK
    int amountPaise "whole paise, 1 to 1 crore rupees"
    date spentOn "calendar date, from 2000-01-01"
    enum paymentMethod "CASH, UPI, CARD, OTHER"
    string note "optional, max 200"
    datetime createdAt "breaks ties on the same day"
  }
```

## Tables

Each table section below has a one-line summary and a field list. The mockups' Database screen
reads these sections, so keep the format: a `###` heading with the table name, one summary
paragraph, then a field table.

### user

One row per person with an account. Owned by better-auth (generated with its CLI).

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id created by better-auth. |
| name | text | Display name, e.g. "Priya Sharma". |
| email | text, unique | Sign-in email. Stored lowercased by better-auth. |
| emailVerified | yes/no | Always "no" for now; we don't send verification emails. |
| image | text, optional | Profile picture URL. Unused (no uploads), kept because better-auth expects it. |
| createdAt | date and time | When the account was created. |
| updatedAt | date and time | Last change to the row. |

### session

One row per signed-in browser or device. Owned by better-auth.

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id. |
| userId | link to user | Whose session this is. |
| token | text, unique | Secret session token stored in the session cookie. |
| expiresAt | date and time | When the session stops working (7 days, renewed while active). |
| ipAddress | text, optional | IP address the session was created from. |
| userAgent | text, optional | Browser that created it. |
| createdAt | date and time | When the user signed in. |
| updatedAt | date and time | Last time the session was refreshed. |

### account

How a user signs in. With email and password there is exactly one row per user, holding the
password hash. Owned by better-auth.

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id. |
| userId | link to user | Whose sign-in method this is. |
| accountId | text | Provider's id for the user (equals the user id for email and password). |
| providerId | text | Sign-in method; always "credential" (email and password). |
| password | text, optional | Password hash (never the password itself). |
| accessToken, refreshToken, idToken | text, optional | Only used by OAuth providers; always empty here. |
| accessTokenExpiresAt, refreshTokenExpiresAt | date and time, optional | Only used by OAuth providers. |
| scope | text, optional | Only used by OAuth providers. |
| createdAt | date and time | When the row was created. |
| updatedAt | date and time | Last change, e.g. a password change. |

### verification

Short-lived one-time values (e.g. password-reset tokens). Owned by better-auth. Unused today but
required by better-auth, so it exists from the start.

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id. |
| identifier | text | What the value is for, e.g. an email address. |
| value | text | The one-time secret. |
| expiresAt | date and time | When it stops working. |
| createdAt | date and time | When it was created. |
| updatedAt | date and time | Last change. |

### rateLimit

Counts recent sign-in and sign-up attempts so repeated guessing is slowed down. Owned by
better-auth (`rateLimit.storage: "database"`). It lives in the database rather than in memory
because each Vercel instance has its own memory, so in-memory counts wouldn't add up.

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id. |
| key | text, unique | What is being counted: the client's IP address plus the endpoint, e.g. sign-in. |
| count | whole number | Requests in the current time window. |
| lastRequest | big whole number | Time of the latest request, in milliseconds since 1970. |

### category

A spending category that belongs to one user, e.g. "Groceries". Each user has their own list,
which starts with 9 defaults at sign-up.

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id (cuid). |
| userId | link to user | Owner. Users only ever see their own categories. |
| name | text, max 40 characters | Name as typed, e.g. "Food & Dining". |
| normalizedName | text | The name trimmed and lowercased. Unique per user, so "Rent" and "rent " can't both exist. |
| color | text | One of a fixed set of colour keys (see business rules). Used in the chart and badges. |
| icon | text | One of a fixed set of lucide icon names (see business rules). |
| isFallback | yes/no | "Yes" only for the user's **Other** category, which can't be deleted or renamed. The database allows only one per user. |
| createdAt | date and time | When it was created. |
| updatedAt | date and time | Last change. |

### expense

One money-out entry for one user.

| Field | Type | Meaning |
|---|---|---|
| id | text, primary key | Random id (cuid). |
| userId | link to user | Owner. Users only ever see their own expenses. |
| categoryId | link to category | The category; must belong to the same user. |
| amountPaise | whole number | Amount in paise (₹1 = 100 paise). ₹1,250.50 is stored as 125050. Must be more than 0 and at most 1,00,00,00,000 (₹1 crore); the database checks both. |
| spentOn | calendar date | The day the money was spent, with no time part, so it never shifts between time zones. Not before 1 Jan 2000. |
| paymentMethod | one of a fixed list | Cash, UPI, Card or Other. |
| note | text, optional, max 200 characters | Free text, e.g. "Dinner at Saravana Bhavan". |
| createdAt | date and time | When it was entered. Breaks ties between expenses on the same day. |
| updatedAt | date and time | Last edit. |

## What happens on delete

| When this is deleted | What happens | Why |
|---|---|---|
| A **user** (Settings → Delete account) | Their sessions, accounts, categories and expenses are all deleted (**cascade**). | Nothing about a deleted user should be kept. |
| A **category** that still has expenses | The database **blocks** it (`NO ACTION`). The app first asks the user which category to move those expenses to, moves them, then deletes the category, all in one transaction. | No expense is ever left without a category, and nothing is deleted by accident. |
| A **category** with no expenses | It is deleted. | Nothing depends on it. |
| The **Other** category | The app refuses (the database would allow it). | It is the safe place to move expenses to, so it must always exist. |
| An **expense** | Only that row is deleted (hard delete, no undo). | Nothing depends on an expense. |
| A **rateLimit** row | better-auth overwrites rows as time windows roll over. | Not linked to any user. |

`NO ACTION` rather than `RESTRICT` on expense → category: `NO ACTION` is checked at the end of the
statement, so deleting a whole user (which cascades to both categories and expenses at once)
still works, while deleting just a category that has expenses fails.

## Indexes and why

| Table | Index | Why |
|---|---|---|
| user | unique `email` | Sign-in looks users up by email; no two accounts per email. |
| session | unique `token` | Every request looks the session up by its cookie token. |
| session, account | `userId` | Find or delete a user's sessions and sign-in methods. |
| verification | `identifier` | Look up one-time values by what they're for. |
| rateLimit | unique `key` | Every sign-in or sign-up attempt looks up its counter by key. |
| category | unique (`userId`, `normalizedName`) | Stops duplicate names per user, ignoring case and spaces. |
| category | unique (`id`, `userId`) | Lets the expense table check that its category belongs to the same user (see business rules). |
| category | unique `userId` where `isFallback` is yes (partial index) | Guarantees each user has at most one Other category. |
| expense | (`userId`, `spentOn` newest first, `createdAt` newest first) | Dashboard totals for this month, the 5 most recent and the default Expenses list order (newest date, then latest entered) can all be read straight from the index without extra sorting. Also serves the date-range filter. |
| expense | (`userId`, `categoryId`) | Spending by category, the category filter, expense counts on the Categories page, and the check when deleting a category ("does anything still use it?"), which looks up (`categoryId`, `userId`). |

Payment method and note search are not indexed: one person's expenses are a few thousand rows at
most, so filtering them after the `userId` index is fast enough.

## Business rules

1. **Ownership.** Every category and expense has a `userId`. Every server query filters by the
   signed-in user's id from the session, never an id sent by the browser.
2. **Same-owner category.** An expense's category must belong to the same user. The database
   enforces this: the expense's (`categoryId`, `userId`) pair must match a category's
   (`id`, `userId`) pair.
3. **Money.** Amounts are whole paise in a 32-bit integer. The limit of ₹1 crore (1,00,00,00,000
   paise) fits comfortably. The app accepts up to 2 decimal places in rupees and converts to paise.
   Amounts are shown as `₹1,23,456.00` (en-IN). A database check constraint
   `amountPaise > 0 AND amountPaise <= 1000000000` is added in the migration SQL, because Prisma
   can't express check constraints in the schema.
4. **Dates.** `spentOn` is a Postgres `date`. "Today" and "this month" are worked out in
   Asia/Kolkata. Dates from 1 Jan 2000 up to 1 year after today are allowed. The lower limit
   catches typos like 0202 and is also a database check constraint (`spentOn >= '2000-01-01'`);
   the upper limit moves with today, so only the app checks it.
5. **Categories.**
   - Names are 1 to 40 characters after trimming, and unique per user ignoring case.
   - `color` is one of: `orange`, `green`, `blue`, `pink`, `yellow`, `violet`, `red`, `cyan`,
     `teal`, `slate`.
   - `icon` is one of: `utensils`, `shopping-basket`, `car`, `shopping-bag`, `receipt`, `house`,
     `heart-pulse`, `clapperboard`, `circle-ellipsis`, `plane`, `graduation-cap`, `gift`,
     `fuel`, `smartphone`, `paw-print`, `dumbbell`.
   - Each user has exactly one category with `isFallback = yes` (**Other**). It is created at
     sign-up and can't be deleted or renamed (colour and icon can change). A partial unique index
     stops a second one being created; the app stops it being deleted.
6. **Payment methods** are a fixed list (Postgres enum `PaymentMethod`): `CASH`, `UPI`, `CARD`,
   `OTHER`, shown as Cash, UPI, Card, Other.
7. **Notes** are optional, trimmed, at most 200 characters; an empty note is stored as empty (null).

## Seed-data plan

**At every sign-up (production and development).** A better-auth `databaseHooks.user.create.after`
hook creates the user's default categories in one transaction:

| Name | Colour | Icon | Other? |
|---|---|---|---|
| Food & Dining | orange | utensils | no |
| Groceries | green | shopping-basket | no |
| Transport | blue | car | no |
| Shopping | pink | shopping-bag | no |
| Bills & Utilities | yellow | receipt | no |
| Rent | violet | house | no |
| Health | red | heart-pulse | no |
| Entertainment | cyan | clapperboard | no |
| Other | slate | circle-ellipsis | yes |

**Development database only** (`npm run db:seed`, never run against production):

- One demo user, **Priya Sharma** (`priya@example.com`, password `password123`), created through
  better-auth's sign-up API so the password hash and default categories are created the normal way.
- About 150 expenses spread over the last 4 months: daily small UPI payments (chai, auto rides,
  Swiggy orders of ₹80 to ₹600), weekly groceries (₹1,200 to ₹3,500), monthly rent (₹22,000 on the
  1st), monthly bills (electricity, Jio, broadband), a few larger card purchases (₹4,000 to ₹18,000).
- A second user, **Arjun Mehta** (`arjun@example.com`), with a handful of expenses, to check that
  users never see each other's data.
- The seed script is idempotent: it deletes and recreates only these two demo users.
