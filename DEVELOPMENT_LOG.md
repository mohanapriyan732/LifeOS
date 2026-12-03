# LifeOS Development Log

This log records decisions, commands, problems and verification for each milestone. It is updated as the project grows.

## 2026-12-03 — Phase 0, Phase 1 plan, Milestone 1 Foundation

**Status:** Milestone 1 complete, awaiting review. Core modules are not started.

### Environment inspected

- Node.js `v26.13.0`
- npm `11.20.0`
- Windows, working from `C:\Users\abina\OneDrive\Desktop\projects`
- New project created at `lifeos/` so unrelated folders were untouched.

### Decisions made before implementation

- npm workspaces monorepo with `client` and `server`.
- ESM JavaScript on both sides; no TypeScript for Phase A.
- React 19 + Vite 8 + Tailwind CSS 4 for the client.
- Express 5 + Zod 4 + Prisma 6 + SQLite for the server.
- Prisma pinned to **6.19.3**. Prisma 7 generates a TypeScript-only client and needs a different adapter setup, which does not fit the plain-JavaScript backend yet.
- Single local user in Phase A, resolved by `LOCAL_USER_EMAIL` in middleware. Every service receives a `userId` and scopes queries by it so authentication can be added later without redesigning the schema.
- SQLite lives outside OneDrive by default to avoid sync locks while writing.
- Money is stored as integer cents when finance is implemented.
- Date-only fields use UTC midnight and will be exposed as `YYYY-MM-DD`.
- Goal progress is manual; savings goals track `targetCents` and `savedCents` without contribution history in v1.
- Milestone must belong to a Goal or a Project (exactly one). The schema cannot express this on SQLite, so the service layer will enforce it.
- No TanStack Query, drag-and-drop library, auth library, rich-text editor, Docker, Redis or paid service.
- Local production mode lets Express serve `client/dist`.
- Success responses use `{ data }`; errors use `{ error: { code, message, fields? } }`.

### Built in Milestone 1

**Database**

- Full Prisma schema for all planned models: User, ApplicationSettings, Category, Task, Subject, Topic, StudySession, Project, Milestone, Goal, Transaction, SavingsGoal, Habit, HabitCompletion, Note.
- Initial migration `20261203160253_init`.
- Idempotent seed for the local account, settings and 22 default categories. It creates no demo records.
- Default dashboard section visibility stored as validated JSON.

**Server**

- Validated environment configuration with safe startup failure.
- Shared Prisma client with development reload protection.
- `AppError`, Zod-aware validation middleware, Prisma error mapping, JSON 404s and safe malformed-JSON handling.
- Local-user middleware.
- `GET /api/v1/health`.
- `GET /api/v1/settings` and `PATCH /api/v1/settings`.
- Helmet, CORS restricted to the client origin, and a 1 MB JSON limit.
- Graceful shutdown on `SIGINT`/`SIGTERM`.

**Client**

- Tailwind 4 design tokens for a warm, minimal light theme. Dark values are pre-defined but the switch is hidden.
- Responsive app shell: fixed sidebar at `lg`, mobile drawer below it, focus trap, Escape to close, focus restoration and body scroll lock.
- Dashboard reading the real local user and settings, with an honest roadmap instead of fake analytics.
- Settings page with dirty-state tracking, inline validation, focus to the first invalid field, reset and toasts.
- 404 page, loading skeletons and connection-error state.
- API wrapper, `useApi` hook, settings/toast contexts, shared UI primitives and formatting helpers.
- Local Inter font assets, no external font request.

**Tooling and docs**

- Isolated API test database.
- 10 API tests, 9 client tests and Playwright smoke tests.
- `npm run setup` creates `.env` with an OS-appropriate database path, then generates Prisma Client, applies migrations and seeds.
- Root scripts for development, build, database tasks and tests.
- README and this log.
- Playwright config uses installed Edge on Windows, avoiding a browser download. Other platforms install Chromium once.

### Problems encountered and fixes

1. **Migration command failed during its automatic seed**
   - The migration itself applied successfully, but Prisma then tried to run `server/prisma/seed.js`, which did not exist.
   - Fixed by adding `seed-data.js` and `seed.js`, then running the seed manually.

2. **Seed configuration warning**
   - Prisma warned that `package.json#prisma` is deprecated.
   - Removed the block and kept an explicit `db:seed` script instead.

