# Time Grid Architecture

Internal documentation for the vertical time grid used in day and week views (both standard and resource calendar).

## Data Flow

```
getDayHours({ referenceDate })     Generate 24 hourly slots for a date
        |
getViewHours({ referenceDate })    Filter by business hours if enabled
        |
   View component                  Build columns, pass to VerticalGrid
        |
   VerticalGrid                    Render grid rows + event overlay
        |
   VerticalGridCol                 Render cells per column
```

## Hour Generation

### getDayHours

`src/utils/date-utils.ts`

Generates 24 dayjs objects for a given date, one per hour (0-23).

```typescript
getDayHours({ referenceDate, length? })
// Returns: [referenceDate@00:00, referenceDate@01:00, ..., referenceDate@23:00]
```

Builds row N from the wall-clock string `YYYY-MM-DDTHH:00:00.000` (then `.tz()`), so that row N always represents "the hour labeled N" and carries the UTC offset of ITS hour in the calendar's zone. The day is parsed once, not once per row: a day with no clock change anywhere near it (neither the calendar's zone nor the machine's, within 36 hours either side) parses and `.tz()`s only its first row and derives the other 23 with `add(i, 'hour')`; a day with one parses each row from its own wall-clock string. The cheap path is 20x faster (`.tz()` is about 45 us a row) and `date-utils.test.ts` pins it equal to the per-row parse for every day of 2025 in five calendar zones, under several machine zones; `bun scripts/bench-day-hours.tsx` (in `packages/calendar`) measures it. This keeps grid rows aligned across all columns in a week view. The `.hour(i)` setter it replaced kept the start of the day's offset, which on a day the clocks change put a row after the change an hour off whenever the machine's own clocks change that day (the machine's zone leaking through dayjs, `docs/timezones.md`), and only showed once a visible-hours window did not start at midnight. The labels on a spring-forward day are unchanged: the missing 2 AM row still reads 3 AM.

### getViewHours

`src/features/calendar/utils/view-hours.ts`

Wraps `getDayHours` with optional business hours filtering. When `hideNonBusinessHours` is enabled, it filters hours to the business range (e.g., 9-17). Sub-hour boundaries (`'09:15'`) floor/ceil the range so the hour rows hosting a boundary stay visible.

```typescript
getViewHours({ referenceDate, businessHours?, hideNonBusinessHours?, allDates?, resourceBusinessHours? })
```

- `slotMinTime` / `slotMaxTime`: the visible clock range (`'HH:mm'`, end exclusive, within one day). Applied first, by slicing the 24 labeled rows by index (not by `.hour()`), so a day the clocks change keeps one row per labeled hour, the same count as any other day. A bound inside an hour rounds outward to that whole row. `parseSlotRange` validates: any unusable bound, or an end not after the start, means the whole day, and `IlamyCalendar` logs one `console.warn`. With `hideNonBusinessHours` the business-hours range then narrows it further, so the grid shows the intersection. Events and the now-line are placed against the first and last row actually drawn, so an event crossing an edge is clipped (and flagged truncated) and an event outside draws nothing. `useScrollToTime` already clamps a `scrollTime` before the first row to it. Month, year, agenda and daily granularity never call `getViewHours`. Cut for simplicity: FullCalendar also accepts a max past 24:00 and a negative min (v7.1.1 `options.ts:499-500`), which would draw one event in two columns.
- `allDates`: For week views, the union of all business hours across days determines the visible range.
- `resourceBusinessHours`: Additional business hours from resources are merged when calculating the range.

## View Patterns

### Day Views (single column)

Day views call `getViewHours` once with `currentDate` and use the result for both the time column and the day column.

```typescript
const hours = getViewHours({ referenceDate: currentDate, ... })
const timeCol = { days: hours, ... }
const dayCol  = { days: hours, ... }
```

Applies to: `views/day.tsx` (both the regular body and the resource arrangements it composes)

### Week Views (multiple columns)

Each column calls `getViewHours` with its own day as `referenceDate`. This ensures each column gets hours on the correct date.

```typescript
const columns = weekDays.map((day) => ({
  days: getViewHours({ referenceDate: day, ... }),
  ...
}))
```

The shared time column (left gutter) uses a single `getViewHours` call with `currentDate` for display labels only.

Applies to: `views/week.tsx` (both the regular body and the resource arrangements it composes)

## Hidden Days

