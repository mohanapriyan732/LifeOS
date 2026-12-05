# LifeOS Complete UI/UX Redesign Plan

**Phase 1 Status**: ✅ Audit Complete  
**Date**: 2026-12-03  
**Current Branch**: main  
**Git Status**: Clean (3dd8f30 - Add all LifeOS modules with real API, UI and tests)

---

## Executive Summary

LifeOS is a well-architected, local-first personal productivity application with 8 fully-functional modules. The codebase demonstrates solid engineering practices: React 19 + Vite 8 + Tailwind v4, comprehensive Prisma schema, consistent component patterns, proper error/loading/empty states throughout. 

**However**, the UI/UX has significant gaps against the "personal command centre" vision:
- **No dark mode** (tokens exist but never implemented)
- **No command palette** (Ctrl+K) or global search
- **No keyboard shortcuts system**
- **Basic dashboard** — static cards, no customization
- **No drag-and-drop** anywhere
- **Limited micro-interactions** (no toast position config, no reduced motion support)
- **Typography/scale inconsistencies** across modules
- **Mobile experience** needs refinement (sheet transitions, touch targets)

---

## Current State Assessment

### ✅ Strengths (Preserve These)
| Area | Details |
|------|---------|
| **Architecture** | Clean separation: `components/layout`, `components/ui`, `pages`, `hooks`, `context`, `lib` |
| **Data Layer** | Prisma + SQLite, local-first, no auth complexity yet |
| **API** | RESTful, consistent error handling (`ApiError` with field-level messages) |
| **Component Library** | Button, Card, Modal, Badge, ProgressBar, StatCard, SegmentedControl, FormField, Input, Select, Textarea, ConfirmDialog, Toast, Skeleton, EmptyState, ErrorState, PageHeader — all well-typed and accessible |
| **State Management** | React Query via `useApi` hook, proper loading/error/refetch patterns |
| **Forms** | Consistent validation UX, field-level errors, auto-focus on error |
| **Icons** | Lucide React, consistent sizing (`h-4 w-4`, `h-3.5 w-3.5`) |
| **Date Handling** | Dayjs + custom `formatDate`, `formatWeekStart` utilities |
| **Responsive** | Grid-based layouts with `sm:`, `md:`, `xl:` breakpoints |

### ⚠️ Gaps (Redesign Targets)
| Area | Current | Target |
|------|---------|--------|
| **Theme** | Light only (dark tokens in CSS, unused) | Full light/dark with system sync, instant toggle |
| **Command Palette** | None | Ctrl+K global search + commands (navigation, create, actions) |
| **Keyboard Shortcuts** | None | Global + contextual (G-D dashboard, G-T tasks, / search, ? help) |
| **Dashboard** | Fixed stat cards + sections | Customizable widgets, density toggle, time-range filters |
| **Drag & Drop** | None | Task reorder, project board columns, habit reorder, widget move |
| **Global Search** | None | Fuzzy search across all entities (tasks, projects, notes, habits, finance, goals) |
| **Micro-interactions** | Basic hover/focus | Staggered entrance, toast stacking, loading skeletons per module, reduced motion |
| **Mobile Nav** | Basic sheet | Spring-animated sheet, swipe gestures, bottom nav on <640px |
| **Typography** | Inconsistent scales | Unified scale: display/heading/body/caption with fluid clamping |
| **Color System** | Basic semantic tokens | Extended palette: accent variants, status tones, data-viz categorical |
| **Data Visualization** | Recharts only in Study | Sparklines in dashboard, habit heatmaps, finance trends, goal progress rings |

---

## Redesign Phases (2–7)

### Phase 2: Design System Foundation (Week 1)
**Goal**: Establish the visual language and reusable primitives

#### 2.1 Color & Theme System
- Extend `client/src/styles/index.css` with:
  - **Full dark mode**: Map every `--app-*` token to dark variants
  - **Accent palette**: 9-step scale (50–950) for primary brand color
  - **Status tones**: success, warning, danger, info — each with bg/border/text variants
  - **Data-viz categorical**: 12-color accessible palette (colorblind-safe)
  - **Semantic aliases**: `--color-fg`, `--color-fg-muted`, `--color-bg`, `--color-bg-raised`, `--color-border`, `--color-border-strong`
