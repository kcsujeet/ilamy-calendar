# Performance Guide

This document explains the rendering performance considerations in `@ilamy/calendar` and the architectural decisions behind them.

## Overview

The calendar renders large component trees — a resource month view has 6 resource rows × 30 day cells = 180+ cells, each with event layers and drag-and-drop support. Without optimization, this can cause multi-second renders.

## Row-Level Event Computation Sharing

### Problem

In month view, both GridCells (42 total) and event overlay layers (6 total) independently called `getEventsForDateRange`, totaling **48 filter passes** over all processed events per render.

### Solution

`useProcessedWeekEvents` is called once at the `HorizontalGridRow` level. It returns:

- `positionedEvents` — passed to the events overlay layer
- `columnLayouts` — holding, for each column (a day, or an hour on an hour grid), the cell's events, the rows it must reserve and its hidden count, passed to each grid cell

This reduces **48 filter passes to 6** (one per row). The per-column lists and counts come out of the positioning pass itself, so no cell filters or counts anything.

### How It Works

```
HorizontalGridRow
  ├── useProcessedWeekEvents({ days, gridType, resourceId, ... })
  │     ├── events = getEventsForDateRange(weekStart, weekEnd)  ← 1 filter pass
  │     └── { positionedEvents, columnLayouts }
  │           = layoutHorizontal(events)                        ← 1 positioning pass
  │
  ├── GridCell day="Mon" precomputedLayout={columnLayouts.get(mon)}
  ├── GridCell day="Tue" precomputedLayout={columnLayouts.get(tue)}
  ├── ...                                                       ← no filtering
  │
  └── HorizontalGridEventsLayer positionedEvents={positionedEvents}
                                                                ← no hook call
```

### One Expansion Per Range, One Pass Per Resource Axis

The section above shares work between the cells of a row. A resource calendar has R rows, and each asked `getEventsForDateRange` for the same range, so the plugin chain (`transformEvents`; with recurrence, O(N + series x N)) ran R times per render and again for every row after any add, edit or drag commit. Three pieces now keep the pipeline linear:

- **`useEventStore` keeps the answer per range** (`hooks/calendar-data/use-event-store.ts`). The cache is rebuilt whenever the stored events or the plugin runtime change, keyed on each bound's instant and UTC offset, and holds at most `MAX_CACHED_RANGES` ranges. Callers get the same array back for the same range, so they must not mutate it (none does): `shareInDevBuild` freezes it, and each resource bucket, in a development build, so a mutation throws where it happens; a production build returns the lists as they are. Plugins' `transformEvents` must therefore be pure in `(events, range)`.
- **`bucketEventsByResource`** (`utils/event-buckets.ts`) groups a range's events by resource in one pass (the `filterEventsForResource` membership rule: `resourceIds` wins over `resourceId`, `0` is a real id). It is keyed on the events array, so the R rows reading one range share one O(N) pass and each takes its bucket. `useProcessedWeekEvents` and `useProcessedDayEvents` read it through `getResourceEvents`.
- **`getColumnBounds`** computes column `[start, end)` bounds once per visible range via `packages/calendar/src/utils/temporal.ts` (zero module-global timezone state). Resource rows share the same computed column bounds instead of repeating bound conversions per row.

The recurrence plugin groups overrides by series once per events array (`getOverridesBySeries` in `generate-recurring-events.ts`) instead of filtering the whole list for every series, so an expansion is O(N + series), not O(series x N).

Measured with Bun micro-benchmarks, one full render of every row (see the dev log of the change for the scripts): 500 rows x 5,200 events / 200 daily series fell from about 3,050 ms (before) to about 9 ms, and 100 rows x 168 hour columns x 10 events in `America/New_York` from about 5,600 ms to about 10 ms.

### Grouped Columns (Resource Week Horizontal)