`hiddenDays` and `weekends={false}` leave days out of every date-based view
(month, week, day, and the resource arrangements; not the year view or the
agenda plugin). The views do it by building their columns and rows from
`withoutHiddenDays` (`src/utils/date-utils.ts`), so a hidden day is absent from
the list and its neighbours sit side by side.

Two things depend on that list being a gap-free sequence of columns, and both
read the columns rather than counting days from the first one:

- **Bar layout.** On a day grid (`gridType: 'day'`, so a month row, the all-day
  row and the vertical resource month or daily week), `layoutHorizontal` and
  `layoutVertical` take an event's columns from `createDayColumnSpanner`
  (`utils/layout/day-columns.ts`), which measures each column's day once per layout and
  places an event by binary search. It clamps an event to the nearest column that
  is drawn and reports `isTruncatedStart` / `isTruncatedEnd` for a cut made at a
  hidden day (the segment's `isStart` / `isEnd`, as in FullCalendar's
  `DaySeriesModel.sliceRange`, v7.1.1). An event wholly on hidden days has no
  column and draws nothing. Hour grids are untouched: a hidden day is a missing
  day group there, never a gap inside one. A day grid also clusters overlapping
  events by the rows they cover, not by clock time (`clusterOverlappingDayRows`
  in `layout/vertical.ts`): a 09:00 and a 14:00 event on one day share a row, so
  they are laid out together, layered, not drawn on top of each other.
- **The grab point.** A bar over a hidden day is drawn as one column per visible
  day, so a drag reads the pointer's fraction of the bar's width as a fraction of
  those columns (`DragSegment.hiddenDays`, `utils/grab-offset.ts`).

The day view shows one day, so it moves off a hidden one in the direction of
travel instead (`skipHiddenDays`, applied by the navigation slice). Hiding all
seven days is ignored with a development warning.

## DST Handling

For which zone a date is anchored in before it ever reaches the grid, see
`docs/timezones.md`. This section is only about what a DST transition does to
hour generation once the zone is settled.

### The Problem

On DST spring-forward days (e.g., March 8, 2026 in America/Halifax), 2 AM doesn't exist. `dayjs('2026-03-08').hour(2)` returns a dayjs object with `.hour() === 3`.

This causes two issues:
1. **Duplicate hour values**: Both `.hour(2)` and `.hour(3)` return hour 3, producing duplicate React keys.
2. **Shared template corruption**: If all week columns share one hour array generated from a DST day, every column gets the corrupted hours.

### The Fix

Two changes prevent the bug:

**1. Array-index keys in VerticalGridCol** (`vertical-grid-col.tsx`)

React keys use the array index (`dayIndex`) instead of the hour string:

```typescript
// Before (broken on DST): key={`${id}-${hourStr}`}       -- duplicate "03"
// After (correct):         key={`${id}-${dayIndex}-${hourStr}`}
```

This prevents React from confusing two cells that happen to have the same hour value.

**2. Per-day hour generation in week views**

Each column generates its own hours via `getViewHours({ referenceDate: day })`. A DST day only affects its own column — the other 6 days are unaffected.

### Why .hour(i) over .add(i, 'hour')

`.hour(i)` sets the hour label. `.add(i, 'hour')` offsets from midnight.

On a spring-forward day:

| Index | `.hour(i)` | `.add(i, 'hour')` |
|-------|------------|--------------------|
| 0     | 0 AM       | 0 AM               |
| 1     | 1 AM       | 1 AM               |
| 2     | 3 AM *     | 3 AM               |
| 3     | 3 AM *     | 4 AM               |
| 4     | 4 AM       | 5 AM               |
| ...   | ...        | ... (shifted +1)   |
| 23    | 11 PM      | 12 AM next day     |

`.hour(i)` produces a duplicate at hour 3 but keeps rows aligned across week columns — row 9 is always "9 AM" in every column. `.add(i, 'hour')` avoids the duplicate but shifts the DST column by one row, misaligning it with the other 6 days.

Since the `dayIndex` key fix handles the duplicate, `.hour(i)` is correct for grid alignment.

### Placing events and the now-line: clock time, not elapsed time

Rows (and the hour columns of a resource timeline) are labelled by clock hour,
so a bar and the current-time line are placed by clock time too:
`wallClockDiff` (`@ilamy/utils/helpers`) measures from the column's midnight
the way a clock face reads it. `layoutVertical`, `layoutHorizontal` and
`CurrentTimeIndicator` all use it. FullCalendar places them the same way: its
`DateMarker` holds the zone's wall-clock fields as a UTC date
(`timestampToMarker`, core `datelib/env.ts`) and `computeDateTop` measures from
the marker's start of day (timegrid `TimeColsSlatsCoords.ts`, v6.1.21).