- Implement `ThemeProvider` context (localStorage + `prefers-color-scheme` + manual toggle)
- Add theme toggle to Settings page (replace placeholder badge)

#### 2.2 Typography Scale
```css
/* Fluid type scale using clamp() */
--text-display: clamp(2.25rem, 4vw + 1rem, 3.5rem);     /* 36–56px */
--text-h1: clamp(1.875rem, 3vw + 0.75rem, 2.5rem);      /* 30–40px */
--text-h2: clamp(1.5rem, 2vw + 0.5rem, 2rem);           /* 24–32px */
--text-h3: clamp(1.25rem, 1.5vw + 0.25rem, 1.5rem);     /* 20–24px */
--text-body-lg: clamp(1.125rem, 1vw + 0.5rem, 1.25rem); /* 18–20px */
--text-body: 1rem;                                       /* 16px */
--text-sm: 0.875rem;                                     /* 14px */
--text-xs: 0.75rem;                                      /* 12px */
--text-caption: 0.625rem;                                /* 10px */
--font-sans: 'Inter Variable', system-ui, sans-serif;
--font-mono: 'JetBrains Mono Variable', monospace;
```
- Load Inter Variable + JetBrains Mono Variable via `@font-face` (self-hosted)
- Apply to `PageHeader`, `CardTitle`, `StatCard`, form labels, all body text

#### 2.3 Spacing & Layout Tokens
```css
--space-0: 0;
--space-1: 0.25rem;   /* 4px */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px */
--space-5: 1.25rem;   /* 20px */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-10: 2.5rem;   /* 40px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px */

--radius-xs: 0.25rem;   /* 4px */
--radius-sm: 0.375rem;  /* 6px */
--radius-md: 0.5rem;    /* 8px */
--radius-lg: 0.75rem;   /* 12px */
--radius-xl: 1rem;      /* 16px */
--radius-full: 9999px;

--container-max: 72rem;  /* 1152px */
--sidebar-width: 16rem;  /* 256px */
--sidebar-collapsed: 4.5rem; /* 72px */
--header-height: 3.5rem; /* 56px */
--mobile-nav-height: 3.5rem; /* 56px */
```

#### 2.4 Icon System
- Standardize: `h-4 w-4` (16px) for inline, `h-5 w-5` (20px) for standalone, `h-6 w-6` (24px) for feature icons
- Create `Icon` wrapper component for consistent `aria-hidden`, `stroke-width="2"`
- Audit all pages for icon consistency

#### 2.5 Motion & Interaction Tokens
```css
--duration-instant: 0ms;
--duration-fast: 100ms;
--duration-normal: 200ms;
--duration-slow: 300ms;
--duration-slower: 500ms;

--ease-out: cubic-bezier(0.25, 0.46, 0.45, 0.94);
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

--transition-fast: var(--duration-fast) var(--ease-out);
--transition-normal: var(--duration-normal) var(--ease-out);
--transition-spring: var(--duration-slower) var(--ease-spring);
```
- `prefers-reduced-motion`: disable all non-essential animation
- Staggered list entrance: `--stagger-delay: 50ms`

#### 2.6 New/Enhanced UI Primitives
| Component | Purpose |
|-----------|---------|
| `CommandPalette` | Ctrl+K search + commands (cmdk-style) |
| `KeyboardShortcuts` | Global registry + `?` help modal |
| `Draggable` / `DropZone` | Wrapper for @dnd-kit integration |
| `Widget` / `WidgetGrid` | Dashboard customization |
| `DataTable` | Sortable, filterable, virtualized table |
| `Sparkline` | Tiny trend charts for stats |
| `ProgressRing` | Circular progress for goals |
| `HeatmapCalendar` | GitHub-style contribution grid |
| `Tooltip` | Consistent hover/focus descriptions |
| `Popover` | Rich dropdown menus |
| `Avatar` / `AvatarGroup` | User/entity representation |
| `Breadcrumb` | Hierarchical navigation |
| `Pagination` | Consistent page controls |
| `TableSkeleton` | Per-module loading patterns |

