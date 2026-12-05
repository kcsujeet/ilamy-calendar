# Hooks and Context Architecture

Internal reference for the hook and context system in @ilamy/calendar.

## One-Context Architecture

```
IlamyCalendar  (resources? → the resource axis)
      |
CalendarProvider
      |
CalendarContext
      |
useSmartCalendarContext()
      |
useIlamyCalendarContext()
(public API — limited surface)
```

The single provider consumes `useCalendarContextValue()` (defined in `calendar-context/provider.tsx`) — the assembly point that calls `useCalendarEngine()` (which carries the resource axis: `resources`, `orientation`, `weekViewGranularity`, and the resource utilities) and merges in the presentation props. `IlamyResourceCalendar` is a deprecated alias of `IlamyCalendar`.

## Public API

### useIlamyCalendarContext()

`src/features/calendar/hooks/use-smart-calendar-context.ts`

The only hook exported for library consumers. Returns a curated subset of context values.

**State:**

| Field | Type | Description |
|-------|------|-------------|
| `currentDate` | `IsoDateString` | Currently displayed date |
| `view` | `CalendarView` | Active view (month/week/day/year) |
| `events` | `CalendarEvent[]` | Processed events for current view range. Read-only and shared: the list is the cached answer for that range (also read by every resource row), so copy it before sorting or pushing. A development build freezes it, so a mutation throws; a production build does not freeze it |
| `isEventFormOpen` | `boolean` | Whether the event form is open |
| `selectedEvent` | `CalendarEvent \| null` | Currently selected/editing event |
| `selectedDate` | `IsoDateString \| null` | Currently selected date |
| `firstDayOfWeek` | `number` | First day of week (0=Sun, 1=Mon, ...) |
| `resources` | `Resource[]` | Resources (empty array in regular calendar) |
| `businessHours` | `BusinessHours \| BusinessHours[]` | Business hours config |

**CRUD:**

| Method | Signature | Description |
|--------|-----------|-------------|
| `addEvent` | `(event: CalendarEvent) => void` | Add a new event |
| `updateEvent` | `(eventId, updates) => void` | Update an existing event |
| `deleteEvent` | `(eventId) => void` | Delete an event |
| `refetchEvents` | `() => void` | Fetch the visible range again through an `events` function, whatever `lazyFetching` says; the shown events stay until the new ones arrive. No-op for an array |
| `hasResourceAxis` | `boolean` | Whether the calendar lays out a resource axis: it has resources, or is still loading them with a `resources` function. The one predicate to read instead of `resources.length` |
| `refetchResources` | `() => void` | Call the `resources` function again; the shown resources stay until the new ones arrive. No-op for an array |
| `getEventsForResource` | `(resourceId) => CalendarEvent[]` | Get events for a resource — always defined; returns `[]` on a regular calendar |

**Navigation:**

| Method | Description |
|--------|-------------|
| `setCurrentDate(date)` | Raw setter: moves the calendar to `date` and does NOT fire `onDateChange`. The engine uses it to re-anchor the date on a locale or timezone change, where nothing the consumer asked for moved |
| `selectDate(date)` | Go to `date` and fire `onDateChange`. This is what FullCalendar's `gotoDate` does; use it from a toolbar, a sidebar or a "jump to" button |
| `setView(view, date?)` | Switch view, optionally moving to `date` atomically (fires `onViewChange`, then one `onDateChange`) |
| `nextPeriod()` | Navigate forward by current view unit |
| `prevPeriod()` | Navigate backward by current view unit |
| `today()` | Jump to today |
| `scrollToTime(time)` | Scroll the hour grids to `'HH:mm'` or `'HH:mm:ss'`, like the `scrollTime` prop does at the start; the minute lands that far into the hour. No-op in a view without an hour axis (month) |

