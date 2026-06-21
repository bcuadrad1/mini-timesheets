# mini-timesheets

Monorepo for a mini time-tracking app — Hono/Drizzle/SQLite API backend + Expo/React Native mobile frontend.

## Structure

```
mini-timesheets/
  apps/
    api/          Hono REST API + Drizzle ORM + better-sqlite3
    mobile/       Expo / React Native app w/ bottom tab navigation
  packages/
    shared/       Shared Zod schemas, types, calculations, date utils, i18n
```

## Prerequisites

- Node.js >= 20
- pnpm >= 11

## Setup

```sh
pnpm install
```

### Database

```sh
cd apps/api
pnpm db:generate    # Generate Drizzle migrations
pnpm db:migrate     # Apply migrations (creates sqlite.db)
```

The repo includes a pre-populated `sqlite.db` with sample employees, time entries, and approvals. To start fresh, delete `apps/api/sqlite.db` and run migrations — the database will be empty.

## Development

```sh
pnpm dev            # Starts API + mobile (iOS)
pnpm ios            # Same as above
pnpm android        # API + Android
```

Or run individually:

```sh
pnpm --filter api dev       # API on http://localhost:3000
pnpm --filter mobile ios    # Expo iOS
```

## Testing

```sh
pnpm test             # Runs all tests
pnpm --filter api test      # API tests (vitest)
pnpm --filter shared test   # Shared package tests
```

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

Once a week is approved for an employee, time entries falling within that Monday-Sunday week cannot be created, edited, or deleted. Other weeks for the same employee remain editable.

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