---

### Phase 3: Application Shell Redesign (Week 2)
**Goal**: Modern, responsive layout with polished navigation

#### 3.1 Sidebar (`AppLayout.jsx`, `Sidebar.jsx`)
- **Collapsible**: Icon-only rail (72px) ↔ Full (256px) with smooth spring animation
- **Keyboard**: `Ctrl+B` toggle, `Tab`/`Arrow` navigation, `Enter` activate
- **Mobile**: Slide-over sheet (`fixed inset-y-0 left-0 z-50 w-72`) with backdrop, swipe-to-close
- **Sections**: Overview / Plan / Grow / Life — collapsible groups with chevron rotation
- **Badges**: Dynamic counts (overdue tasks, unread notes, habit streaks) on nav items
- **User avatar**: Bottom-left, click → profile menu (settings, theme, logout placeholder)

#### 3.2 Top Bar / Header
- **Left**: Page title (from route) + breadcrumb on drill-down pages
- **Center**: Global search (Ctrl+K) — expandable on focus
- **Right**: Theme toggle, notifications bell, user menu, command palette trigger
- **Mobile**: Hamburger → sidebar sheet, search expands full-width

#### 3.3 Layout Structure
```jsx
<AppLayout>
  <Sidebar />           {/* fixed left, z-40 */}
  <main className="flex-1 flex flex-col min-w-0 lg:ml-64">
    <TopBar />          {/* sticky top, z-30 */}
    <div className="flex-1 overflow-auto p-4 lg:p-6">
      <Outlet />        {/* page content */}
    </div>
  </main>
  <MobileNav />         {/* fixed bottom, lg:hidden, z-50 */}
  <CommandPalette />    {/* portal, z-60 */}
  <ToastContainer />    {/* portal, z-70 */}
  <KeyboardShortcutsHelp /> {/* portal, z-80 */}
</AppLayout>
```

#### 3.4 Mobile Bottom Nav (< 640px)
- 5 slots: Dashboard, Tasks, Calendar, Habits, More (sheet)
- Active indicator with spring animation
- Haptic feedback (via `navigator.vibrate`)

---

### Phase 4: Command Centre Dashboard (Week 3)
**Goal**: Personalized, information-dense, actionable home screen

#### 4.1 Widget System
Each widget = React component + metadata (size, default position, required data hooks)

| Widget | Size Options | Data Source | Actions |
|--------|--------------|-------------|---------|
| **Today's Focus** | 1×1, 2×1 | Tasks (due today + flagged) | Toggle complete, quick-add |
| **Habit Streaks** | 1×1, 2×1 | Habits summary | Mark today, open habit |
| **Project Pulse** | 2×1, 2×2 | Projects + tasks | Progress ring, open project |
| **Finance Snapshot** | 1×1, 2×1 | Finance summary | Quick expense, open finance |
| **Study Heatmap** | 2×1, 2×2 | Study sessions | Week/month toggle |
| **Goal Progress** | 1×1, 2×1 | Goals | Progress ring, quick note |
| **Upcoming Deadlines** | 2×1, 2×2 | Tasks + Projects | Snooze, complete |
| **Quick Capture** | 1×1, 2×1 | Notes + Tasks | Type → auto-route |
| **Weekly Review** | 2×2 | All modules | Link to review page |

#### 4.2 Dashboard Features
- **Drag-to-rearrange** (persist to `user_settings.dashboard_layout` JSON)
- **Density toggle**: Compact / Comfortable / Spacious (affects widget padding)
- **Time-range filter**: Today / This Week / This Month (affects all widgets)
- **Empty state**: Onboarding flow → "Add your first widget"
- **Keyboard**: `G` `D` focus dashboard, `?` shortcuts, `/` search

#### 4.3 Visual Design
- **Stat cards**: Icon + value + trend sparkline + action button
- **Section headers**: Title + count + "View all" link
- **Loading**: Per-widget skeleton matching final shape
- **Error**: Inline retry per widget (not full-page)

---

### Phase 5: Module Redesign (Weeks 4–7)
**Goal**: Consistent, powerful, delightful module experiences

