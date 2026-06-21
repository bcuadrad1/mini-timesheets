# mini-timesheets

Monorepo for a mini time-tracking app — Hono/Drizzle/SQLite API backend + Expo/React Native mobile frontend.

Built as a take-home assessment demonstrating a shared TypeScript package, REST API, mobile client, approval workflow, overtime calculations, localization, and automated testing.

## Structure

```
mini-timesheets/
  apps/
    api/          Hono REST API + Drizzle ORM + better-sqlite3
    mobile/       Expo / React Native app w/ bottom tab navigation
  packages/
    shared/       Shared Zod schemas, types, calculations, date utils, i18n
```

## Features

- **Employee management** — Create, edit, list, deactivate/reactivate employees
- **Time entry tracking** — Create, edit, delete time entries per employee per day (0.25–24h); auto-rejects duplicates on `(employeeId, date)`
- **Weekly summary** — Per-employee weekly totals with overtime calculation (>40h at 1.5× rate) and approval status
- **Weekly approval** — Approve or reject an employee's week; approved weeks lock all time entries in that Mon–Sun range (create/edit/delete blocked); rejected weeks remain editable
- **i18n** — English and Spanish UI, toggled in-app; API error responses respect `Accept-Language` header
- **Validation** — Zod schemas on the API; future dates, out-of-range hours, missing fields, and inactive employees rejected server-side

## Prerequisites

- Node.js >= 20
- pnpm >= 11
- Expo Go (iOS/Android) or a development build for the mobile app

## Setup

```sh
pnpm install
```

### Database

```sh
cd apps/api
pnpm db:migrate     # Creates sqlite.db with tables
```

`sqlite.db` is ignored by Git and is created locally by running migrations. After migrations, the database is empty. Add employees and time entries through the mobile app or API.

If you modify the schema, regenerate migrations with `pnpm db:generate` before running `pnpm db:migrate`.

### Environment

| Variable | Default | Description |
|---|---|---|
| `BETTER_SQLITE3_DB` | `./sqlite.db` | SQLite database file path; overridden to `./test.sqlite.db` during tests |

## Development

Run the API alone (no mobile client):

```sh
pnpm --filter api dev            # http://localhost:3000
```

Start everything together:

```sh
pnpm dev            # API + Expo iOS
pnpm ios            # same as above
pnpm android        # API + Expo Android
```

Start the mobile client separately (while the API is already running):

```sh
pnpm --filter mobile ios         # Expo iOS
pnpm --filter mobile android     # Expo Android
pnpm --filter mobile start       # Expo dev server (scan QR with Expo Go)
```

## Mobile

Three bottom-tab screens:

- **Employees** — List, search, add, edit, deactivate/reactivate employees; EN/ES locale toggle
- **Time Entries** — List, search, add, edit, delete time entries; approved-week entries are hidden from edit/delete
- **Weekly Summary** — Week-navigable summary per employee with total/overtime/pay, approval status badge, approve/reject buttons

## Testing

```sh
pnpm test                   # All tests
pnpm --filter api test      # API integration tests (vitest)
pnpm --filter shared test   # Shared package unit tests (vitest)
```

### Test Coverage

| Area | Tests | What's covered |
|---|---|---|
| Shared calculations | 4 | Regular/overtime hours and pay at various hour values (exact 40, over 40, under 40, decimal) |
| Approval locking | 1 | Edit and delete are blocked (409 WEEK_APPROVED) after a week is approved |
| Validation | 4 | Duplicate entry rejection (409), inactive employee blocks creation (400), rejected week allows editing (200), Spanish i18n error message |

Tests use an isolated `test.sqlite.db` — no interference with the development database.

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/employees` | List employees (`?showInactive=true`) |
| POST | `/employees` | Create employee |
| PUT | `/employees/:id` | Update employee |
| PATCH | `/employees/:id/deactivate` | Deactivate employee |
| PATCH | `/employees/:id/reactivate` | Reactivate employee |
| GET | `/time-entries` | List time entries (`?employeeId=`) |
| POST | `/time-entries` | Create time entry |
| PUT | `/time-entries/:id` | Update time entry |
| DELETE | `/time-entries/:id` | Delete time entry |
| GET | `/weekly-summary` | Weekly summary (`?weekStart=YYYY-MM-DD`) |
| GET | `/weekly-approvals` | List all approvals |
| POST | `/weekly-approvals/approve` | Approve a week |
| POST | `/weekly-approvals/reject` | Reject a week |

### Approval Locking

Once a week is **approved** for an employee, time entries falling within that Monday–Sunday range cannot be created, edited, or deleted. Other weeks for the same employee remain editable.

**Rejected** weeks do **not** lock entries — they can still be edited or deleted, allowing the employee to correct their hours and request re-approval.

## Shared Package (`@mini-timesheets/shared`)

| Export | Contents |
|---|---|
| `@mini-timesheets/shared/schemas` | Zod schemas (`employeeSchema`, `timeEntrySchema`) |
| `@mini-timesheets/shared/types` | TypeScript types (`Employee`, `TimeEntry`, `ApprovalStatus`) |
| `@mini-timesheets/shared/calculations` | `calculateWeeklySummary` (regular/overtime hours & pay) |
| `@mini-timesheets/shared/dates` | `getWeekStart`, `getWeekEnd` (Monday-anchored) |
| `@mini-timesheets/shared/i18n` | English & Spanish translations |
| `@mini-timesheets/shared` | Re-exports everything above |

## i18n

English and Spanish included. Toggle via the EN/ES button on the Employees screen. Add new languages by creating a file in `packages/shared/src/i18n/` and adding it to the `translations` record.

## Screenshots

### Employees

<p align="center">
  <img src="docs/screenshots/employee%20screen.png" width="250" alt="Employees list" />
    &emsp;
  <img src="docs/screenshots/employee%20screen%20add%20new%20employee%20modal.png" width="250" alt="Add employee modal" />
</p>

### Time Entries

<p align="center">
  <img src="docs/screenshots/time%20entry%20screen.png" width="250" alt="Time entries list" />
  &emsp;
  <img src="docs/screenshots/time%20entry%20screen%2C%20new%20entry.png" width="250" alt="New time entry" />
</p>

### Weekly Summary & Approvals

<p align="center">
  <img src="docs/screenshots/summary%20screen%20approved%20and%20rejected%20status.png" width="300" alt="Summary with approval statuses" />
</p>

### Approval Locking

<p align="center">
  <img src="docs/screenshots/time%20entry%20screen%2C%20edit%20error%20approved%20week.png" width="300" alt="Approved week blocks edit/delete" />
</p>

When a week is approved, the API returns a validation error and the edit/delete buttons are hidden in the UI — time entries in that Monday–Sunday range cannot be modified.

### Localization

<p align="center">
  <img src="docs/screenshots/employee%20screen%2C%20i18n%20tab%20active%20to%20ES.png" width="300" alt="Spanish UI" />
</p>
