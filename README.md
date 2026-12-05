# LifeOS

LifeOS is a local-first personal workspace for tasks, study, projects, finance, habits, goals, notes and your calendar. It is built to feel calm and professional, store your data on your own computer, and stay understandable for someone learning software development.

> **Current status: Milestone 2 — Core modules.**
> A dashboard driven entirely by real data plus all eight core modules: Tasks, Projects, Goals, Study, Finance, Habits, Calendar and Notes. Settings and the accessible app shell are complete. Nothing shows demo or hardcoded records.

## What works today

- **Dashboard** — greeting, real task/study/habit summaries, today's tasks, habit check-ins, the next seven days of deadlines, active projects and goals, a finance snapshot, recent notes and overdue/upcoming counts.
- **Tasks** — create, edit, complete, delete, search and filter by view (today, upcoming, overdue, completed), status, priority, category and project. Due dates, categories and project links.
- **Projects** — CRUD with status, priority, progress, start date and deadline, plus milestones and linked tasks on the detail view.
- **Goals** — CRUD with status, progress and target date, plus milestones and an inline progress slider.
- **Study** — subjects, topics, study sessions, weekly totals, per-subject progress and a seven-day minutes chart.
- **Finance** — income/expense transactions, month summary, six-month trend, category breakdown, and savings goals with deposit/withdraw adjustments. Money is stored as integer cents.
- **Habits** — daily check-in grid, current and best streaks, weekly targets, archive/unarchive and delete.
- **Calendar** — month grid and agenda combining tasks, project deadlines, goal target dates, study exams and milestones.
- **Notes** — list and editor with pin, search, category and delete.
- **Settings** — display name, currency, time zone, week start and dashboard section visibility persisted to the database.
- React application shell with a responsive sidebar, mobile drawer, keyboard support, skip link and accessible focus states.
- Express REST API with layered routes, Zod validation, controllers, services and centralized error handling.
- Prisma schema for all models, with the initial migration applied.
- Seed script for the single local account, application settings and default categories. No demo tasks, transactions or other fake records.
- Vitest + Supertest API tests, Vitest + Testing Library UI tests, and Playwright responsive workflow tests.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, Vite 8, Tailwind CSS 4, Lucide icons, Recharts |
| Client data | Small API wrapper, `fetch`, React context and hooks |
| API | Node.js, Express 5 |
| Validation | Zod 4 |
| Database | SQLite locally and for tests; PostgreSQL for hosted deployments (Prisma 6) |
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

`server/.env.example` documents every supported value. Local development uses SQLite:

```dotenv
NODE_ENV=development
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
DATABASE_URL="file:C:/Users/YOUR_NAME/AppData/Local/LifeOS/data/lifeos.db?connection_limit=1"
LOCAL_USER_EMAIL="local@lifeos.local"
LOCAL_USER_NAME="Local User"
```

`server/.env` is gitignored. Never commit real secrets or personal database paths.

For local Neon development, the Neon CLI writes its environment variables to the root `.env.local` file, which is also gitignored. The server loads this file before `server/.env`: `DATABASE_URL` is used by the running app, while Prisma migration commands use `DATABASE_URL_UNPOOLED` when Neon provides it.

## Free deployment (Render + Neon)

Render's free web service has an ephemeral filesystem, so it must not store the production SQLite database. LifeOS supports PostgreSQL for hosting while retaining SQLite for local development and tests.

1. Create a free PostgreSQL project on Neon and copy its **direct** connection URL (not the pooled URL). Include `sslmode=require`.
2. On Render, create a Web Service for this repository with the repository root as its root directory.
3. Use these commands:

   ```text
   Build: npm ci --include=dev && npm run build
   Start: npm run db:deploy && npm run db:seed && npm start
   ```

4. Add these environment variables in Render:

   ```dotenv
   NODE_ENV=production
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DB?sslmode=require
   LOCAL_USER_EMAIL=you@example.com
   LOCAL_USER_NAME=Your Name
   CLIENT_ORIGIN=https://YOUR-SERVICE-NAME.onrender.com
   ```

   Render sets `PORT` automatically. Do not include quotes around the URL in the Render dashboard.
5. Deploy. The deployment applies the PostgreSQL migrations and seeds the account/settings/default categories. SQLite and PostgreSQL use separate Prisma schemas and migration histories; database commands select the right one from `DATABASE_URL`.

