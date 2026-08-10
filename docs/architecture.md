# Architecture

## Greenfield baseline

The CareerBuddy workspace contained no files, package manifest, Git metadata,
or prior architecture. v0.1 therefore establishes a greenfield Next.js
monolith and records these boundaries as the initial architecture decision.

## Runtime

- Next.js 16 App Router, React 19, and strict TypeScript
- Node.js 20.18 and npm with an exact lockfile
- Tailwind CSS 4 and source-owned UI components
- Base UI primitives for accessible composite interactions
- SQLite through better-sqlite3 and Drizzle ORM
- Zod and React Hook Form for command and complex form validation
- Recharts for client-only charts
- Vitest and Playwright for verification

The app is local-only and binds to localhost. There is no authentication,
network API, telemetry, or external service in v0.1.

## Boundaries

```text
Presentation
  App Router pages, server components, client forms, charts
        ↓
Application
  server actions, commands, query composition, transactions
        ↓
Domain
  records, value types, errors, deterministic analytics
        ↓
Persistence
  repositories/query services, Drizzle schema, SQLite
```

Dependency rules:

- Components format and present results; they do not calculate analytics.
- src/domain imports no React, Next.js, Drizzle, or database modules.
- Server actions validate through application services and return typed
  ActionResult values.
- All commands take explicit careerId; season commands also take seasonId.
- Query services return plain objects rather than exposing mutable ORM rows to
  client components.
- Multi-row mutations use a single SQLite transaction.
- Any future assistant or API must call the same command and analytics layer.
- No tRPC, Redux, separate API service, or microservice is introduced.

## Write flow

1. A React Hook Form or server form submits to a server action.
2. Zod validates and normalizes the command.
3. The service verifies career ownership, season membership, and invariants.
4. Related writes execute in one transaction.
5. The action returns a typed success or field/domain error.
6. Affected routes are revalidated; the client redirects or shows an error.

Match creation additionally checks exactly eleven starters, unique player
appearances, attributed goals, and every referenced player before inserting
the match and appearances.

## Read flow

1. A server page resolves explicit career and season context.
2. Query services load normalized records from SQLite.
3. Pure functions in src/domain/analytics derive records, samples, trends,
   splits, and transfer summaries.
4. Server presentation formats dates, money, and cautious copy.
5. Client code is limited to interactive filters, entry forms, and Recharts.

## SQLite lifecycle

src/server/db/factory.ts owns connection creation. The application opens its
singleton lazily on the first query or command, which keeps route-module
evaluation and production builds free of database side effects. Every
connection enables:

```sql
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA journal_mode = WAL;
```

The busy timeout is active before the journal-mode transition so concurrent
local workers wait instead of failing immediately with SQLITE_BUSY. The
application singleton lives in src/server/db/client.ts. CLI scripts use the
factory and always close their connection. Migrations are explicit and
committed. Tests create isolated temporary files. Read-heavy foreign-key and
history paths have explicit indexes because SQLite does not add child-key
indexes automatically.

## UI system

The interface is dark-first with deep neutral surfaces, restrained positive
green/cyan, amber caution, and coral destructive states. Geist Sans is the
interface face and Geist Mono supplies tabular figures. Club identity is text
and generated initials only.

Press feedback is 140ms and animates transform only. Composite overlays use
opacity and transform with strong ease-out curves. Frequent navigation is
instant. Hover behavior is gated to hover-capable pointers, and reduced-motion
preferences remove movement while retaining useful fades.

Desktop uses a persistent sidebar. Mobile uses a compact header and fixed
Overview/Squad/Matches navigation with a More menu. Pages have contextual
empty states that point to the next useful action.

## Error strategy

- Zod issues become field or form messages without losing local form state.
- Domain failures use typed errors such as NOT_FOUND and CONFLICT.
- Unexpected transaction failures are logged server-side and return a safe,
  actionable message without a stack trace.
- Missing migrations receive a dedicated root state.
- Invalid career/season combinations resolve to not-found.
- Match deletion cascades only appearances.
- Career deletion is not exposed by routine UI; archive is the normal action.