#### 5.1 Tasks (`TasksPage.jsx`) — *Priority 1*
- **Views**: List (default), Kanban board (by status/project), Calendar, Timeline
- **Drag-drop**: Reorder in list, move between columns in Kanban, reschedule in calendar
- **Bulk actions**: Multi-select → archive, change project, set due date, add tag
- **Quick-add**: Inline row at top, `Enter` to create, `Tab` to fill fields
- **Filters**: Saved filter presets, "My day", "Overdue", "No project", "No date"
- **Detail panel**: Slide-over (right) on click — edit all fields, subtasks, comments, activity log
- **Keyboard**: `N` new task, `/` focus search, `←` `→` change view, `Space` toggle complete

#### 5.2 Study (`StudyPage.jsx`) — *Priority 2*
- **Subjects**: Card grid with progress ring, session count, total hours
- **Sessions**: Timeline view (chronological), filter by subject/date range
- **Topics**: Nested under subjects, checkbox completion, time estimates
- **Charts**: Weekly hours bar chart (existing) + cumulative line + subject breakdown donut
- **Pomodoro integration**: Floating timer, auto-log session on complete
- **Keyboard**: `S` new session, `Shift+S` new subject

#### 5.3 Habits (`HabitsPage.jsx`) — *Priority 3*
- **Heatmap calendar**: Year view (GitHub-style), click → day detail
- **Streak cards**: Current, longest, total days — prominent on top
- **Weekly grid**: Existing 7-day buttons → enhance with drag-reorder
- **Archive view**: Separate tab, bulk restore
- **Reminders**: Per-habit time, push notification (later)
- **Keyboard**: `H` new habit, `Space` toggle today, `←` `→` navigate days

#### 5.4 Projects (`ProjectsPage.jsx`)
- **Views**: Grid (cards), List, Board (Kanban by status)
- **Project detail**: Sidebar panel — tasks, notes, goals, finance linked, progress timeline
- **Archived projects**: Filter, restore
- **Templates**: "New from template" (habit + task bundles)

#### 5.5 Goals (`GoalsPage.jsx`)
- **Progress rings**: Large, animated, color-coded by pace (on track / behind / ahead)
- **Milestones**: Nested checkpoints with dates
- **Linked items**: Tasks, habits, projects contributing to goal
- **Weekly check-in**: Prompt, rating, notes — history timeline

#### 5.6 Finance (`FinancePage.jsx`)
- **Accounts**: Cards with balance, type icon, institution
- **Transactions**: Virtualized table, inline category edit, split transactions
- **Budgets**: Progress bars per category, rollover toggle
- **Reports**: Monthly trend (income/expense/net), category breakdown, cash flow forecast
- **Quick entry**: Floating action button → modal with smart defaults

#### 5.7 Calendar (`CalendarPage.jsx`)
- **Views**: Month, Week, Day, Agenda (list)
- **Sources**: Tasks (due dates), Habits (completions), Study (sessions), Goals (milestones), Finance (recurring)
- **Color coding**: Per source, toggle visibility
- **Drag-drop**: Reschedule tasks, move sessions
- **Time blocking**: Click empty slot → create task/session

#### 5.8 Notes (`NotesPage.jsx`)
- **Editor**: Block-based (Notion-style) or Markdown toggle
- **Organization**: Notebooks (folders), tags, backlinks
- **Search**: Full-text, filter by notebook/tag/date
- **Templates**: Meeting, Daily Journal, Project Plan, Study Notes
- **Linking**: `[[wiki-link]]` to tasks, projects, goals, habits

#### 5.9 Settings (`SettingsPage.jsx`) — *Enhance*
- **Theme**: Light / Dark / System with instant preview
- **Density**: Compact / Comfortable / Spacious (CSS var)
- **Keyboard shortcuts**: View all, customize (future)
- **Data**: Export JSON, import, clear all (with confirm)
- **About**: Version, license, diagnostics

---

### Phase 6: Cross-Cutting Interactions (Week 8)
**Goal**: Power-user efficiency, delightful details

