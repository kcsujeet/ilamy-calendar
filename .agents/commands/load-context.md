Load the full codebase context for @ilamy/calendar. Read `AGENTS.md`, review the project structure, and check the latest logs.

## Step 1: Read Project Instructions

Read `AGENTS.md` (or `CLAUDE.md`, which symlinks to it) at the project root. This is the source of truth for all development rules, architecture decisions, and conventions.

## Step 2: Codebase Map

### Root Config & Workspaces

- `package.json` - Workspace root (`packages/*`, `apps/*`) and CI scripts (`bun run ci`)
- `biome.json` - Linter/formatter (Biome v2) enforcing strict layer and import boundaries
- `fallow.toml` - Static analysis config (`bunx fallow@3.20.0 audit --changed-since main --gate new-only --no-cache`)
- `packages/calendar/` - Published `@ilamy/calendar` library
- `packages/playground/` - Private 3-axis (Framework × CSS × Components) playground shared by `apps/demo` & `apps/website`
- `apps/demo/`, `apps/website/`, `apps/e2e/`, `apps/perf/` - Demo, docs site, Playwright E2E harness, perf benchmarks
- `examples/{vite,nextjs,astro,vue,svelte,solid,angular}/` - Standalone consumer examples verified via `bun run verify:examples`

### Documentation (`docs/`)

- `rfc-5545.md` - Complete iCalendar RFC 5545 specification
- `rrule.js.md` - Full rrule.js API reference
- `export-ical.md` - iCalendar export guide
- `resource-calendar.md` - Resource calendar feature docs
- `translation-usage.md` - i18n/translation system guide
- `logs/` - Daily development logs (see Step 3)

### Library Source (`packages/calendar/src/`)

- `index.ts` - Pure headless core entry (`types/`, `utils/`, `lib/{controller,interactions,layout,plugins,view-models}/`, `config/`; zero UI/DOM/framework code)
- `config/`, `types/` - Canonical `CalendarEvent`, `Resource`, `BusinessHours`, `CalendarSlotName`, `CalendarSlotProps`, plugin contracts
- `utils/temporal.ts` - TC39 Temporal engine (`temporal-polyfill/fns/*` named imports, zero module-global timezone state)
- `utils/helpers.ts`, `utils/i18n/` - Shared pure helpers & translations
- `lib/controller/` - Headless state machine, CRUD, recurring actions, plugin runtime
- `lib/interactions/` - Zero-dependency pointer DnD, resize, and selection engine
- `lib/layout/` - Vertical & horizontal grid/event layout algorithms
- `lib/view-models/` - Month, time-grid, resource, and agenda view-model builders
- `lib/renderer/` - Internal Preact 11 renderer (`app/`, `components/`, `features/{header,dialogs,views}/`, `utils/`); wrapped by all 5 framework adapters, never exported publicly
- `features/adapters/{react,vue,svelte,solid,angular}/` - Framework wrappers (`./react`, `./vue`, `./svelte`, `./solid`, `./angular`)
- `features/plugins/{recurrence,agenda,year,ical,drag-to-create}/` - Framework-agnostic plugins (`./plugins/*`)
- `../styles/{base,theme}.css` - Layered CSS contract (`@layer ilamy.base, ilamy.theme`)

## Step 3: Check the Logs

Read the latest daily logs in `docs/logs/` (`YYYY-MM-DD.md`, max 10 files) and update or create today's log after making codebase changes.

## Step 4: Confirm Ready

Confirm to the user that you've read `AGENTS.md`, summarize recent logs briefly, and follow all repo rules (`bun`/`bunx` only, TDD with unit + E2E specs, ISO 8601 strings with offset + `utils/temporal.ts`, never commit without explicit approval).