dayjs diffs days and weeks by clock time already, but hours and minutes by the
time that passes (`zoneDelta` in dayjs `src/index.js`). With a plain
`diff(…, 'hour')`, 09:00 on a 23-hour day sat on the 8 AM row and on a 25-hour
day on the 10 AM row (#311). Nothing assumes a change is an hour long: the
offsets come from the IANA data the runtime's `Intl` API ships, so a zone that
moves by 30 minutes (Lord Howe Island) or changes its rules is placed the same
way. Tests pin both.

### Horizontal row packing

Day and hour axes share one half-open range packer. `computeBarEdges` supplies
whole-column ranges for day grids and fractional-column ranges for hour grids.
The same overlap check finds the first free row for either, and the selected
edges are used both to reserve that row and to emit the bar's placement.
When a full span cannot fit, the slot search still tries later start columns
to preserve its visible suffix. Every event goes through one placement loop in
one order: by start, then longer first. On a day axis, day-spanning events go
before every single-day one.

Hour-axis bars reserve their displayed half-open intervals when sharing rows:
a 07:00–09:17 event and a 09:17–11:00 event can occupy the same row. Hourly events
are placed by start time, with longer events first at an equal start, so a
short event can reuse a row underneath a longer one. This follows the
[exclusive end convention](https://fullcalendar.io/docs/event-parsing).

`layoutHorizontal` returns `positionedEvents` and a `columnLayouts` entry for
each input column. Each entry contains the full cell event list, `rowCount`
and `hiddenCount`. All three come from the span the bar is placed with: a cell
lists the events whose span covers its column, and an event counts as hidden in
each of those columns where it has no bar. A placed bar reserves space through
its highest occupied row. This same calculation serves day and hour axes. On
the day the clocks spring forward two hour columns share an instant; the span
names the one that draws the bar, so only that cell lists and counts the event.
Successive events whose displayed ranges do not overlap reuse a row without
producing a false “more” count. A bar truncated to later columns counts as
hidden only in the earlier columns it cannot draw. Day-axis bars still reserve
whole days.

`useProcessedWeekEvents` keys these entries by column for the cells (by the
column's `Dayjs` instance, since two columns can share an instant), without scanning the
placements again. Cells display the supplied counts and use the full event
list for the overflow dialog; they do not fetch or calculate counts themselves.

Short hourly bars reserve at least 0.4 of a column (24 minutes on an hour axis),
before the renderer's normal spacing insets. The layout applies this minimum
once, using the same edges to choose a row and draw the bar; there is no CSS
`minWidth`. A short bar can therefore require another row even when its actual
times do not overlap its neighbor. Its start stays accurate, and the minimum
is clipped at the visible grid's right edge rather than shifting the bar left.
Day axes still use whole columns, and zero-duration events keep their existing
whole-column fallback.

A minimum-length extension into another column reserves height there but does
not add the event to that column's scheduled event list or reduce its hidden
count. Event timestamps, overflow dialog membership and edit callbacks retain
the original times. Drag mirrors consume the same adjusted layout and styling.

### The now-line and week numbers

The now-line is drawn only in hour grids and only while the `nowIndicator` prop
is `true` (default). `weekNumbers` and `weekNumberCalculation` choose the
number shown in the week headers and in month rows (`getWeekNumber`,
`utils/week-number.ts`). `'local'` is the locale's own count (its first weekday starts a week, week 1
holds its `yearStart` day of January, what dayjs `week()` gives), which does not
follow `firstDayOfWeek`. Both counts are plain arithmetic on the calendar day,
not dayjs `week()`/`diff()`, which read a zone whose offset is 0 in winter
(London, Lisbon, Dublin) through the machine's zone and came out a week early
after the spring change; `'ISO'` is ISO 8601 (a custom function was cut before release). A month row shows
the number of its first day, and a week header the number of the week's first
drawn day, so a week and its month row agree whichever day is current
(FullCalendar `TimeGridWeekNumber.tsx:44-50`).

`scrollTime` and imperative `scrollToTime` scroll to the exact minute: the hour
row plus the fraction of its height or width already elapsed
(`scroll-to-time-dom.utils.ts`). `scrollToNow` scrolls to the start of the
current hour in time grids so both the hour label and the current-time indicator
stay clearly visible beside or below sticky headers. A time clamped to an edge
row lands on that row's edge, and a whole-day cell is brought to the edge without
a fraction.

Limits worth knowing: the horizontal resource timelines have no all-day row, so
`allDaySlot` does not apply to them, and the horizontal resource month (and
every other grid that is not a regular month) shows no week numbers even with
`weekNumbers={true}`; only regular month rows do.

### Testing

`dayjs.tz.setDefault('America/New_York')` in a unit test exercises a DST zone
whatever the machine's zone (see `wallClockDiff`, `layoutVertical` and
`layoutHorizontal` tests). In the browser, the e2e harness takes the zone from
`?tz=` and the clock from `gotoScenario({ now })`: the `dst-days` scenario pins
a booking and the now-line on both 2025 change days.

## Resizing

A bar offers a handle on an edge only when that edge is the event's own: the end handle on the segment that
really ends (`isEnd`), the start handle (with `eventResizableFromStart`) on the segment that really starts
(`isStart`), as in FullCalendar (`StandardEvent.tsx:95-96`, v7.1.1). A single-day timed event in a grid of days
(month, resource month) reads as a dot there and has no handle (`daygrid/event-rendering.ts:13-26`); in a grid
of hours it does.

The pointer's cell decides the new edge (`calculateResizeTimes`):

- In a time grid the end edge snaps to the END of the hovered slot (exclusive, RFC 5545 DTEND) and the start
  edge to the START of it, in `slotDuration` steps (an hour cell in a horizontal timeline is an hour).
- In a grid of days both snap to whole days. An all-day event ends at the midnight after the hovered day; a
  timed block keeps its time of day on the hovered day.
- The new time is rebuilt from a zoneless string on the hovered day, never with `.hour()` setters, so a slot on
  a clock-change day is the wall-clock slot and not an hour out.
- A result with end at or before start is no change (FullCalendar's null mutation, `EventResizing.ts:249-300`):
  the preview shows the original and nothing is committed or refused.
- A resize stays in the component it started in (`interaction.ts:44-48`): hovering the all-day row from the
  time grid, or the reverse, is ignored.
- A resize never changes the resource; hovering another lane maps to the same time on the event's own. Whether
  that time is closed (business hours of the event's own resource, the month's padding days, `isCellDisabled`)
  is judged on the event's own lane too, not on the lane under the pointer.
- Resize needs a mouse or a pen. On touch-only devices (`@media (hover: none)`) the handles are hidden and
  events can be moved but not resized until event selection lands (roadmap 4.1.3): FullCalendar only resizes an
  already-selected event on touch (`EventResizing.ts:86-88`, v7.1.1), and a 6px strip took taps and long-presses
  from the bar around it.
- Known limitation: a bar replays its 500ms entrance animation after every commit, and a resize started inside
  that window (several resizes of one event in quick succession) can be dropped without a trace. Resizes started
  once the bar has settled always commit.

## Slot and snap sizes

`slotDuration` is `15 | 30 | 60`, as it was before 3.3. An hour row is cut into `60 / slotDuration` cells
(`vertical-grid-col.tsx`). 3.3 briefly widened it to any divisor of 60 (1 to 60 minutes) and narrowed it back
before release: 1 to 12 minute slots are granularity no user needs, and they multiply cells, droppables and
layout work. Slots longer than an hour are cut (ilamy draws hour rows).

`snapDuration` is `15 | 30`: the size a drag, a resize and a drag-to-create selection snap to. It takes effect
only where it is finer than the cell and divides it; otherwise the cell's size is used, as FullCalendar falls
back to `slotDuration` for a `snapDuration` that does not divide it (`TimeGridCols.tsx:162-172`, v7.1.1).
`resolveSnapDuration` decides it, per cell. The default is the size of the cell under the pointer:
`slotDuration` in the vertical grid, and an hour in the horizontal resource timeline, whose columns are hours
whatever `slotDuration` says (#255). So a calendar with no `snapDuration` behaves exactly as before. Other
sizes (5, 10, 20 minutes) are cut for the same reason as the slot sizes; 15 and 30 cover #101 (quarter-hour
snapping in the horizontal resource timeline).

Because it is resolved per cell, `slotDuration={30} snapDuration={30}` is no snap in the vertical grid (the
cell is already 30) but snaps to 30 in the hourly horizontal timeline. The grab offset of an event grabbed
partway along its bar is floored to the same per-cell step (the segment's axis picks the cell length), so the
grabbed point stays under the pointer.

A finer snap needs the pointer's position INSIDE the cell, which the cell alone does not carry:

- A cell with a finer snap publishes `snapMinutes` and `axis` (the axis its time runs along) in its drop data
  and as `data-snap-minutes` / `data-time-axis`. A cell that snaps to itself publishes neither.
- Drag and resize: `getSnappedOverData` (`dnd-utils.ts`) takes the pointer's LIVE viewport position and the
  cell's live rect from dnd-kit, and narrows the cell to the snap-sized piece under it (`snapDropCell`,
  `utils/snap-drop-cell.ts`). The pointer is tracked by `useCalendarDrag` from `pointermove`/`touchmove`
  (seeded from the press), not read from the drag event's `delta`: dnd-kit hands handlers
  `scrollAdjustedTranslate`, which already includes the scroll since the drag began
  (`@dnd-kit/core` `core.esm.js`, `onDragMove`/`onDragEnd`), while `over.rect` is re-measured after that
  scroll, so using `delta` counted the scroll twice and clamped a drop to the first or last slice after any
  auto-scroll or wheel scroll. A live pointer and a live rect agree however far the grid scrolls. Drop and resize times are computed from that piece, so a resize
  still ends at the END of the hovered piece and a start edge at its start. The grab offset is floored to the
  snap, so an event grabbed mid-bar keeps its offset in snap steps. A keyboard drag has no pointer and keeps the
  start of the cell.
- Drag-to-create: `snapCellToPoint` (`drag-to-create/utils/snap-cell.ts`) does the same to the cell read from
  the DOM, at the press and on every move; the selection runs from the start of the first piece to the end of
  the last, and the mirror is the union of the pieces, measured from the live element each time.
- On a clock-change day a snapped drop is the cell's own wall-clock hour plus the snap offset: the drop still
  sets `.hour()`/`.minute()` on the cell's date (the grid builds that date with the offset in force at the
  hour), and a resize still rebuilds its edge from a zoneless string (`docs/timezones.md`).

## VerticalGrid Component

`src/features/calendar/components/vertical-grid/vertical-grid.tsx`

Renders the grid structure: header, optional all-day row, and scrollable body with time rows.

### Props

- `columns`: Array of column definitions, each with `id`, `days` (hour slots), `day` (calendar date), `gridType`, and optional `renderCell`.
- `gridType`: `'hour'` for time-based grids.
- `slotDurationMinutes`: Minutes per row, `15`, `30` or `60` (see "Slot and snap sizes"). `60` is one cell per hour with no sub-hour lines; `15` draws four cells per hour with dashed separators. Sourced from the public `slotDuration` prop on `IlamyCalendar` / `IlamyResourceCalendar`.
- `allDayRow`: Optional all-day event row rendered above the grid. The view renderer leaves it out when the `allDaySlot` prop is `false`. The vertical layout already draws no all-day event in an hour grid (it belongs to the row), so nothing else changes.
- `variant`: `'regular'` for standard calendar, omit for resource calendar.

### Column Definition

```typescript
{
  id: string              // Unique column ID (e.g., 'day-col-2025-06-15')
  day?: dayjs.Dayjs       // Calendar date (undefined for time column)
  days: dayjs.Dayjs[]     // Hour slots for this column
  gridType: 'hour'
  className?: string
  noEvents?: boolean      // True for the time-label column
  renderCell?: (date) =>  // Custom cell renderer (used by time column)
  resourceId?: string     // For resource calendar columns
  resource?: Resource     // For resource calendar columns
}
```

## Key Files

| File | Role |
|------|------|
| `src/utils/date-utils.ts` | `getDayHours` — generates hourly slots |
| `src/features/calendar/utils/view-hours.ts` | `getViewHours` — filters by business hours |
| `src/features/calendar/utils/business-hours.ts` | `calculateBusinessHoursRange` — computes min/max hours |
| `src/features/calendar/components/vertical-grid/vertical-grid.tsx` | Grid layout and structure |
| `src/features/calendar/components/vertical-grid/vertical-grid-col.tsx` | Column rendering with DST-safe keys |
| `src/features/calendar/components/vertical-grid/vertical-grid-events-layer.tsx` | Event overlay positioning |
| `src/features/calendar/components/grid-cell/grid-cell.tsx` | Individual droppable grid cell (its parts live beside it in `grid-cell/`) |