#### 6.1 Command Palette (Ctrl+K)
- **Sections**: Navigation, Create, Actions, Search Results
- **Navigation**: "Go to Dashboard", "Open Tasks", "Settings"
- **Create**: "New Task", "New Habit", "New Note", "Log Expense", "Start Session"
- **Actions**: "Toggle Theme", "Export Data", "Keyboard Shortcuts"
- **Search**: Fuzzy match across all entities (debounced 150ms)
- **Keyboard**: `↑` `↓` navigate, `Enter` execute, `Esc` close, `Tab` switch section

#### 6.2 Global Search
- **Index**: Client-side MiniSearch / Fuse.js over synced data
- **Results**: Grouped by type, keyboard navigable, preview on hover
- **Shortcuts**: `g` `t` → tasks, `g` `h` → habits, `g` `n` → notes, etc.

#### 6.3 Keyboard Shortcut System
```javascript
// Global registry
shortcuts.register('g d', 'Go to Dashboard', () => navigate('/'));
shortcuts.register('g t', 'Go to Tasks', () => navigate('/tasks'));
shortcuts.register('g p', 'Go to Projects', () => navigate('/projects'));
shortcuts.register('g h', 'Go to Habits', () => navigate('/habits'));
shortcuts.register('g g', 'Go to Goals', () => navigate('/goals'));
shortcuts.register('g s', 'Go to Study', () => navigate('/study'));
shortcuts.register('g f', 'Go to Finance', () => navigate('/finance'));
shortcuts.register('g c', 'Go to Calendar', () => navigate('/calendar'));
shortcuts.register('g n', 'Go to Notes', () => navigate('/notes'));
shortcuts.register('g ,', 'Open Settings', () => navigate('/settings'));
shortcuts.register('/', 'Focus Search', () => searchFocus());
shortcuts.register('?', 'Show Shortcuts Help', () => openHelp());
shortcuts.register('n', 'New Task (contextual)', () => createNew('task'));
shortcuts.register('shift+n', 'New Note', () => createNew('note'));
shortcuts.register('ctrl+b', 'Toggle Sidebar', () => toggleSidebar());
shortcuts.register('ctrl+k', 'Command Palette', () => openCommandPalette());
```
- **Help modal**: `?` shows categorized, searchable cheatsheet
- **Contextual**: Page-specific shortcuts (e.g., `Space` toggles habit in Habits page)

#### 6.4 Drag & Drop (@dnd-kit)
- **Tasks**: List reorder, Kanban column move, Calendar reschedule
- **Projects**: Board column move, task reorder within column
- **Habits**: Reorder list, reorder weekly grid
- **Dashboard**: Widget grid rearrange
- **Notes**: Block reorder (if block editor)
- **Touch**: Long-press → drag, works on mobile

#### 6.5 Notifications & Toasts
- **Positions**: Top-right (default), bottom-right, top-center
- **Stacking**: Max 3 visible, queue overflow
- **Actions**: "Undo" on destructive actions (archive, delete)
- **Persist**: Important toasts (errors) don't auto-dismiss

#### 6.6 Micro-interactions
- **Staggered entrance**: List items `opacity: 0 → 1`, `translateY: 8 → 0` with 50ms stagger
- **Button press**: `scale(0.98)` on active
- **Card hover**: `translateY(-2px)`, shadow elevation
- **Progress bars**: Animated fill on mount/update
- **Stat numbers**: Count-up animation (reduce-motion: instant)
- **Theme switch**: Cross-fade 200ms

---

### Phase 7: Verification & Polish (Week 9)
**Goal**: Production-ready quality

#### 7.1 Testing Matrix
| Check | Method |
|-------|--------|
| **Visual regression** | Playwright + pixelmatch across 8 pages × 3 viewports × 2 themes |
| **Accessibility** | axe-core (WCAG 2.1 AA), keyboard-only navigation audit, screen reader (NVDA/VoiceOver) |
| **Performance** | Lighthouse CI: LCP < 2.5s, TBT < 200ms, CLS < 0.1 |
| **Reduced motion** | All animations disable via `prefers-reduced-motion` |
| **Touch targets** | Min 44×44px, adequate spacing |
| **Color contrast** | 4.5:1 text, 3:1 UI elements (both themes) |
| **Focus management** | Visible focus rings, logical tab order, trap in modals |
| **Error boundaries** | Each page wrapped, graceful degradation |

