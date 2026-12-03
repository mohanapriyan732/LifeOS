# LifeOS

LifeOS is a local-first personal workspace for tasks, study, projects, finance, habits, goals, notes and your calendar. It is built to feel calm and professional, store your data on your own computer, and stay understandable for someone learning software development.

> **Current status: Milestone 1 — Foundation.**
> The application shell, local database, settings API, dashboard foundation and test setup are working. The nine core modules are **not implemented yet**. Nothing on the dashboard shows sample data.

## What works today

- React application shell with a responsive sidebar, mobile drawer, keyboard support, skip link and accessible focus states.
- A dashboard that reads your real local account and workspace preferences from SQLite.
- A settings page that persists display name, currency, time zone and week start to the database.
- Express REST API with layered routes, validation, controllers, services and centralized error handling.
- Prisma schema for all planned modules, with the initial migration applied.
- Seed script for the single local account, application settings and default categories. No demo tasks, transactions or other fake records.
- Vitest + Supertest API tests, Vitest + Testing Library UI tests, and Playwright responsive smoke tests.

## Planned modules

Tasks, Study, Projects, Finance, Habits, Goals, Calendar and Notes are shown in the navigation as **Soon**. They will be built one approved milestone at a time.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, Vite 8, Tailwind CSS 4, Lucide icons, Recharts (ready for finance charts) |
| Client data | Small typed API wrapper, `fetch`, React context and hooks |
| API | Node.js, Express 5 |
| Validation | Zod 4 |
| Database | SQLite with Prisma 6 |
| Tests | Vitest, Supertest, Testing Library, Playwright |

Prisma is pinned to **6.19.3** because Prisma 7 generates a TypeScript-only client by default. The backend intentionally stays plain JavaScript for now.

## Requirements

- Node.js **20.19+** or **22.12+**
- npm 10+
- Windows, macOS or Linux

## Quick start

```bash
npm install
npm run setup
npm run dev
```

Open <http://localhost:5173>.

`npm run setup`:

1. Creates `server/.env` from `server/.env.example` if it does not exist.
2. Places the SQLite database outside your project and outside OneDrive by default:
   - Windows: `%LOCALAPPDATA%\LifeOS\data\lifeos.db`
   - macOS: `~/Library/Application Support/LifeOS/data/lifeos.db`
   - Linux: `$XDG_DATA_HOME/LifeOS/data/lifeos.db` (or `~/.local/share/LifeOS/data/lifeos.db`)
3. Generates Prisma Client, applies migrations and creates the local account, settings and default categories.

To use a different location, edit `DATABASE_URL` in `server/.env` before running setup. Use forward slashes in the URL, even on Windows. Stop the server before moving an existing database file.

### Environment variables

`server/.env.example` documents every supported value. The important ones are:

```dotenv
NODE_ENV=development
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
DATABASE_URL="file:C:/Users/YOUR_NAME/AppData/Local/LifeOS/data/lifeos.db"
LOCAL_USER_EMAIL="local@lifeos.local"
LOCAL_USER_NAME="Local User"
```

`server/.env` is gitignored. Never commit real secrets or personal database paths.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API on port 4000 and Vite on port 5173 together |
| `npm run setup` | First-time environment, database and seed setup |
| `npm run build` | Builds the production client |
| `npm start` | Runs the API and serves `client/dist` when it exists |
| `npm test` | Runs server and client unit tests |
| `npm run test:server` | Runs API tests against an isolated SQLite database |
| `npm run test:client` | Runs UI and utility tests |
| `npm run test:e2e` | Runs the Playwright smoke suite |
| `npm run db:migrate` | Creates a new migration during development |
| `npm run db:deploy` | Applies pending migrations |
| `npm run db:seed` | Creates missing defaults; safe to run repeatedly |
| `npm run db:studio` | Opens Prisma Studio |
| `npm run db:reset` | **Destructive:** drops the database, reapplies migrations and reseeds |

### Playwright browser

The Playwright config uses **Microsoft Edge** automatically on Windows, so no browser download is needed there. On other systems, install Chromium once:

```bash
npx playwright install chromium
```

Override the browser with `PLAYWRIGHT_CHANNEL`, for example `PLAYWRIGHT_CHANNEL=chrome`.

## Project structure

```text
lifeos/
├─ client/                 React application
│  ├─ src/components/      Layout, UI primitives and brand
│  ├─ src/context/         Settings and toast providers
│  ├─ src/hooks/           Data-fetching hook
│  ├─ src/lib/             API client and formatting helpers
│  ├─ src/pages/           Dashboard, settings and not-found pages
│  └─ src/tests/           Client unit tests
├─ server/
│  ├─ prisma/              Schema, migrations and seed
│  ├─ src/config/          Validated environment configuration
│  ├─ src/controllers/     HTTP request/response handling
│  ├─ src/middleware/      Local user, validation and errors
│  ├─ src/routes/          Route definitions
│  ├─ src/schemas/         Zod validation schemas
│  ├─ src/services/        Business logic and Prisma queries
│  └─ tests/               Isolated API tests
├─ e2e/                    Playwright smoke tests
├─ scripts/                Setup helper
├─ DEVELOPMENT_LOG.md      Decisions, issues and verification history
└─ README.md
```

## API

Base URL: `http://localhost:4000/api/v1`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API and database health |
| `GET` | `/settings` | Current local account and preferences |
| `PATCH` | `/settings` | Update name, currency, time zone or week start |

Successful responses use:

```json
{ "data": { } }
```

Errors use safe messages and stable codes:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "fields": { "currency": "Use a three-letter currency code, for example USD." }
  }
}
```

## Data and backups

- All records are linked to a `userId`, even though Phase A has one local account. This is the foundation for authentication and PostgreSQL later.
- Money is stored as integer cents. Date-only values are stored at UTC midnight and will be exposed as `YYYY-MM-DD`.
- The settings page also stores dashboard section visibility as validated JSON.
- To back up, stop the app and copy the SQLite file. To restore, replace it while the app is stopped.
- `npm run db:reset` permanently deletes local data. Back up first.

## Testing

```bash
npm test
npm run test:e2e
```

- Server tests use a disposable database at `server/prisma/test.db`, never your development database.
- Playwright tests run against the real local API but only read data.
- The build is checked with `npm run build`.
- At the Milestone 1 checkpoint, Lighthouse scored 100 for accessibility, best practices and SEO on the settings page.

## Local-first today, SaaS-ready later

Phase A deliberately has no login, payments or cloud services. The layering and per-user data model are prepared for a later Phase B: real authentication, PostgreSQL, ownership rules and deployment hardening. Those are **not** implemented yet.

## Known limitations

- No authentication, authorization, multi-user support or cloud sync yet.
- Core modules beyond the dashboard and settings are not built.
- Dark theme tokens exist, but the theme switch is intentionally hidden until every module is audited.
- The production Content Security Policy is disabled in `helmet` because the app needs a dedicated pass before public deployment.
- `npm audit` reports high-severity findings in the Prisma 6 development CLI dependency chain. They are not shipped to the browser and require a Prisma 7 migration to resolve; this is documented in `DEVELOPMENT_LOG.md`.
- There is no CI pipeline yet.

## Next milestone

Review Milestone 1, then implement the Tasks module end to end: database-backed CRUD, filtering, due dates, categories and tested UI.
