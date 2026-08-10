# CareerBuddy

CareerBuddy v0.1 is a local, single-user football career tracker built with
Next.js, SQLite, and Drizzle. It stores multiple careers and seasons, squad
history, match appearances, development snapshots, transfers, and recruitment
targets, then derives dashboards and descriptive analytics from those records.

The application starts empty. It has no authentication, telemetry, cloud
service, or external HTTP API.

## Requirements

- Node.js 20.18.x
- npm 11.x
- A local Windows, macOS, or Linux development environment

Dependency versions are exact and the lockfile is committed. Package lifecycle
scripts are disabled by default in .npmrc; the one required native dependency
is rebuilt explicitly.

## Fresh setup

```bash
npm ci
npm rebuild better-sqlite3 --ignore-scripts=false
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The development server binds to localhost.

Copy .env.example to .env.local only if you want to change the database path.
The default database is data/careerbuddy.db; database, WAL, SHM, and backup
files are ignored by Git.

## Commands

| Command             | Purpose                                                 |
| ------------------- | ------------------------------------------------------- |
| npm run dev         | Start the localhost development server                  |
| npm run build       | Create a production build                               |
| npm run lint        | Run ESLint                                              |
| npm run typecheck   | Run strict TypeScript checks                            |
| npm test            | Run unit and integration tests                          |
| npm run test:coverage | Run tests and write a local coverage report            |
| npm run test:e2e    | Run Playwright workflows                                |
| npm run verify      | Run formatting, lint, types, tests, and build           |
| npm run db:migrate  | Apply committed migrations                              |
| npm run db:generate | Generate a migration after an intentional schema change |
| npm run db:check    | Run SQLite integrity and foreign-key checks             |
| npm run db:backup   | Create a consistent timestamped backup                  |
| npm run db:studio   | Open Drizzle Studio                                     |
| npm run db:seed     | Explicitly add the fictional development career         |

The seed command is idempotent and never runs during install, migration,
development startup, or tests. It creates Northbridge Athletic — 2026/27 only
when that fixed career ID is absent.

## Database operations

Migrations under drizzle/ are the schema source of truth. Schema push is not
part of the normal workflow.

To back up:

```bash
npm run db:check
npm run db:backup
```

Backups are written under data/backups/. To restore while the app is stopped,
move the current database and its -wal/-shm companions out of data/, copy the
chosen backup to the configured database path, and run npm run db:check. Keep
the old files until the restored database is verified.

Tests use temporary databases and must never point at the development database.
Application connections are opened lazily, so tooling that only imports route
modules (including production builds) does not create or lock the local database.

## Supply-chain posture

- npm is used; Bun is not required.
- Direct dependencies and overrides are pinned exactly in package.json.
- package-lock.json is committed.
- Lifecycle scripts default to disabled.
- Only better-sqlite3 needs an explicitly enabled native install step.
- Run npm audit and npm audit signatures when refreshing dependencies.
- Review lockfile and install-script changes before accepting upgrades.

## Product boundaries

v0.1 intentionally excludes authentication, hosting, OCR, AI features,
predictions, role-fit scores, replacement engines, manager moves, complete
league tables, offline/PWA behavior, and full football accounting. Analytics
use cautious descriptive language and expose samples rather than implying
causation.

See [architecture](docs/architecture.md) and [data model](docs/data-model.md).
