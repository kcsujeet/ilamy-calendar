# Testing Guide

Reference for writing and running tests in @ilamy/calendar.

## Running Tests

```bash
bun test                              # Run all tests
bun test --coverage                   # Tests with coverage report
bun test src/features/calendar/       # Run tests in a directory
bun test week.test.tsx                # Run a single file (partial match)
bun test --watch                      # Watch mode (re-run on changes)
```

## Test Framework

| Tool | Package |
|------|---------|
| Test runner | `bun:test` (built-in — not vitest or jest) |
| DOM | `@happy-dom/global-registrator` |
| Rendering | `@testing-library/react` |
| User events | `@testing-library/user-event` |
| Matchers | `@testing-library/jest-dom` (extended into `bun:test` expect) |

### Setup Files

| File | Role |
|------|------|
| `happydom.ts` | Registers happy-dom as the global DOM implementation |
| `testing-library.ts` | Extends `expect` with jest-dom matchers, runs `cleanup()` after each test |
| `matchers.d.ts` | TypeScript declarations so jest-dom matchers type-check in `bun:test` |

## File Convention

Tests are co-located next to the component they test:

```
src/features/calendar/components/views/
  week.tsx
  week.test.tsx            # Tests live here, not in __tests__/
```

**One test file per unit.** Add tests to the unit's existing `*.test.tsx`; never split it into a second file such as `component.someFunction.test.tsx`. A unit with no tests yet gets a new co-located test file.

## CalendarProvider Test Wrapper

Most tests wrap the component under test in `CalendarProvider`. Each test file defines its own render helper:

```typescript
import { render, screen } from '@testing-library/react'
import { CalendarProvider } from '@/app/calendar-provider'
import { now, parseDate, toOffsetIso } from '@ilamy/calendar' // packages/calendar/src/utils/temporal.ts

const renderWeekView = (props = {}) => {
  return render(
    <CalendarProvider
      dayMaxEvents={3}
      events={mockEvents}
      firstDayOfWeek={0}
      initialDate={toOffsetIso(now('UTC'))}
      locale="en"
      {...props}
    >
      <WeekView />
    </CalendarProvider>
  )
}
```

To inspect context values inside tests, use a `TestWrapper` that reads from `useSmartCalendarContext()`:

```typescript
const TestWrapper = ({ children, testId }: { children: React.ReactNode; testId: string }) => {
  const { currentDate } = useSmartCalendarContext()
  const parsed = parseDate(currentDate, 'UTC')
  return (
    <>
      <div data-testid={`${testId}-year`}>{parsed?.year}</div>
      {children}
    </>
  )
}
```

## Resource Calendar Test Wrapper

Resource calendar tests use the same `CalendarProvider` with the resource axis props
(`resources`, `orientation`, `weekViewGranularity`) and render the unified view:

```typescript
import { WeekView } from '@/features/calendar/components/views'
import { CalendarProvider } from '@/features/calendar/stores/calendar-context/calendar-provider'

const renderResourceView = (props = {}) => {
  return render(
    <CalendarProvider
      dayMaxEvents={5}
      events={mockEvents}
      firstDayOfWeek={0}
      orientation="vertical"
      resources={mockResources}
      {...props}
    >
      <WeekView />
    </CalendarProvider>
  )
}
```

## Test Event Factories

### generateMockEvents

`src/testing/generator.ts` — creates an array of simple day-spanning events:

```typescript
import { generateMockEvents } from '@/testing/generator'

const mockEvents = generateMockEvents({ count: 5 })
// Returns CalendarEvent[] with ids "0"-"4", each spanning one day of the current week
```

### Inline factory (common pattern)

Many test files define a local `createEvent` or `createRecurringEvent`:

```typescript
const createEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: `event-${Date.now()}`,
  title: 'Test Event',
  start: '2025-01-15T10:00:00.000Z',
  end: '2025-01-15T11:00:00.000Z',
  ...overrides,
})

const createRecurringEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 'recurring-1',
  uid: 'recurring-1@ilamy.calendar',
  title: 'Weekly Meeting',
  start: '2025-01-06T10:00:00.000Z',
  end: '2025-01-06T11:00:00.000Z',
  rrule: {
    freq: RRule.WEEKLY,
    interval: 1,
    dtstart: new Date('2025-01-06T10:00:00.000Z'),
  },
  ...overrides,
})
```

## Date Handling in Tests

Always use full ISO strings with explicit offsets. Never use `YYYY-MM-DD` format.