#### 7.2 Browser Support
- Chrome 120+, Firefox 115+, Safari 17+, Edge 120+
- CSS `@supports` fallbacks for `clamp()`, `container queries`, `:has()`

#### 7.3 Documentation
- `DESIGN_SYSTEM.md`: Token reference, component usage, do/don't
- `KEYBOARD_SHORTCUTS.md`: Printable cheatsheet
- `CONTRIBUTING.md`: Component guidelines, theming, motion principles

---

## Technical Constraints (Non-Negotiable)

| Constraint | Implementation |
|------------|----------------|
| **No backend changes** | All API contracts preserved; new endpoints additive only |
| **No database migration** | Prisma schema frozen; settings stored in `UserSettings` JSON column |
| **React 19 + Vite 8** | Use new APIs: `use`, `useOptimistic`, `actions` where beneficial |
| **Tailwind v4** | `@theme inline` in CSS, no `tailwind.config.js` |
| **Local-first** | No network calls except localhost API |
| **Single user** | No auth, no multi-tenancy |
| **Bundle size** | Target < 250KB gzipped (code-split by route) |
| **Dependencies** | Minimize new deps; prefer `@dnd-kit`, `fuse.js`, `cmdk` only |

---

## File Map: What Changes Where

### New Files
```
client/src/
├── context/
│   ├── ThemeContext.jsx           # Theme provider + hook
│   ├── ShortcutsContext.jsx       # Global keyboard registry
│   └── CommandPaletteContext.jsx  # Palette state + commands
├── components/
│   ├── ui/
│   │   ├── CommandPalette.jsx
│   │   ├── KeyboardShortcutsHelp.jsx
│   │   ├── Draggable.jsx
│   │   ├── DropZone.jsx
│   │   ├── Widget.jsx
│   │   ├── WidgetGrid.jsx
│   │   ├── DataTable.jsx
│   │   ├── Sparkline.jsx
│   │   ├── ProgressRing.jsx
│   │   ├── HeatmapCalendar.jsx
│   │   ├── Tooltip.jsx
│   │   ├── Popover.jsx
│   │   ├── Avatar.jsx
│   │   ├── AvatarGroup.jsx
│   │   ├── Breadcrumb.jsx
│   │   ├── Pagination.jsx
│   │   ├── TableSkeleton.jsx
│   │   └── Icon.jsx               # Wrapper for consistency
│   ├── layout/
│   │   ├── TopBar.jsx
│   │   ├── MobileNav.jsx
│   │   └── UserMenu.jsx
│   └── dashboard/
│       ├── TodayFocusWidget.jsx
│       ├── HabitStreaksWidget.jsx
│       ├── ProjectPulseWidget.jsx
│       ├── FinanceSnapshotWidget.jsx
│       ├── StudyHeatmapWidget.jsx
│       ├── GoalProgressWidget.jsx
│       ├── UpcomingDeadlinesWidget.jsx
│       ├── QuickCaptureWidget.jsx
│       └── WeeklyReviewWidget.jsx
├── hooks/
│   ├── useTheme.js
│   ├── useShortcuts.js
│   ├── useCommandPalette.js
│   ├── useDragDrop.js
│   ├── useWidgetLayout.js
│   └── useGlobalSearch.js
├── lib/
│   ├── shortcuts.js               # Registry + default bindings
│   ├── searchIndex.js             # Fuse.js/MiniSearch setup
│   ├── themeTokens.js             # Token exports for JS
│   └── motion.js                  # Reduced-motion helpers
└── styles/
    └── design-tokens.css          # Extended token system (imported in index.css)
```