Resource week horizontal view uses "grouped" columns where each column contains multiple days (one day's hourly slots). These need their own `useProcessedWeekEvents` call since events are scoped to each day group. The `GroupedColumn` component handles this — it exists as a separate memo'd component because React hooks can't be called inside map callbacks.

## Hour Rows Are Derived Once Per Day

`getDayHours` used to parse a wall-clock string and call `.tz()` for each of the 24 rows (about 45 us each, 1.8 to 3.1 ms a day, against 0.06 to 0.11 ms before). The vertical resource week asked for that once per resource per day, so 50 resources cost over a second a render.

The rule: **a day's hour rows are derived once per day, not parsed per row, and a view builds each visible day's rows once per render, not once per resource.**

- `getDayHours` parses only the day's first row and moves it on by whole hours, falling back to one parse per row only on a day near a clock change (`docs/time-grid.md`).
- `resourceWeekVerticalColumns` builds one hour list per visible day and every resource's column shares it; the resources' business hours are collected once per render and passed in, not re-collected per day.
- `ViewRenderer` memoizes the header element on `[view, currentDate, config]`, like the column specs, so a context change that touches neither does not rebuild the header's rows.

`bun scripts/bench-day-hours.tsx` (run it under `TZ=UTC` and `TZ=America/New_York America/New_York`) exits non-zero when building every column of a 50-resource vertical week exceeds 10 ms, or `getDayHours` exceeds 0.25 ms a day.

## Event Key Strategy

Event wrapper elements use `event.id + resourceId` as keys rather than including date/position information so recurring events persist cleanly across month navigation without unnecessary remounts.

```tsx
// Good — stable across navigation
const eventKey = `${event.id}-${resourceId ?? 'no-resource'}`

// Avoid — changes on every navigation, forces remount
const eventKey = `${event.id}-${position}-${weekStart}-${resourceId}`
```

## Cell Key Strategy

Cells, columns, and rows are keyed by **position** (column/row index, or `resource.id` for resource rows) rather than by date. Navigation updates props on existing mounted cells instead of unmounting and recreating thousands of cell DOM nodes across 15-minute or multi-resource grids (#300).

## Zero-Dependency Pointer Hit-Testing

All drag, resize, and drag-to-create interactions use `@ilamy/calendar/plugins/interaction`'s opt-in pointer engine (`packages/calendar/src/features/plugins/interaction/calendar-pointer-engine.ts`) instead of per-cell droppable registrations. Mount cost stays linear regardless of cell count (e.g., 30-room 15-minute resource weeks), and live `getBoundingClientRect()` reads resolve the exact slot or sticky header target under the pointer on every `pointermove` without ancestor scroll drift.

## Controller State Synchronization

The controller tracks previous `events`, `locale`, and `timezone` inputs cleanly so unchanged props do not trigger redundant event expansion or layout work, while `timezone` updates re-anchor Temporal values explicitly with zero global mutation:

```tsx
// Events and dates resolve explicitly in the active calendar timezone
const parsed = parseDate(value, timezone)
```

## Measuring

`apps/perf` is the runtime benchmark: it drives the same scenarios (a 2,000-event
month, a 500-event week, resource days and weeks up to 500 rows, a recurring
month, a year) on two builds and reports medians, p90s, noise and budget
verdicts (RAIL and INP, see `docs/roadmap.md`), plus scripts that profile one
interaction. Its README says how to run it and what each number means. It is not
part of the e2e gate: a full run takes hours, and absolute numbers only mean
something against a build measured on the same machine.

## Tips for Consumers

### Memoize Event Arrays

The calendar compares event arrays by reference. If you create a new array on every render, the engine re-processes all events:

```tsx
// Bad — new array every render
<IlamyCalendar events={events.map(e => ({ ...e }))} />

// Good — stable reference
const memoizedEvents = useMemo(() => normalizeEvents(events), [events])
<IlamyCalendar events={memoizedEvents} />
```

### Event Handlers Can Be Inline

Handlers the calendar calls in response to an action (`onEventAdd`, `onEventUpdate`, `onEventDelete`, `onEventsChange`, `onEventClick`, `onCellClick`, `onDateChange`, `onViewChange`, `onMoreEventsClick`) go through `useLatestHandler` (`use-calendar-engine.ts`, `calendar-provider.tsx`): their identity never changes and they always call your newest function, so an inline handler does not rebuild the context.

### Memoize Render-Time Callbacks

Callbacks the calendar calls while rendering (`renderEvent`, `getCellClassName`, `isCellDisabled`) are not wrapped, so a new output shows up as soon as it changes. Their identity is a dependency: a new function every render recomputes the context and re-renders the cells that read it.

```tsx
// Bad — new function every render
<IlamyCalendar getCellClassName={(info) => classFor(info)} />

// Good — stable reference
const getCellClassName = useCallback((info) => classFor(info), [])
<IlamyCalendar getCellClassName={getCellClassName} />
```

### Business Hours as a Constant

If your business hours don't change, define them outside the component or memoize:

```tsx
// Good — defined outside component, stable reference
const BUSINESS_HOURS = [
  { daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'], startTime: 9, endTime: 17 }
]

function MyCalendar() {
  return <IlamyCalendar businessHours={BUSINESS_HOURS} />
}
```