The deployed app currently has no authentication or multi-user authorization. Anyone who can reach the public service may view and change its single account. Do not put sensitive personal or financial data in a publicly reachable deployment until authentication is implemented. Existing data in your local SQLite file is not copied automatically; keep a backup before changing databases.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API on port 4000 and Vite on port 5173 together |
| `npm run setup` | First-time environment, database and seed setup |
| `npm run build` | Generates both Prisma clients and builds the production client |
| `npm start` | Runs the API and serves `client/dist` when it exists |
| `npm test` | Runs server and client unit tests |
| `npm run test:server` | Runs API tests against an isolated SQLite database |
| `npm run test:client` | Runs UI and utility tests |
| `npm run test:e2e` | Runs the Playwright workflow suite |
| `npm run db:migrate` | Creates a migration for the database selected by `DATABASE_URL` |
| `npm run db:deploy` | Applies pending migrations to the selected database |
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
│  ├─ src/components/      Layout, shared UI primitives and brand
│  ├─ src/context/         Settings and toast providers
│  ├─ src/hooks/           Data-fetching and debounce hooks
│  ├─ src/lib/             API client, labels, dates and formatting helpers
│  ├─ src/pages/           Dashboard, eight modules, settings and not-found
│  └─ src/tests/           Client unit tests
├─ server/
│  ├─ prisma/              SQLite and PostgreSQL schemas/migrations, plus seed
│  ├─ src/config/          Validated environment configuration
│  ├─ src/controllers/     HTTP request/response handling
│  ├─ src/middleware/      Local user, validation and errors
│  ├─ src/routes/          Route definitions
│  ├─ src/schemas/         Zod validation schemas
│  ├─ src/services/        Business logic and Prisma queries
│  └─ tests/               Isolated API tests
├─ e2e/                    Playwright workflow tests
├─ scripts/                Setup helper
├─ DEVELOPMENT_LOG.md      Decisions, issues and verification history
└─ README.md
```

## API

Base URL: `http://localhost:4000/api/v1`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API and database health |
| `GET` | `/dashboard` | Aggregated dashboard payload |
| `GET` | `/settings` | Current local account and preferences |
| `PATCH` | `/settings` | Update name, currency, time zone or week start |
| `GET` | `/categories?type=` | Categories for task, transaction, note, goal or project |
| `GET/POST` | `/tasks` | List with filters or create a task |
| `GET` | `/tasks/summary` | Open, today, overdue and completed counts |
| `PATCH/DELETE` | `/tasks/:id` | Update or delete a task |
| `GET/POST` | `/projects` | List or create projects |
| `GET/PATCH/DELETE` | `/projects/:id` | Project detail (with milestones/tasks), update or delete |
| `GET/POST` | `/goals` | List or create goals |
| `GET/PATCH/DELETE` | `/goals/:id` | Goal detail (with milestones), update or delete |
| `POST` | `/milestones` | Create a milestone for a goal or project |
| `PATCH/DELETE` | `/milestones/:id` | Update or delete a milestone |
| `GET/POST` | `/study/subjects` | List or create subjects |
| `GET/PATCH/DELETE` | `/study/subjects/:id` | Subject detail, update or delete |
| `POST` | `/study/subjects/:id/topics` | Create a topic inside a subject |
| `PATCH/DELETE` | `/study/topics/:id` | Update or delete a topic |
| `GET/POST` | `/study/sessions` | List or record study sessions |
| `PATCH/DELETE` | `/study/sessions/:id` | Update or delete a session |
| `GET` | `/study/summary` | Weekly minutes, streak and daily chart data |
| `GET/POST` | `/finance/transactions` | List with filters or create a transaction |
| `PATCH/DELETE` | `/finance/transactions/:id` | Update or delete a transaction |
| `GET` | `/finance/summary` | Range totals, category breakdown and trend |
| `GET/POST` | `/finance/savings-goals` | List or create savings goals |
| `PATCH/DELETE` | `/finance/savings-goals/:id` | Update or delete a savings goal |
| `POST` | `/finance/savings-goals/:id/adjust` | Deposit or withdraw against savings |
| `GET/POST` | `/habits` | List (optionally archived) or create habits |
| `PATCH/DELETE` | `/habits/:id` | Update, archive or delete a habit |
| `POST` | `/habits/:id/toggle` | Toggle a completion for a date |
| `GET` | `/habits/summary` | Active count, today completed and consistency |
| `GET/POST` | `/notes` | List with search/filter or create a note |
| `PATCH/DELETE` | `/notes/:id` | Update or delete a note |
| `GET` | `/calendar?from=&to=` | Combined calendar entries and per-day counts |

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

- All records are linked to a `userId`, even though Phase A has one local account.
- Money is stored as integer cents. Date-only values are stored at UTC midnight and exposed as `YYYY-MM-DD`.
- Settings store dashboard section visibility and the sidebar order preference as validated JSON.
- For local development, stop the app and copy the SQLite file to back it up. Production PostgreSQL backups are managed through the database provider.
- `npm run db:reset` permanently deletes local data. Back up first.

## Testing

```bash
npm test
npm run test:e2e
```

- Server tests use a disposable database at `server/prisma/test.db`, never your development database. They cover every module API plus dashboard and calendar aggregation, validation failures and cascade deletes.
- Playwright tests run against the real local API. Page tests only read data; workflow tests create uniquely named tasks, notes and habits and delete them again. The suite uses one worker because SQLite allows a single writer.
- The build is checked with `npm run build`.

## Local-first development and hosted deployment

Local development remains SQLite-based and requires no cloud services. Hosted deployments can use PostgreSQL, but authentication, authorization and multi-user support are **not** implemented yet.

## Known limitations

- No authentication, authorization, multi-user support or cloud sync yet.
- Dark theme tokens exist, but the theme switch is intentionally hidden until every screen is audited.
- The production Content Security Policy is disabled in `helmet` because the app needs a dedicated pass before public deployment.
- Notes are plain text; there is no rich-text editor or file attachments.
- Goal progress is manual. Savings goals track a balance, without a contribution history.
- There are no recurring transactions, budgets or import/export yet.
- `npm audit` reports high-severity findings in the Prisma 6 development CLI dependency chain. They are not shipped to the browser and require a Prisma 7 migration to resolve; this is documented in `DEVELOPMENT_LOG.md`.
- There is no CI pipeline yet.

## Next steps

- Review the modules and run the full test suite locally.
- Audit every screen with Lighthouse and a keyboard-only pass.
- Implement authentication and authorization before using the public deployment for private data.
