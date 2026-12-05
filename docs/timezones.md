# Timezones

How `@ilamy/calendar` decides what clock a date is shown on. Read this before touching anything that parses or compares a date.

## Engine

Date and timezone operations run on TC39 Temporal (`packages/calendar/src/utils/temporal.ts`, backed by `temporal-polyfill/fns/*` named imports) with **zero module-global timezone state** and **no external date library dependencies**.

- Multiple calendars with different `timezone` props render side-by-side on one page (and during SSR) with no interference.
- `now(timezone)` reads `Date.now()` so fake clocks (`page.clock.install`, `vi.useFakeTimers`, `setSystemTime`) work deterministically.
- Per-event `event.timezone?: string` is supported for recurring expansion and `.ics` `VTIMEZONE`/`TZID` export.

## The rule

**With a `timezone` prop, the machine's zone decides nothing. Without one, everything falls back to the machine's zone.**

Instants never move. The only thing a zone changes is the clock a moment is rendered against.

## Input parsing (`parseDate`)

What anchors an input value depends on whether it carries an instant of its own:

| Input | Anchored by | Example (calendar in `Asia/Tokyo`) |
|---|---|---|
| ISO string with `Z` / `±HH:MM` / `±HHMM` | Its own offset; only the display zone changes | `'2026-08-17T22:00:00.000Z'` → `2026-08-18T07:00+09:00` |
| ISO string with no offset (`'2026-03-02'`, `'2026-03-02T09:00'`) | `event.timezone ?? calendar.timezone` (or machine zone) | `'2026-03-02'` → `2026-03-02T00:00+09:00` |
| Native `Date` | Already an instant; projected into the calendar's zone | — |

This matches FullCalendar's `timeZone` rule: a string without an offset is parsed as a wall-clock reading in the configured zone, while a string with an offset is shifted to display in it.

## DST & Clock-Change Invariants (Pinned by Tests)

1. **Zero-offset zones without a `timezone` prop (`Europe/London`, `Europe/Lisbon`, `Europe/Dublin`)**: A local wall-clock calendar day across the March/October DST change ends at local midnight (`00:00`), never shifting by an hour as if it were UTC.
2. **Repeated autumn times (RFC 5545 §3.3.5)**: An ambiguous local time such as `01:30` on `2025-11-02` in `America/New_York` resolves consistently to the first (pre-fallback EDT) occurrence regardless of the current system date.
3. **Spring-forward gaps**: Non-existent wall times advance predictably across the gap, and hourly row construction builds each row at its own wall-clock instant with its exact UTC offset.
4. **Epoch comparison vs wall-clock arithmetic**: Unitless ordering compares exact epoch instants; calendar-day addition/subtraction (`addDays`, `startOf('day')`, `wallClockDiff`) preserves wall-clock readings across 23-hour and 25-hour DST transition days.
5. **Storage & public output**: Public dates are always ISO 8601 strings with explicit offset (`toOffsetIso`), never bare `YYYY-MM-DD`.