```typescript
// Correct
start: '2025-01-15T10:00:00.000Z'
expect(toUtcIso(parseDate(event.start, 'UTC')!)).toBe('2025-01-15T10:00:00.000Z')

// Wrong — will cause subtle timezone bugs
start: '2025-01-15'
```

### Timezone tests

Tests run at offset zero (happy-dom makes `Intl` resolve to `UTC`), where a
wall-clock misreading is a no-op. That is how #247 survived 1127 tests. Four
rules keep a timezone test honest — see `docs/timezones.md` for the reasoning:

1. Pass the zone explicitly via the `timezone` prop (e.g. `timezone="Asia/Tokyo"`)
   or run with `TZ=Asia/Tokyo`; without it nothing can manifest.
2. Assert an instant at least once (`toUtcIso(parsed)` / `parsed.epochMilliseconds`),
   not only formatted text — a shifted instant hides behind a matching format.
3. Keep expectations absolute, never "whatever the machine would say", so they
   hold on CI and on a laptop in any zone.
4. `packages/calendar/src/utils/temporal.ts` has zero module-global timezone state —
   pass explicit `timezone` arguments to Temporal helpers (`parseDate(iso, 'Asia/Tokyo')`,
   `now('Asia/Tokyo')`) instead of relying on global defaults.

## Recurring Event Testing

Patterns for the three event types:

```typescript
// Base event (has rrule, no recurrenceId)
const baseEvent = {
  id: 'weekly-1',
  uid: 'weekly-1@ilamy.calendar',
  rrule: { freq: RRule.WEEKLY, interval: 1, dtstart: new Date('2025-01-06T10:00:00.000Z') },
  // ...
}

// Generated instance (no rrule, no recurrenceId, id = "originalId_index")
// Created by generateRecurringEvents() — you don't build these manually

// Modified instance (no rrule, has recurrenceId)
const modifiedInstance = {
  id: 'weekly-1_modified_123',
  uid: 'weekly-1@ilamy.calendar',
  recurrenceId: '2025-01-13T10:00:00.000Z',  // ISO string of original occurrence
  title: 'Updated Meeting',
  // ...
}
```

EXDATE verification — check that deleted occurrences appear in `exdates[]`:

```typescript
const updatedEvents = deleteRecurringEvent({ targetEvent, currentEvents, scope: 'this' })
const baseEvent = updatedEvents.find(e => e.rrule)
expect(baseEvent.exdates).toContain('2025-01-13T10:00:00.000Z')
```

## Mocking

### Bun's mock() function

```typescript
import { beforeEach, mock } from 'bun:test'

const mockOnEventAdd = mock(() => {})

beforeEach(() => {
  mockOnEventAdd.mockClear()
})

// Assert
expect(mockOnEventAdd).toHaveBeenCalledWith(expectedEvent)
```

### Browser APIs

happy-dom provides `ResizeObserver` and `IntersectionObserver` out of the box — no manual mocks needed.

### DST limitation

`bun test` runs in UTC, which has no DST transitions. DST bugs can only be verified manually in the browser with a DST timezone (e.g., `TZ=America/Halifax`).

## Common Gotchas

| Gotcha | Fix |
|--------|-----|
| `act()` warnings on state updates | Wrap interactions in `await userEvent.click()` or use `waitFor()` |
| Test passes alone but fails in suite | Check `beforeEach` cleanup — each test should set up its own state |
| Portal-rendered content not found | Dialogs/popovers render outside the component tree — use `screen.getByRole()` which searches the whole document |
| Events not appearing in rendered view | Ensure `initialDate` matches the event dates and `events` are passed to the provider |
| Date/timezone helper imports | Always import Temporal helpers from `packages/calendar/src/utils/temporal.ts` (or `@ilamy/calendar`), never import external date libraries or `temporal-polyfill` directly |
| Suite fails only with an exported non-UTC `TZ` | Expected for tests that hard-code UTC-shaped display (a `09:00Z` event asserted at the 9am row is 14:30 for an IST viewer). CI and default local runs resolve to UTC. |
| A hook test hangs instead of failing | A fresh `[]`/object literal passed on every render loops the events sync. Hoist it so the reference is stable across re-renders. |

## Key Files

| File | Role |
|------|------|
| `happydom.ts` | Global DOM registration |
| `testing-library.ts` | Matcher extensions and cleanup |
| `matchers.d.ts` | TypeScript declarations for extended matchers |
| `src/testing/generator.ts` | `generateMockEvents` factory |
