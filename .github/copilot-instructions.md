# Copilot Instructions — @ilamy/calendar

Read [AGENTS.md](../AGENTS.md) at the repo root — it is the single canonical instructions file for every assistant working in this repository (`CLAUDE.md` and `GEMINI.md` symlink to it).

## Quick Summary

- **Package manager / runtime**: Always use `bun` and `bunx` (never `npm`, `node`, or `pnpm`).
- **Architecture**: Single `@ilamy/calendar` package using a headless TC39 Temporal engine (`packages/calendar/src/utils/temporal.ts`), a zero-dependency pointer engine (`packages/calendar/src/lib/interactions/`), an internal Preact 11 renderer (`packages/calendar/src/lib/renderer/`, never leaked into public `.d.ts`), layered CSS (`packages/calendar/styles/`), symmetric wrappers for React 19, Vue 3.5+, Svelte 5, Solid 2.0, and Angular 22 (`packages/calendar/src/features/adapters/*`), and framework-agnostic plugins (`packages/calendar/src/features/plugins/*`).
- **Dates**: ISO 8601 strings with explicit offset or native `Date` at the public boundary; internal date arithmetic runs exclusively on TC39 Temporal (`packages/calendar/src/utils/temporal.ts`).
- **Standards & Testing**: Follow RFC 5545, then FullCalendar, then Google Calendar. TDD is mandatory (unit + Playwright E2E). Never commit, push, or post GitHub content without explicit user approval, and update `docs/logs/YYYY-MM-DD.md` after codebase changes.