3. **API tests initially migrated the wrong database**
   - The first test run applied migrations to the development database because the Prisma CLI child process loaded `server/.env` instead of the test URL. The test client itself pointed at `test.db`, so the tables were missing and tests failed safely before touching real records.
   - Fixed by exporting `TEST_DATABASE_URL` and passing it explicitly to `prisma migrate deploy` in global setup. The suite now creates, migrates and deletes only `server/prisma/test.db`.

4. **One UI test imported the wrong path**
   - The test lived beside the component but imported through `src/components/ui/...`.
   - Fixed the relative import.

5. **E2E assertions were coupled to seed values**
   - The first Playwright run expected the seeded name and currency. The live local account had been edited by its owner, so those assertions were brittle and incorrect.
   - Rewrote the tests to assert structure, API-backed data presence and valid formats rather than personal values. The suite never writes to the development database.

6. **Audit findings accepted temporarily**
   - `npm audit` reports 4 high-severity issues in the Prisma 6 development CLI chain (`@prisma/config`, `deepmerge-ts`, `effect`). The suggested fix is Prisma 7.10.1, which conflicts with the plain-JavaScript Prisma Client decision.
   - These are development tooling dependencies, not browser code. Documented as a known limitation; revisit before public deployment.

### Verification performed

Commands:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run test -w server
npm run test -w client
npm run test:e2e
npm run build
npm run setup
```

Results:

- Prisma validation, generation and migration succeeded against `C:/Users/abina/AppData/Local/LifeOS/data/lifeos.db`.
- Seed created the local account and 22 categories; rerunning it is safe.
- Server: **10 tests passed**.
- Client: **9 tests passed**.
- Playwright: **8 passed, 2 intentionally skipped** (desktop-only and mobile-only assertions in the opposite project). The suite runs 4 shell tests in both the desktop and mobile projects.
- Production build succeeded.
- Manual API checks confirmed health, settings read, valid update, invalid currency/week start rejection, invalid time zone rejection and persistence after reload.
- Manual browser checks confirmed settings save through the UI, inline validation with focus management, 404 routing, mobile drawer open/close, focus restoration and zero console errors.
- Responsive verification at **1440×900**, **834×1112** and **390×844**: expected sidebar/mobile header switched at the correct breakpoints, no horizontal overflow.
- Lighthouse on the settings page: **Accessibility 100, Best Practices 100, SEO 100**, no reported failures. The first run exposed low-contrast faint text, so `--app-faint` was darkened from `#8b928c` to `#6a726b`; a valid `robots.txt` was also added.
- `npm run setup` completed successfully with an existing `.env`, proving it is safe to re-run.
- Git repository initialised on `main`. Initial commit `5c5c3a7` contains 70 files; `.env`, SQLite files, build output and test artefacts are excluded.

### Current data state

- The local account and default categories exist in the real SQLite database.
- No demo tasks, transactions, projects, habits or notes were created.
- The live database is user-owned; later checks avoid overwriting personal values.

### Known limitations at this checkpoint

- No authentication or multi-user support.
- Only health and settings APIs exist; modules are planned.
- Dark theme is prepared but not selectable.
- CSP is disabled until deployment hardening.
- Prisma dev-tool audit findings remain.
- No CI pipeline.

### Next step

Stop for Milestone 1 review. After approval, implement the Tasks module end to end and update this log before moving to the next module.

## 2026-12-03 — Milestone 2, all core modules

**Status:** Complete and verified. No review pause was requested after Milestone 1; the instruction was to finish the remaining modules end to end.

### Scope delivered

**Server**

- Tasks: CRUD, today/upcoming/overdue/completed views, search, status, priority, category and project filters, completion timestamps and summary counts.
- Projects and milestones: CRUD, status/priority/progress/dates, linked tasks, and exactly-one-parent milestone rules enforced in validation and services.
- Goals and milestones: CRUD, manual progress, status transitions and milestone completion.
- Study: subjects, ordered topics, study sessions, per-subject totals, weekly target progress, seven-day summary and streak.
- Finance: income/expense transactions, range summaries, six-month trend, category breakdown, savings goals and deposit/withdraw adjustments. Integer cents throughout.
- Habits: CRUD, archive/restore, daily toggles, seven-day grid, current/best streaks, weekly targets and consistency summary.
- Notes: CRUD, search, category filter, pinned filter and quick pin.
- Calendar: combined tasks, project deadlines, goal targets, exams and milestones for a date range, with per-day counts.
- Categories endpoint for form dropdowns, scoped by category type.
- Dashboard aggregation for greeting context, task counts and today's tasks, habit check-ins and overview, deadlines, active projects/goals, study and finance snapshots, recent notes and completed-today count.