### Modified Files (Major)
| File | Changes |
|------|---------|
| `client/src/styles/index.css` | Full dark mode, typography scale, spacing, motion tokens, data-viz colors |
| `client/src/main.jsx` | Add ThemeProvider, ShortcutsProvider, CommandPaletteProvider |
| `client/src/App.jsx` | Wrap routes in providers, error boundaries |
| `client/src/components/layout/AppLayout.jsx` | New shell structure, collapsible sidebar, mobile nav, portals |
| `client/src/components/layout/Sidebar.jsx` | Collapsible rail, badges, user menu, keyboard nav |
| `client/src/components/layout/navItems.js` | Add badge counts, keyboard hints |
| `client/src/pages/DashboardPage.jsx` | Complete rewrite: widget grid, customization, density, time-range |
| `client/src/pages/TasksPage.jsx` | Kanban view, drag-drop, detail panel, bulk actions, quick-add |
| `client/src/pages/StudyPage.jsx` | Pomodoro, enhanced charts, topic nesting |
| `client/src/pages/HabitsPage.jsx` | Heatmap, streak cards, reminders |
| `client/src/pages/ProjectsPage.jsx` | Board view, detail panel, templates |
| `client/src/pages/GoalsPage.jsx` | Progress rings, milestones, check-ins |
| `client/src/pages/FinancePage.jsx` | Virtualized table, budgets, reports, quick entry |
| `client/src/pages/CalendarPage.jsx` | Multi-view, sources, drag-reschedule, time-blocking |
| `client/src/pages/NotesPage.jsx` | Block editor, notebooks, templates, backlinks |
| `client/src/pages/SettingsPage.jsx` | Theme toggle, density, data export, shortcuts view |
| `client/src/components/ui/Button.jsx` | Add `press` animation, loading spinner consistency |
| `client/src/components/ui/Card.jsx` | Add hover elevation, interactive variant |
| `client/src/components/ui/Modal.jsx` | Focus trap, ESC close, portal, spring animation |
| `client/src/components/ui/Toast.jsx` | Position config, stacking, actions, persist |
| `client/src/components/ui/StatCard.jsx` | Add sparkline, trend indicator |
| `client/src/components/ui/PageHeader.jsx` | Breadcrumb support, action grouping |

### Modified Files (Minor - Token Updates)
All page components: replace hardcoded values with design tokens, ensure dark mode compatibility, add reduced-motion guards.

---

## Approval Checklist

Please confirm each phase before I begin:

- [ ] **Phase 2: Design System** — Color, typography, spacing, motion, icons, new primitives
- [ ] **Phase 3: App Shell** — Collapsible sidebar, top bar, mobile nav, layout structure
- [ ] **Phase 4: Dashboard** — Widget system, drag-rearrange, density, time-range, onboarding
- [ ] **Phase 5: Modules** — Tasks, Study, Habits, Projects, Goals, Finance, Calendar, Notes, Settings
- [ ] **Phase 6: Interactions** — Command palette, global search, shortcuts, drag-drop, toasts, micro-interactions
- [ ] **Phase 7: Verification** — A11y, performance, visual regression, reduced motion, docs

---

## Questions for Clarification

1. **Brand Color**: The current teal (`#0f766e`) — keep as primary, or define a new brand palette?
2. **Font Loading**: Self-host Inter + JetBrains Mono Variable (recommended) or use Google Fonts CDN?
3. **Dashboard Default Layout**: Which 4–5 widgets should be enabled by default for new users?
4. **Kanban Columns**: For Tasks, use fixed (Backlog/Todo/In Progress/Done) or project-customizable?
5. **Notes Editor**: Block-based (Notion-style) or Markdown textarea? (Block = more work, more power)
6. **Animation Library**: Use `framer-motion` (32KB) or pure CSS + `@dnd-kit` animations?
7. **Search Index**: Client-side Fuse.js (simple) or MiniSearch (smaller, faster)?
8. **Data Export Format**: JSON only, or also CSV for finance/transactions?

---

## Next Steps

Upon your approval, I'll:
1. **Phase 2**: Create design tokens, theme context, typography, new UI primitives
2. **Phase 3**: Rebuild AppLayout with collapsible sidebar, top bar, mobile nav
3. **Phase 4**: Build widget system and new DashboardPage
4. **Phase 5**: Redesign each module (can parallelize with subagents)
5. **Phase 6**: Implement command palette, shortcuts, drag-drop
6. **Phase 7**: Run verification suite, fix issues, document

**Ready when you are.** Which phases get the green light, and any answers to the clarification questions?