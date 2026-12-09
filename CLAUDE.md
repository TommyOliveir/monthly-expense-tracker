# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

npm-workspaces + Turborepo monorepo with two apps:

- `apps/api` — NestJS 11 REST API, Prisma 6 on PostgreSQL (Neon). Deployed on Render's Free instance type (binds `0.0.0.0:$PORT`, default 3001). It spins down after 15 minutes idle, so the first request after a break waits for a cold start.
- `apps/web` — Next.js 16 (App Router) + React 19, TanStack Query, Tailwind 4, shadcn/ui (`base-nova` style on `@base-ui/react`). Deployed on Vercel.

`apps/web/CLAUDE.md` applies inside the web app: this Next.js version has breaking changes, so read the relevant guide in `apps/web/node_modules/next/dist/docs/` before writing Next.js code.

## Commands

Run from the repo root unless noted.

```bash
npm run dev              # turbo: runs api (nest --watch) and web (next dev) together
npm run build
npm run check:push       # full gate: api lint+types+tests, web lint+types+tests
npm run format           # prettier over the whole repo
```

API (`cd apps/api`):

```bash
npm run start:dev
npm run lint:check       # `npm run lint` auto-fixes
npm run typecheck
npm test                                     # jest, *.spec.ts under src/
npx jest src/budget/budget.service.spec.ts   # single file
npx jest -t "test name"                      # single test by name
npm run test:e2e                             # test/*.e2e-spec.ts
npx prisma migrate dev --name <change>       # after editing prisma/schema.prisma
npx prisma db seed                           # seeds global default categories
npm run prisma:generate
```

Web (`cd apps/web`):

```bash
npm run dev
npm run lint
npm run typecheck
npm test                       # vitest run (no config file or tests exist yet)
npx vitest run path/to/file    # single file
```

The husky pre-commit hook runs `lint-staged` (eslint --fix on staged TS in each app) and then type-checks both apps, so a type error anywhere blocks commits.

## Environment