**Client**

- Replaced the static dashboard roadmap with real API-driven sections, loading skeletons, error retry and honest empty states. Today's tasks and habits can be toggled from the dashboard.
- Full pages for Tasks, Projects (with milestone detail), Goals (with progress slider and milestones), Study (subjects/topics/sessions/summary/chart), Finance (summary/trend/transactions/savings), Habits (daily grid/streaks/archive), Calendar (month grid and agenda) and Notes (list/editor/pin/search).
- Shared primitives added: `Modal`, `ConfirmDialog`, `ProgressBar`, `SegmentedControl`, `Textarea`, `StatCard`, `useDebounced`, `labels.js` and date helpers.
- Every destructive action uses the accessible confirmation dialog, not `window.confirm`.
- Enabled all navigation entries and routes. The previous "Soon" placeholders are gone.

### Problems encountered and fixes

1. **Dashboard still showed the Milestone 1 roadmap**
   - It was replaced with the real `/dashboard` payload. The page now renders aggregated data only and never invents analytics.

2. **Playwright task checkbox assertion raced the refetch**
   - `check()` could observe the checkbox before the PATCH refetch replaced it.
   - Switched to `click()` and asserted the resulting accessible label (`Mark ... as not completed`), which reflects the persisted state.

3. **Notes form labels were not associated with their inputs**
   - `htmlFor` values were `note-title`, `note-category` and `note-content`, while the input ids were `title`, `categoryId` and `content`.
   - Fixed the three `htmlFor` values so labels, error focus and `getByLabel` all work.

4. **Edge mobile emulation on Windows misplaces bottom-of-viewport clicks**
   - With `devices['Pixel 7']`, Edge reported `innerWidth`/`innerHeight` larger than `clientWidth`/`visualViewport`, so Playwright's actionability check clicked at coordinates that hit other elements near the bottom of a page or modal. A narrow viewport without mobile emulation completed the same flow successfully, proving the app layout is sound.
   - Write workflows now run in the desktop project. Every module page still loads in the mobile project, with heading, error-state and horizontal-overflow assertions. This is documented in the test file.

5. **Smoke check returned 404 for `GET /milestones`**
   - Expected: milestones are created and changed through `POST /milestones` and `PATCH/DELETE /milestones/:id`, and listed through their goal or project detail. No standalone list endpoint exists.

6. **Parallel Playwright workers made SQLite writes fight each other**
   - The suite ran test files in parallel and repeats of the write workflows could overlap. SQLite allows one writer, so requests queued and some took several seconds; a page could refetch before the previous write was visible, which produced flaky assertions. Overlapping repeats also created duplicate records.
   - The database URL now sets `connection_limit=1` (documented in `.env.example`, `scripts/setup.js` and the README) and Playwright runs with `fullyParallel: false` and `workers: 1`. The full suite now passes reliably in about 30 seconds.

### Verification performed

Commands:

```bash
npm run test -w server
npm run test -w client
npx playwright test
npm run build
```

Results:

- Server: **20 tests passed** across 2 files. Coverage includes CRUD for every module, dashboard/calendar aggregation, validation failures, future-date habit rejection and cascade deletes.
- Client: **9 tests passed**.
- Playwright: **27 passed, 2 intentionally skipped** — the desktop-only and mobile-only responsive assertions are skipped in the opposite project. Write workflows run only in the desktop project (see problem 4), so the mobile project covers every module page, navigation and horizontal overflow.
- Production build succeeded (`client/dist`, main JS 434.92 kB / 120.47 kB gzip).
- Live API smoke check confirmed the dashboard, tasks, projects, goals, study, finance, habits, notes, calendar and categories endpoints all respond with the expected payload shapes.
- E2E workflow tests create uniquely named tasks, notes and habits and delete them again. Leftover records from the failed mobile attempt and earlier debugging runs were removed with the API; the tasks, notes and habits tables were confirmed empty afterwards.

### Current limitations after Milestone 2

- No authentication, authorization, multi-user support or cloud sync.
- Dark theme is prepared but not selectable.
- CSP is disabled until deployment hardening.
- Notes are plain text; no attachments or rich text.
- Goal progress is manual; savings goals have no contribution history.
- No recurring transactions, budgets or import/export.
- Prisma dev-tool audit findings remain.
- No CI pipeline.