**From outside the calendar (the `ref`).** `IlamyCalendar` (and the deprecated `IlamyResourceCalendar`) takes `ref?: Ref<IlamyCalendarApi>`, and `ref.current` is exactly the object `useIlamyCalendarContext()` returns: one API, one set of names. It is a regular prop in React 19, so there is no `forwardRef` (https://react.dev/reference/react/forwardRef), and it is published with `useImperativeHandle(ref, createHandle, deps)` (https://react.dev/reference/react/useImperativeHandle). `useCalendarRefHandle` in `ilamy-calendar.tsx` publishes ONE handle for the calendar's life: its methods call, and its values (`currentDate`, `view`, `events`, ...) read, the latest API, so `ref.current.currentDate` is current after a navigation and a callback ref that sets state is called with the same object every time instead of looping. `ref.current.events` holds the events in the visible range, the same as the hook's `events`. Read it in handlers and effects, not while rendering. `scrollToTime` works by publishing a request (`scrollRequest` in the context) that each hour grid's `useScrollToTime` reacts to once; there is no second scroller. It acts on the view that is showing, like FullCalendar's `scrollToTime` (`api/CalendarApi.ts:83` at v7.1.1): a grid ignores requests made before it mounted, and a view without an hour axis drops it. A multi-day horizontal resource timeline looks the time up in its first day only.

Navigation calls may be sequenced inside one event handler (e.g. `selectDate(d)` then `setView('day')`, or two `nextPeriod()` calls): each call sees the previous call's result, and every `onDateChange` emission reflects the latest date + view — never a stale pre-batch value.

**Event form:**

| Method | Description |
|--------|-------------|
| `openEventForm(eventData?)` | Open form, optionally pre-filled |
| `closeEventForm()` | Close form and clear selection |

## Internal Hooks

### useSmartCalendarContext()

`src/features/calendar/hooks/use-smart-calendar-context.ts`

Unified internal hook used by all library components. Reads the one `CalendarContext`.

```typescript
// Full context
const ctx = useSmartCalendarContext()

// With selector (shapes the result only)
const { updateEvent } = useSmartCalendarContext((ctx) => ({
  updateEvent: ctx.updateEvent,
}))
```

The selector does NOT limit re-renders: the hook is `useContext`, so every consumer re-renders whenever any field of the context changes. Hot components that exist once per grid cell read the narrow `useCalendarCellContext()` instead (`features/calendar/hooks/use-calendar-cell-context.ts`; `CalendarCellContextType`: date, view, spacing, business hours, the cell callbacks and flags), which changes only when one of those fields does; an event moving changes none of them. Consumer handlers that only run on events (`onEventUpdate`, `onCellClick`, `onDateChange`, …) pass through `useLatestHandler`, so an inline handler's new identity does not rebuild either context, while the newest handler is still the one called. Render-time callbacks (`getCellClassName`, `isCellDisabled`, `renderEvent`, …) are deliberately not wrapped: cells must re-render to re-run them.

Returns `SmartCalendarContextType` = `CalendarContextType`. The resource utilities (`getEventsForResource`, `getResourceById`, ...) are always defined; `resources` itself is honestly optional (absent on a regular calendar).

### useCalendarEngine()

`src/features/calendar/hooks/use-calendar-engine.ts`

Engine composer used through `useCalendarContextValue`. Composes four slice hooks from `src/features/calendar/hooks/`, in order, plus the plugin runtime:

1. `useCalendarConfig` — `t()`, `currentLocale` state, `dayMaxEvents`, `businessHours`
2. `pluginRuntime` (`useMemo(createPluginRuntime)`) — the cross-cutting fifth dependency
3. `useCalendarNavigation` — `currentDate`/`view` state, `nextPeriod`/`prevPeriod`/`today`, view-range math. One view-resolution path: `getAllViews()` prepends the built-in `PluginView` specs (`features/calendar/components/views/`) to the plugin views; ranges and navigation steps come from each spec's `range`/`navigationStep`/`navigationUnit` (fallback: month 6x7 grid range, one-day step). See `docs/custom-views.md`.
4. `useCalendarData` — event store, prop sync, CRUD, plugin-scoped mutations (`applyScopedEdit`/`applyScopedDelete`), and `useRangeFetcher` (run once for an `events` function and once for a `resources` function: fetch, abort, failures, refetch; `use-calendar-data` folds both into one `loading` and owns the resolved `resources` and `resourcesSet`). With the recurrence plugin the function must return the series rows (and their overrides and `exdates`) whose recurrence intersects the range, not only rows whose first occurrence overlaps it: the plugin expands a series from its row, so a series left out loses its later occurrences
5. `useCalendarInteraction` — selection state, `openEventForm`/`closeEventForm` (resource-aware via `OpenEventFormInput`), `handleEventClick`/`handleDateClick`

The locale and timezone effects stay in the composer (not in any slice) because a config-prop trigger mutates navigation AND data state. The engine returns `CalendarEngineReturn & CalendarEngineHandlers`; the providers destructure the two handlers off and surface them as `onEventClick`/`onCellClick`.

### useProcessedDayEvents()

`src/features/calendar/hooks/use-processed-day-events.ts`

Computes positioned events for a single day column in day/week views.

```typescript
const positionedEvents = useProcessedDayEvents({
  days,          // ZonedDate[] — hour slots for this column
  gridType,      // 'day' | 'hour'
  resourceId,    // optional — filter to one resource
})
```

Filters out all-day events (those render in the all-day row). Calls `layoutVertical()` (`lib/layout/vertical.ts`) for layout.

### useProcessedWeekEvents()

Computes positioned events for multi-day spans in month/week views.

```typescript
const { positionedEvents, columnLayouts } = useProcessedWeekEvents({
  days,              // ZonedDate[] — days in the row/week
  allDay,            // filter to all-day only
  resourceId,        // optional resource filter
  gridType,          // 'day' | 'hour'
})
```

Calls `layoutHorizontal()` (`lib/layout/horizontal.ts`) for horizontal row packing with `dayMaxEvents`. The layout returns placements and per-column event lists, row counts and hidden counts for both day and hour axes (`Map<ZonedDate, HorizontalCellLayout>`); the events layer derives pixel offsets from each placement's `row`.

### useRecurringEventActions()

`src/features/recurrence/hooks/useRecurringEventActions.ts`

Manages the scope dialog flow for recurring event edits/deletes.

```typescript
const { dialogState, openEditDialog, openDeleteDialog, closeDialog, handleConfirm } =
  useRecurringEventActions(onComplete)
```

- `openEditDialog(event, updates)` — opens scope dialog for edits
- `openDeleteDialog(event)` — opens scope dialog for deletes
- `handleConfirm(scope)` — applies the operation with chosen scope ('this'/'following'/'all')

## Data Flow

```
IlamyCalendar (or IlamyResourceCalendar)
    |
    | Props normalization:
    | - WeekDays[] → Set<number> for hiddenDays
    | - CalendarEventInput → CalendarEvent (ISO 8601 strings / ZonedDate)
    |
Headless Controller (`lib/controller/`)
    |
    | Manages state, CRUD, plugin runtime, Temporal dates
    |
Pointer Interaction Engine (`lib/interactions/`)
    |
    | Zero-dependency pointer listeners for move, edge resize, and auto-scroll
    | Triggers recurrence scope dialog when editing recurring occurrences
    |
Internal Preact Renderer (`lib/renderer/`)
    |
    | Renders grid cells + positioned event overlays across all framework adapters
```

## Pointer Interaction Engine

`packages/calendar/src/lib/interactions/calendar-pointer-engine.ts`

| Module | Role |
|--------|------|
| `calendar-pointer-engine.ts` | Pointer drag/resize controller, auto-scroll, and live viewport cell hit-testing |
| `pointer-gesture.ts` | Pointer/touch activation thresholds (`2px` mouse move, `100ms` touch hold) |
| `event-placement.utils.ts` | Computes candidate `{ start, end }` and validates `eventAllow` / disabled cells |

**Drop flow:**
1. Pointer down on an event bar or `[data-resize-handle="start|end"]` begins tracking and distinguishes moves from edge resizes.
2. Movement beyond the activation threshold computes candidate `{ start, end }` from the live slot/day element under the pointer.
3. Releasing commits via `updateEvent()` (or opens the recurrence scope dialog for recurring series).

**Resize & editability:** `resolveStartEditable` and `resolveDurationEditable` gate dragging and `[data-resize-handle]` rendering per event. A refused placement (disabled cell, business-hours block, or `eventAllow` veto) draws no preview and commits nothing.

## Key Files

| File | Role |
|------|------|
| `src/features/calendar/hooks/use-smart-calendar-context.ts` | Unified context hook + public API hook |
| `src/features/calendar/hooks/use-calendar-engine.ts` | Engine composer (slices + cross-cutting effects) |
| `src/features/calendar/hooks/use-calendar-config.ts` | Config slice (i18n, locale state, defaults) |
| `src/features/calendar/hooks/use-calendar-navigation.ts` | Navigation slice (date/view, range math) |
| `src/features/calendar/hooks/calendar-data/use-calendar-data.ts` | Data slice: composes the hooks beside it |
| `src/features/calendar/hooks/calendar-data/use-event-store.ts` | Stored rows, `events` prop sync, expansion for a date range |
| `src/features/calendar/components/ilamy-calendar.tsx` | Also `useCalendarRefHandle`: publishes the context API on the `ref` prop |
| `src/features/calendar/hooks/calendar-data/use-range-fetcher.ts` | Loads events, or resources, for the visible range when the prop is a function: lazy refetch rule (events, or resources with `refetchResourcesOnNavigate`; otherwise once), abort of superseded fetches, `loading`, failures, refetch |
| `src/features/calendar/hooks/calendar-data/use-event-mutations.ts` | Plain add / update / delete |
| `src/features/calendar/hooks/calendar-data/use-plugin-mutations.ts` | Scoped edit / delete through the managing plugin |
| `src/features/calendar/hooks/calendar-data/use-resource-lookups.ts` | Resource filters and lookups over the events in view |
| `src/features/calendar/hooks/calendar-data/event-changes.ts` | Pure helpers: build an `EventsChange` (with its `delta` and `revert`), report a mutation through the callbacks |
| `src/features/calendar/hooks/use-calendar-interaction.ts` | Interaction slice (selection, event form, click handlers) |
| `src/features/calendar/stores/calendar-context/calendar-context.ts` | `CalendarContext` + `CalendarContextType` |
| `src/features/calendar/stores/calendar-cell-context/calendar-cell-context.ts` | `CalendarCellContext` + `CalendarCellContextType` (the cell subset) |
| `src/features/calendar/stores/calendar-cell-context/calendar-cell-provider.tsx` | `CalendarCellProvider` (rendered inside `CalendarProvider`) |
| `src/features/calendar/stores/calendar-context/calendar-provider.tsx` | `CalendarProvider` |
| `packages/calendar/src/lib/controller/` | Headless controller & store |
| `packages/calendar/src/lib/interactions/calendar-pointer-engine.ts` | Zero-dependency drag, resize & selection engine |