- API: `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL` (added to the CORS allowlist next to `http://localhost:3000`), `PORT`, `GOOGLE_CLIENT_ID` (audience checked when verifying Google ID tokens; `POST /auth/google` returns 500 without it). `JWT_SECRET` and `JWT_REFRESH_SECRET` are required and must differ: `loadJwtSecrets()` (`src/auth/jwt-secrets.ts`, provided as `JWT_SECRETS` in `AuthModule`) stops the API from starting otherwise. `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` (Cloudflare R2, for photos and documents) are required the same way: `loadR2Config()` (`src/storage/r2-config.ts`) stops startup when one is missing. `DATABASE_URL_UNPOOLED` is Neon's direct connection, used by the Prisma CLI for migrations.
- Web: `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (read in `src/shared/api/config.ts`, typed in `env.d.ts`). The Google button is hidden when the client ID is unset.
- `apps/api/neon.ts` is Neon branch config: non-default branches get a 7-day TTL.

## API architecture

- Feature modules under `src/` (`auth`, `user`, `budget`, `category`, `expense`, `property`, `unit`, `tenant`, `booking`, `payment`, `maintenance`, `dashboard`, `attachment`, `storage`, `prisma`), each with controller, service, and `dto/` validated by class-validator. The global `ValidationPipe` uses `whitelist` + `forbidNonWhitelisted`, so any request field not declared on the DTO is rejected with a 400. Monthly views read `?year&month` with `@Query() query: YearMonthQueryDto` (`src/common/dto/year-month-query.dto.ts`; `PartialType` of it when both are optional), never `ParseIntPipe` or `parseInt`.
- `src/user` is the user module (Prisma-backed, used by auth).
- `GET /health` (`AppController`) is a no-database liveness check. An external pinger calls it every 10 minutes to keep the Render Free instance from spinning down, so keep it free of database calls.
- Imports outside the current folder use the `@/` alias (`@/*` → `src/*`, e.g. `from '@/auth/guards/jwt-auth.guard'`), and same-folder imports use `./`. ESLint rejects `../` and `src/...` imports. The alias is defined in `tsconfig.json` and mirrored in Jest's `moduleNameMapper` (in `package.json` for unit tests, `test/jest-e2e.json` for e2e). `nest build` rewrites it to relative paths in `dist/`.
- Auth: passport-jwt bearer tokens. Protect routes with `@UseGuards(JwtAuthGuard)` and read the caller with `@GetUser('id')` (`src/auth/decorators/get-user.decorator.ts`). Both tokens carry `sid` (session id) and `type` (`access`/`refresh`). `JwtStrategy.validate` accepts only `type: 'access'` and looks up the session on every request, so logout or account deletion ends access immediately. Every user-owned query must filter by that `userId`. Google sign-in (`POST /auth/google`) verifies a Google Identity Services ID token, then finds the user by `googleId`, links by verified email, or creates a password-less user. Each login creates a row in `sessions` (one per device). The refresh token carries its id as `sid`, and only a SHA-256 hash of the current token is stored (`src/auth/refresh-token-hash.ts`; old argon2 hashes still verify once). `POST /auth/refresh` rotates it and `POST /auth/logout` deletes that one session, both taking `{ refresh_token }`. Access tokens last 15 minutes, and refresh tokens last 30 days, renewed on every refresh.
- Swagger UI is served at `/docs`.
- Data model (`prisma/schema.prisma`): `Budget` is unique per `(userId, year, month)`, and `POST /budget` upserts it. `Expense` stores denormalized `year`/`month` (derived from `date` in `ExpenseService.create`) for the `(userId, year, month)` index, so set them whenever you write `date`. Default categories exist in two forms: global rows from `prisma/seed.ts` (`userId = null`), and per-user copies that `UserService.create` makes at signup (`isDefault = true`, `userId` set). Category listing returns only the user's own rows, so the per-user copies are what users see. Expenses may reference any default, but defaults can't be edited or deleted. Money fields are `Decimal(12,2)`; services convert every Decimal to a number in a `to…Response` mapper (`toExpenseResponse`, `toUnitResponse`), because Prisma's Decimal serializes to a string. Unique-constraint errors become a 409 through `isUniqueViolation()` (`src/common/prisma/`). Rentals: a `Property` (unique name per user) has `Unit`s (unique label per property, `userId` copied for ownership checks). Ownership is checked with `findFirst({ where: { id, userId } })`, so another user's row is a 404.
- Tenants and bookings (`src/tenant`, `src/booking`): every renter, long-term or short-stay, is a `Tenant` (government ID stored as type + last 4 characters only) with `EmergencyContact`s. A `Lease` is monthly (`dueDay` 1–28, deposit defaults to rent × `depositMonths`); a `Stay` is nightly. Dates are `@db.Date` (UTC midnight in JS), and "today" is Manila's date (`getManilaToday`, `src/common/dates/calendar-date.ts`). Bookings on one unit may not overlap: `assertUnitIsFree` (`booking-conflict.ts`) runs inside a transaction after locking the unit row (`SELECT … FOR UPDATE`), treating a lease as `[startDate, endDate + 1)` (or `endedOn + 1` once ended, open-ended while active without an end date) and a stay as `[checkIn, checkOut)`; an overlap is a 409. A lease is closed with `POST /leases/:id/end` (`ENDED`, or `TERMINATED` before its end date) and can't be edited afterwards. `OCCUPIED` is never stored on a unit: `toUnitResponse` derives it from a lease or stay covering today and returns the stored status as `manualStatus`, plus `currentBooking`/`nextBooking`. Leases and stays reference their unit and tenant with `onDelete: NoAction`, and the services return 409 before deleting a unit, property or tenant that has bookings (a user delete still cascades).
- Payments (`src/payment`): a `Charge` (`RENT`, `DEPOSIT`, `STAY` or `OTHER`) belongs to exactly one lease or stay, and `Payment`s pay it down. `charge-schedule.ts` says which charges a lease or stay has: one rent per month of the term (a started month counts; open-ended leases keep going), the advance months and the deposit due on the start date, later months on `dueDay`, and one stay charge (nights × rate + cleaning) due on check-in. Monthly charges are created lazily by `ensureChargesThrough` (`createMany` with `skipDuplicates`; RENT, DEPOSIT and STAY always carry a period so the unique keys catch repeats, OTHER never does), at most 12 months ahead. The lease and stay services call `ChargeService.syncLeaseCharges` / `syncStayCharge` inside their transactions: unpaid charges not yet due follow the new terms, unpaid ones outside the term are deleted, paid and past-due ones stay as history. Status (`PAID`, `PARTIAL`, `UNPAID`, `OVERDUE` after the due date in Manila) is computed, never stored. Recording a payment locks the charge row and refuses more than the balance or a future date. A lease or stay with payments can't be deleted (409), and only `OTHER` charges can be edited or deleted. `GET /charges/due` (overdue or due within 7 days) is the in-app reminder behind the Payments nav badge.
- Maintenance (`src/maintenance`): a `MaintenanceRequest` belongs to a unit, optionally to the tenant who reported it and to a `MaintenancePerson` (a contact record with a trade, not an account). Status runs `OPEN` → `ASSIGNED` → `IN_PROGRESS` → `DONE`, or `CANCELLED`; setting or removing the assignee moves `OPEN` ↔ `ASSIGNED` (`statusForAssignee`, `maintenance-rules.ts`), and `completedOn` is set exactly while `DONE` (a CHECK constraint). `cost` is what the owner paid and `costPaidOn` when (it needs a cost); the Phase 5 dashboard counts it as an expense in that month, and it never goes into the personal tracker. `POST /maintenance-requests/:id/bill` bills the repair to the reporting tenant once, as an `OTHER` charge on the lease or stay they had on that unit on `reportedOn` (409 without one, or when already billed; `chargeId` is unique). Open repairs never change a unit's status: `toUnitResponse` returns them as `openRepairs` (`unitInclude` in `unit-response.ts`). A person with any request can't be deleted (409); they're marked inactive instead, and inactive people can't be assigned.
- Dashboard (`src/dashboard`): `GET /dashboard/summary?year&month` returns rental income (payments received that month, deposits left out), repair costs (`costPaidOn` in the month), net income, what is still owed on charges due by month end (after `ChargeService.ensureChargesForMonth`), occupancy as booked nights ÷ (listed units × nights in the month; an unlisted unit counts only if booked), and the same totals for the 6 months ending with the selected one. The month maths is pure and tested in `dashboard-math.ts`; money is summed as Decimal and converted once.
- Files (`src/attachment`, `src/storage`): the browser uploads straight to a private R2 bucket. `POST /attachments/presign` checks the kind, parent, type and size (`attachment-rules.ts`) and saves a `PENDING` row; the browser PUTs to the returned URL; `POST /attachments/:id/complete` checks the object exists and marks it `READY`. `GET /attachments?kind&parentType&parentId` returns ready files with 10-minute signed URLs. Parents are `PROPERTY`, `UNIT`, `LEASE` (`LEASE_DOCUMENT`), `PAYMENT` (`PAYMENT_RECEIPT`) and `MAINTENANCE_REQUEST` (`MAINTENANCE_PHOTO`). Each attachment has exactly one parent column set (a CHECK constraint in the migration; update it when a parent column is added). Deleting a parent deletes its rows first (cascade), then its R2 objects (`StorageService.deleteKeys`, which logs instead of throwing). Keys start with `users/<userId>/`.
- Prisma agent skills for this project live in `apps/api/.claude/skills/` (symlinked to `.agents/skills/`). The project is on Prisma 6. The `prisma-upgrade-v7` skill describes a migration, not the current setup.

## Web architecture

- All code lives under `src/`. Routes are in `src/app/` (`/`, `/login`, `/about`, …). Signed-in services live in the `(app)` route group (`/properties`, `/properties/[propertyId]`, `/tenants`, `/dashboard`, `/tenants/[tenantId]`, `/payments`, `/maintenance`, `/tracker`), whose layout adds the desktop sidebar and `AppAuthGate`. Navigation entries are in `features/navigation/navItems.ts`; add a service there when it ships. The installed app and the error/404 links open `APP_START_URL` (`/dashboard`); the manifest `id` is `APP_ID` (`/tracker`, the first start URL) and must never change, or installed apps become a different app.
- Imports: inside one feature (`src/features/<x>/`), the feature's own files are imported with relative paths (`../types/expense`, `./AuthProvider`). Leaving the feature (another feature, `src/shared/`, `src/app/`) uses the `@/` alias (`@/*` → `src/*`). Outside `src/features/`, `../` is not allowed. ESLint enforces all of this with one generated `no-restricted-imports` block per feature folder (`eslint.config.mjs`).
- Code used by more than one feature lives in `src/shared/`: `api/` (HTTP client, config, token store), `components/` (`ui/` holds the shadcn primitives), `constants/`, `hooks/`, `lib/`, `providers/`, `test-fixtures/`, `theme/`, `types/`. `shared/` never imports from `src/features/`; a type or fixture moves into `shared/` only once two or more features use it. The data and auth layers are:
  - `src/shared/api/client.ts`: the only fetch wrapper (`get`/`post`/`patch`/`del`). It attaches the bearer token and refreshes before sending when the token's `exp` has passed; on a 401 it refreshes and retries once. Refreshes are deduplicated within a tab and queued across tabs with the Web Locks API, and only a server rejection (not a network error) clears the session. Pass `{ requiresAuth: false }` for public calls.
  - `src/shared/providers/QueryProvider.tsx`: the React Query cache is persisted to `localStorage["ipon-query-cache"]` for 30 days (`maxAge`), so reopening the app shows the last data while it refetches. Data is fresh for 5 minutes (`staleTime`), and `gcTime` is `Infinity`: never set a timer option above 2^31-1 ms (~24.8 days), because it overflows and fires immediately. Bump `QUERY_CACHE_VERSION` when a cached response shape changes. Queries with `meta: { persist: false }` are never saved (attachment lists, whose signed URLs expire).
  - `src/features/<domain>/` (`attachments`, `auth`, `booking`, `budget`, `category`, `currency`, `dashboard`, `expense`, `maintenance`, `navigation`, `payment`, `property`, `pwa`, `tenant`, `tracker`), each split as `types/`, `api/<x>.ts` (one function per endpoint with the URL written inline: `fetchX` for reads, a plain verb for writes, e.g. `fetchBudgetSummary`, `createExpense`; the client generic sets the return type), `queries/<x>Keys.ts` (query-key factory), and `hooks/` (TanStack `useQuery`/`useMutation` wrappers that invalidate via the key factory). Hooks import the feature's API as a namespace (`import * as expenseApi from "../api/expense"`), so the names they return (`createExpense`) don't shadow the API functions. Test fixtures for a feature's own types go in `features/<domain>/test-fixtures/`. Follow this split for new features.
- Auth state: `src/shared/api/tokenStore.ts` is a module-level token store persisted to `localStorage["session"]`, synced across tabs via the `storage` event, with a subscribe API. `AuthProvider` (mounted in `src/app/layout.tsx` inside `QueryProvider`) mirrors it into React context and keeps the user object in `localStorage["user"]`. Use `useAuth()` to access it. When the tokens are cleared it also clears the React Query cache. There is no server-side auth gate: the redirect in `src/app/(app)/tracker/layout.tsx` is commented out, and `AppAuthGate` in the `(app)` layout shows a sign-in prompt instead.
- UI primitives are shadcn components in `src/shared/components/ui/`. Add more with the shadcn CLI per `components.json`.
- The React Compiler is on (`next.config.ts` and `vitest.config.mts`, `panicThreshold: "all_errors"`), so a component it can't compile fails the build and the tests. See `.claude/rules/coding-standards.md` §7 for what it can't compile and the fix (`src/shared/lib/runAsyncAction.ts`).

## Formatting

Prettier differs per app: the root config uses double quotes (applies to web), and `apps/api/.prettierrc` uses single quotes.
