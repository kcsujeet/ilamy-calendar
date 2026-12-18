### Changelog

All notable changes to this project will be documented in this file. Dates are displayed in UTC.

#### [v4.0.0](https://github.com/kcsujeet/ilamy-calendar/compare/v3.3.1...v4.0.0)

> 17 December 2026

v4.0 is a major release built on a TC39 Temporal core, symmetric multi-framework adapters wrapping a single internal Preact 11 renderer, a standalone layered CSS token contract (`@ilamy/calendar/styles.css`) with zero Tailwind/Radix/`@dnd-kit` runtime dependencies, unified region `slots` & `slotProps`, opt-in framework-agnostic plugins, and RFC 5545 / FullCalendar-aligned defaults. See `docs/migration-v4.md` for the full upgrade guide.

##### Breaking Changes

- **Temporal date engine (`dayjs` removed):** Replaced `dayjs` throughout the monorepo with `temporal-polyfill` (`fns/*` named imports) and `Intl.DateTimeFormat` with explicit `timeZone`. Zero module-global timezone state — multiple `<IlamyCalendar>` instances with different `timezone` props render cleanly side-by-side on first paint and SSR. Removed `dayjs`, `Dayjs`, and `ManipulateType` exports and removed `dayjs` from `peerDependencies`.
- **Canonical ISO 8601 string outputs:** All public date outputs (`CalendarEvent.start/end`, `CellInfo`, `EventDropInfo`, `DateRange`, `EventsFetchInfo`, `PluginDateRange`, `IlamyCalendarApi.currentDate`, `CurrentTimeIndicatorSlotContext`, callbacks) now return ISO 8601 strings with explicit offset (e.g. `'2026-03-02T09:00:00-05:00'`, matching Google Calendar API). Public inputs accept `string | Date`.
- **Subpath imports, stylesheet & optional `rrule` peer:** Moved React UI exports (`IlamyCalendar`, `useIlamyCalendarContext`) from `@ilamy/calendar` to `@ilamy/calendar/react`. `@ilamy/calendar/styles.css` must be imported explicitly once (removing Tailwind v3/v4 `@source` directives). `rrule` (`^2.8.1`) is now an optional peer dependency installed only when using `@ilamy/calendar/plugins/recurrence`.
- **Removed v3 exports, legacy renderers & redundant props:**
  - Removed `IlamyResourceCalendar`, `IlamyResourceCalendarProps`, `disableDragAndDrop`, `hideExportButton`, and `@ilamy/calendar/plugins/drag-to-create`.
  - Moved calendar-level drag/resize props (`editable`, `eventStartEditable`, `eventDurationEditable`, `eventResizableFromStart`, `snapDuration`) into `interactionPlugin(...)` (per-event `editable`/`startEditable`/`durationEditable` still override plugin defaults).
  - Replaced legacy render props (`renderEvent`, `headerComponent`, `renderResource`, `renderEventForm`, `renderHour`, `renderCurrentTimeIndicator`, `EventFormProps`, `RenderCurrentTimeIndicatorProps`) with the 8 unified region `slots` (`header`, `event`, `resource`, `eventForm`, `moreEventsDialog`, `recurrenceScopeDialog`, `hour`, `currentTimeIndicator`).
  - Replaced redundant styling props (`classesOverride`, `CalendarClassesOverride`, `headerClassName`, `viewHeaderClassName`) with `slotProps` (`header`, `viewHeader`, `cellDisabled`, `cellNonBusiness`, etc.).
  - Merged `translator` into `translations?: TranslationsInput` (accepting either a dictionary or `TranslatorFunction`).
  - Removed Vue `:options` / `calendarClass` (use direct props and `className`) and Angular `[options]` (direct element property getters/setters on `<ilamy-calendar>`).
- **Year view and iCal export extracted to plugins:** Year view moved to `@ilamy/calendar/plugins/year` (`yearPlugin()`); iCal export moved to `@ilamy/calendar/plugins/ical` (`icalPlugin()`), mounting into `SLOT_TOOLBAR` and emitting RFC 5545 §3.6.5 `DTSTART;TZID=` + `VTIMEZONE` blocks.
- **FullCalendar-aligned defaults:**
  - Core is read-only unless `interactionPlugin()` is passed; per-event `editable`, `startEditable`, and `durationEditable` still override plugin defaults.
  - `nowIndicator` defaults to `false`.
  - `displayEventTime` defaults to `true`; `displayEventEnd` defaults to `false` in month view and `true` in time-grid (`week`/`day`) views.
  - `onDateChange` / `currentRange` trims to visible (drawn) days when `hiddenDays` or `weekends={false}` hides days.
  - Month cell clicks (`onCellClick`) and month drag-to-create selections report `allDay: true`, while dropping a timed event on a month cell preserves its time of day.
- **Business hours & outside-month days shade only by default:** `businessHours` and outside-month padding days shade visually (`data-non-business="true"`, `data-disabled="false"`) without blocking clicks, drags, or resizes. Omitting `daysOfWeek` in `BusinessHours` continues to apply to all 7 days (matching v3). Opt into hard business-hours enforcement via `disableNonBusinessHours` and inspect/disable outside-month cells via `CellInfo.isOutsideMonth`.

##### Features

- feat: **pure headless core at `@ilamy/calendar` (root `.`)** exposing `createCalendarController`, Temporal helpers (`now`, `parseDate`, `add`, `toOffsetIso`, etc.), layout engines (`layoutHorizontal`, `layoutVertical`), view-model builders, i18n (`defaultTranslations`, `createTranslator`), and canonical domain, slot, and plugin contracts (zero UI/framework/DOM/CSS dependencies).
- feat: **symmetric multi-framework adapters (`@ilamy/calendar/{react,vue,svelte,solid,angular}`)** with direct-prop parity wrapping a single internal Preact 11 renderer (`preact` and `temporal-polyfill` are the only runtime dependencies; zero Tailwind, Radix, `@dnd-kit`, MUI, StyleX, CVA, or Lucide runtime dependencies):
  - `@ilamy/calendar/react` (`react@^19.0.0`): `<IlamyCalendar />` using `ReactDOM.createPortal` + `useSyncExternalStore`, `useIlamyCalendarContext()`, `ref`, and `controller`.
  - `@ilamy/calendar/vue` (`vue@^3.5.0`): `<IlamyCalendar />` with direct props (`className`, `on*`/emits), persistent scoped slots (`#header`, `#event`, `#resource`, `#event-form`, `#more-events-dialog`, `#recurrence-scope-dialog`, `#hour`, `#current-time-indicator`), and `useIlamyCalendar`.
  - `@ilamy/calendar/svelte` (`svelte@^5.0.0`): `ilamyCalendar` Attachment (`{@attach}`), `ilamyCalendarAction` (`use:`), `mountIlamyCalendar`, and `createIlamyCalendar`.
  - `@ilamy/calendar/solid` (`solid-js@^2.0.0`): `<IlamyCalendar />` (with `controller` prop), `mountSolidCalendar`, and `createIlamyCalendar`.
  - `@ilamy/calendar/angular` (`@angular/core@^22.0.0`): `registerIlamyCalendarElement` (`<ilamy-calendar>` Custom Element with generated direct property getters/setters from `DOM_CALENDAR_OPTION_KEYS` & `CustomEvent`s), `createAngularCalendar`, and `mountAngularCalendar`.
- feat: **standalone layered CSS & region `slots` (`@ilamy/calendar/styles.css`, `./styles/base.css`, `./styles/theme.css`)**: `@layer ilamy.base, ilamy.theme` stylesheet auto-bridging shadcn/Tailwind v4 CSS variables (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--radius`, `.dark`), plus `unstyled`, `slotProps`, `theme?: 'light' | 'dark' | 'system'`, and 8 unified region `slots` (`header`, `event`, `resource`, `eventForm`, `moreEventsDialog`, `recurrenceScopeDialog`, `hour`, `currentTimeIndicator`).
- feat: **framework-agnostic opt-in plugins** (`@ilamy/calendar/plugins/{interaction,recurrence,agenda,year,ical}`) sharing one `CalendarPlugin` contract across React, Vue, Svelte, Solid, and Angular.
- feat: `disableNonBusinessHours?: boolean` enforces whole-range business-hours containment across drag, resize, drag-to-create, and the event form.
- feat: `translations?: TranslationsInput` accepts either a translation dictionary or a `TranslatorFunction`, and `CellInfo.isOutsideMonth?: boolean` enables targeting outside-month padding cells in `isCellDisabled` / `getCellClassName`.
- feat: **14-swatch + custom hex Event Form color picker & WCAG 2.2 AA default fill**: built-in event form includes 14 preset hex swatches plus a native color picker and hex text input; default uncolored event bars use `#2563eb` (`5.17:1` contrast with `#ffffff`).
- feat: per-event `timezone?: string` on `CalendarEvent` anchors offset-less wall-clock `start`/`end` in the event's IANA zone and drives `DTSTART;TZID=` + `VTIMEZONE` in `@ilamy/calendar/plugins/ical` and `@ilamy/calendar/plugins/recurrence` (Closes `#314`).
- feat: **visible hover-revealed 3-dot resize handles** along resizable event bar edges — invisible at rest, subtle 3-dot CSS grip on event bar hover, full opacity and edge tint on handle hover.

##### Fixes

- fix: `now()` reads `Date.now()` before converting through `Temporal.Instant`, so fake clocks in Playwright (`page.clock.install`), Vitest, Jest, and Bun control the calendar clock even in Chromium builds with native `Temporal`.
- fix: `MonthGrid` and `YearGrid` title pickers preserve the selected clock face (`hour`, `minute`, `second`, `millisecond`) when picking a month or year across DST boundaries.
- fix: `useScrollToTime` (`scrollToNow`) falls back to `[data-start]` day cells when a day-only grid (such as resource month view) marks all cells `data-all-day="true"`.

#### [v3.3.1](https://github.com/kcsujeet/ilamy-calendar/compare/v3.3.0...v3.3.1)

> 17 November 2026

##### Fixes

- fix: in a calendar with a `timezone`, a time the autumn clock change repeats (01:30 on 2 November in New York) now reads as its first occurrence, as RFC 5545 3.3.5 says. From November to March it read as the second, so the event form, drops, recurrence and the starting `date` prop could place it an hour late ([`#398`](https://github.com/kcsujeet/ilamy-calendar/pull/398)) — Closes [`#395`](https://github.com/kcsujeet/ilamy-calendar/issues/395)
- fix: the agenda view now uses a custom `renderEvent` for each row's title, keeping its time label and colour dot. `IlamyCalendarApi` gains a read-only `renderEvent` so plugins can read it ([`#397`](https://github.com/kcsujeet/ilamy-calendar/pull/397)) — Closes [`#394`](https://github.com/kcsujeet/ilamy-calendar/issues/394)
- fix: in the horizontal resource timeline with hourly columns, events that meet at a time between hours (07:00–09:17 and 09:17–11:00) now share a row instead of stacking ([`#389`](https://github.com/kcsujeet/ilamy-calendar/pull/389)) — Closes [`#388`](https://github.com/kcsujeet/ilamy-calendar/issues/388) — Thanks [@ChrisWangg](https://github.com/ChrisWangg)!
- fix: the published build carries one copy of the dayjs configuration instead of two, one of them built from a stale checkout ([`#391`](https://github.com/kcsujeet/ilamy-calendar/pull/391))

#### [v3.3.0](https://github.com/kcsujeet/ilamy-calendar/compare/v3.2.1...v3.3.0)

> 26 October 2026

3.3 is the only minor before 4.0. Each new option's default reproduces 3.2.1, and `docs/migration-v4.md` lists what 4.0 will remove or change. One intentional exception, by the `translations` contract: a full `translations` object should add the nine new keys listed under Fixes. Until it does they show in English, not as raw key names.

##### Features

- feat: events can be resized by dragging their end edge, or the start edge with `eventResizableFromStart`. Time grids snap to the slot and day grids to whole days; a resize stays in its grid and keeps the resource. A resize is one `onEventsChange` action, reported with the new `endDelta`. New `eventDurationEditable` and per-event `durationEditable` ([`#345`](https://github.com/kcsujeet/ilamy-calendar/pull/345)) — Closes [`#93`](https://github.com/kcsujeet/ilamy-calendar/issues/93)
- feat: new `editable`, `eventStartEditable` and `eventAllow(dropInfo, draggedEvent)` props, and per-event `editable` / `startEditable`, decide what can be moved. An event's own flag beats the calendar's, and a specific flag beats `editable`, as FullCalendar resolves them. `eventAllow` is asked on every placement while dragging and again at drop; a refused placement draws no preview. `disableDragAndDrop` still works and is now an alias of `editable={false}` ([`#340`](https://github.com/kcsujeet/ilamy-calendar/pull/340))
- feat: `onEventsChange` reports `delta` (`{ days, milliseconds }`: whole calendar days plus the change in time of day) and a `revert()` that undoes the whole action in the calendar's own store, recurring scopes included, without firing callbacks. There is no `oldEvent`: `EventsChange.event` is already the event before the change ([`#342`](https://github.com/kcsujeet/ilamy-calendar/pull/342))
- feat: new `slotMinTime` and `slotMaxTime` (`'HH:mm'`, end exclusive, up to `'24:00'`) set the visible hours of the day, week and resource hour grids, independently of `hideNonBusinessHours` ([`#346`](https://github.com/kcsujeet/ilamy-calendar/pull/346))
- feat: new `snapDuration` (`15` or `30`) lets drag, resize and drag-to-create snap finer than the slot, in the vertical grids and the horizontal resource timeline, so `slotDuration={60}` with `snapDuration={15}` gives quarter-hour placement. `slotDuration` stays `15`, `30` or `60` ([`#349`](https://github.com/kcsujeet/ilamy-calendar/pull/349), [`#356`](https://github.com/kcsujeet/ilamy-calendar/pull/356)) — Closes [`#101`](https://github.com/kcsujeet/ilamy-calendar/issues/101), [`#138`](https://github.com/kcsujeet/ilamy-calendar/issues/138)
- feat: new `slotHeaderFormat`, `eventTimeFormat`, `dayHeaderFormat` and `titleFormat` (`Intl.DateTimeFormatOptions`, rendered in the calendar's locale and zone) and `displayEventTime` / `displayEventEnd` control how times and dates are written. Unset options render exactly as before ([`#343`](https://github.com/kcsujeet/ilamy-calendar/pull/343))
- feat: new `allDaySlot`, `nowIndicator`, `weekNumbers` (also on month rows) and `weekNumberCalculation` (`'local'` or `'ISO'`). `scrollTime` and `scrollToNow` now scroll to the exact minute instead of the hour ([`#344`](https://github.com/kcsujeet/ilamy-calendar/pull/344))
- feat: `hiddenDays` now applies to the month, week, day and every resource view, and the new `weekends={false}` hides Saturday and Sunday. Day view navigation skips hidden days; bars over a hidden day are clamped to the days drawn ([`#347`](https://github.com/kcsujeet/ilamy-calendar/pull/347))
- feat: `events` accepts an async function `(info, { signal }) => Promise<Event[]>` called with the visible range, with `loading`, `lazyFetching`, `onEventsError` and `refetchEvents()`. A superseded fetch is aborted ([`#348`](https://github.com/kcsujeet/ilamy-calendar/pull/348))
- feat: `resources` accepts an async function too, with `resourcesSet`, `onResourcesError`, `refetchResources()` and `refetchResourcesOnNavigate`. `loading` covers events and resources together ([`#353`](https://github.com/kcsujeet/ilamy-calendar/pull/353))
- feat: `IlamyCalendar` takes a `ref` whose `current` is the same API as `useIlamyCalendarContext()`, plus `scrollToTime(time)`, so a toolbar or sidebar of your own can drive the calendar ([`#351`](https://github.com/kcsujeet/ilamy-calendar/pull/351))

##### Fixes

- fix: in the vertical resource week (hourly and daily), the week number now fades in on navigation like the day labels beside it and the week view's number; it used to change without animating ([`#380`](https://github.com/kcsujeet/ilamy-calendar/pull/380))
- fix: with a `locale` whose week starts on another day than Sunday (fr, de, ar) and the default `firstDayOfWeek`, the week view showed the previous week on a Sunday, the month grid started a week early so the month's last days were never drawn, and the event form's date picker offered no 30th or 31st. `firstDayOfWeek` now alone decides where a week starts, whatever the locale ([`#374`](https://github.com/kcsujeet/ilamy-calendar/pull/374))
- fix: dragging a recurring occurrence to another weekday or day of the month and choosing "This and following events" now continues the series on that day; before, the new series kept the old weekday or date and the moved occurrence disappeared ([`#377`](https://github.com/kcsujeet/ilamy-calendar/pull/377))
- fix: event bars in the time grids sat 4 to 7px below their time slot, because the bar's wrapper sat on the text baseline ([`#345`](https://github.com/kcsujeet/ilamy-calendar/pull/345))
- fix: in the horizontal resource timeline, an event outside the visible hours was stretched to the edge column or drawn past the grid instead of being left out, and week-mode columns were measured from the first column. Events are now cut to the columns they overlap, end exclusive. Reachable before with `hideNonBusinessHours` ([`#346`](https://github.com/kcsujeet/ilamy-calendar/pull/346))
- fix: on a daylight-saving change day, in a calendar zone or on a computer whose clocks change, hour rows could be an hour off, so events landed a row away and a drop did not land on the cell it was dropped on. Rows are now built from wall-clock times in the calendar's zone ([`#346`](https://github.com/kcsujeet/ilamy-calendar/pull/346))
- fix: in a multi-day horizontal resource timeline, `scrollTime` and `scrollToTime` for the last visible hour landed at the end of the range instead of the first day ([`#351`](https://github.com/kcsujeet/ilamy-calendar/pull/351))
- fix: dropping an event where it already was no longer fires `onEventUpdate` or `onEventsChange`, and no longer opens the recurring scope dialog ([`#342`](https://github.com/kcsujeet/ilamy-calendar/pull/342))
- fix: `delta` was an hour short for a drop into the hour skipped by the spring clock change ([`#342`](https://github.com/kcsujeet/ilamy-calendar/pull/342))
- fix: with a `snapDuration` finer than the slot, the drag preview stayed on the slice where the pointer entered a cell while the drop used the pointer's final position; the preview now follows it ([`#352`](https://github.com/kcsujeet/ilamy-calendar/pull/352))
- fix: an all-day event dropped on a time slot now starts at that slot, wherever its bar was grabbed, and lasts one hour; a timed event dropped on the all-day row now ends at the next midnight. Before, the start depended on the grab point and the end kept the old length (FullCalendar's `defaultTimedEventDuration` / `defaultAllDayEventDuration`) ([`#363`](https://github.com/kcsujeet/ilamy-calendar/pull/363))
- fix: moving an event across a clock change keeps its wall-clock length, so it no longer grows or shrinks by an hour, `delta` equals `endDelta`, and the drag preview's end time matches what is saved ([`#363`](https://github.com/kcsujeet/ilamy-calendar/pull/363))
- fix: around a daylight-saving change, week, month and year days, the day view's all-day cell, form times, next/previous and the date picker no longer produce an instant an hour off. Re-saving an unchanged one-day all-day event on a spring-forward day no longer stores a zero-length event, and a picked time no longer saves an hour late ([`#368`](https://github.com/kcsujeet/ilamy-calendar/pull/368))
- fix: the event form no longer saves an end before its start, and ticking then unticking All day no longer rewrites the end time to 23:59 ([`#368`](https://github.com/kcsujeet/ilamy-calendar/pull/368))
- fix: a fetch still in flight when `events` changes from a function to an array no longer overwrites the array; a failed first `resources` fetch is no longer retried by plain navigation (only `refetchResources()`, or `refetchResourcesOnNavigate`) ([`#364`](https://github.com/kcsujeet/ilamy-calendar/pull/364))
- fix: iCal export folds lines longer than 75 octets, ends with CRLF, and writes all-day `UNTIL`, `EXDATE` and `RECURRENCE-ID` as DATE values (RFC 5545 3.1, 3.4, 3.3.10, 3.8.5.1, 3.8.4.4) ([`#365`](https://github.com/kcsujeet/ilamy-calendar/pull/365))
- fix: the week view's week number now numbers the week drawn, not the current date, so it matches the month row; `titleFormat` in the month and year views names the whole month or year; the agenda lists a timed multi-day or overnight event under every day it covers ([`#366`](https://github.com/kcsujeet/ilamy-calendar/pull/366))
- fix: in the vertical resource month and daily resource week, two events in one room on the same day no longer cover each other; drag-to-create keeps numeric resource ids, follows the pointer over existing events and is cancelled cleanly by Escape; renaming a multi-resource event no longer adds a `resourceId` ([`#367`](https://github.com/kcsujeet/ilamy-calendar/pull/367))
- fix: Enter and Space open a focused event, events that cannot move are still reachable by keyboard, bars no longer announce a keyboard drag that does not exist, and the form's date and time pickers and the Repeat checkbox are named by their labels ([`#369`](https://github.com/kcsujeet/ilamy-calendar/pull/369))
- fix: recurring "this and following" edits and deletes never leave COUNT and UNTIL together, the new series keeps only the remaining COUNT, a moved occurrence is cut correctly, cutting at the first occurrence replaces the series, unticking Repeat stops the series, and deleted occurrences stay deleted after a time change. "All events" keeps the series' weekday and now reports only the time change it stored ([`#370`](https://github.com/kcsujeet/ilamy-calendar/pull/370))
- fix: the date and time pickers' labels, placeholder and empty state, and the month and year navigation labels of the date pickers, are now translated instead of hard-coded English. Nine new `Translations` keys: `selectTime`, `noTimeFound`, `pickDate`, `previousMonth`, `nextMonth`, `previousYear`, `nextYear`, `previousYears`, `nextYears`. A full `translations` object should add them (`docs/translation-usage.md`); a key it lacks shows in English until it does ([`#369`](https://github.com/kcsujeet/ilamy-calendar/pull/369), [`#383`](https://github.com/kcsujeet/ilamy-calendar/pull/383))
- fix: `weekNumberCalculation: 'local'` showed week numbers a week early in a London, Lisbon or Dublin calendar (and some machine zones) from April to October. Week numbers are now counted from the calendar day alone ([`#375`](https://github.com/kcsujeet/ilamy-calendar/pull/375))
- fix: with no `timezone` prop in a browser in London, Dublin or Lisbon, an all-day event created on 30 March 2025 ended an hour late, and after next and previous in the month view the cells from 31 March on started an hour late ([`#378`](https://github.com/kcsujeet/ilamy-calendar/pull/378))
- fix: the title dropdown's month and year pickers kept the UTC offset of the date they started from, so picking June from a January date was an hour off in a `timezone` with daylight saving, and a date just after midnight picked into January landed on 31 December ([`#376`](https://github.com/kcsujeet/ilamy-calendar/pull/376))
- fix: the event form saved an event whose end equalled its start (nothing draws it) when an End Time before the start or a Start Time after the end was picked. The other time now follows, so the event keeps the length it opened with (RFC 5545 section 3.8.2.2) ([`#376`](https://github.com/kcsujeet/ilamy-calendar/pull/376))
- fix: saving an existing event with its schedule untouched, or with only its title changed, no longer rewrites its `start` and `end`: an all-day event stored as UTC midnights grew from 24 to 48 hours in a New York calendar ([`#376`](https://github.com/kcsujeet/ilamy-calendar/pull/376))
- fix: the title of an agenda with a Week window named only the days `hiddenDays` left in, while the list showed the whole week; the title now matches the list ([`#376`](https://github.com/kcsujeet/ilamy-calendar/pull/376))
- fix: closing the event form, opened from an event bar or from a "+N more" list, now returns keyboard focus to the element that opened it instead of the page body (WCAG 2.4.3) ([`#376`](https://github.com/kcsujeet/ilamy-calendar/pull/376))
- fix: in the resource day and week views, dragging a timed event onto the all-day strip after turning the wheel during the drag dropped nothing (or on a time slot); the strip is now hit where it is drawn. Present in 3.2.1 ([`#381`](https://github.com/kcsujeet/ilamy-calendar/pull/381))

##### Performance

- perf: a day's hour rows are derived once and built once per render, not once per resource. Building the columns of a 500-resource week went from 54 ms (UTC) and 203 ms (New York zone) on 3.2.1 to 4.1 ms and 6.6 ms, measured with `packages/calendar/scripts/bench-day-hours.tsx` ([`#354`](https://github.com/kcsujeet/ilamy-calendar/pull/354))
- perf: a visible range's events are processed once per render and bucketed by resource and column in one pass, instead of once per resource row, and recurrence overrides are grouped by series once. 500 resource rows with 5,200 events in 200 series: 1,516 ms to 4.7 ms in a benchmark ([`#357`](https://github.com/kcsujeet/ilamy-calendar/pull/357))
- perf: events are placed by binary search over column start times measured once per layout, with no date object per event. A 100-row resource month in the New York zone lays out in 137 ms, down from 1,051 ms on 3.2.1 ([`#358`](https://github.com/kcsujeet/ilamy-calendar/pull/358))
- perf: measured in Chromium on a 2,000-event month against 3.2.1, at the 90th percentile: next/previous 310 to 43 ms, opening the event form 328 to 52 ms, dropping an event 670 to 127 ms, and first render 464 to 195 ms (median). A recurring month drops from 911 to 72 ms. Dragging stays under 10 ms of script per pointer step ([`#357`](https://github.com/kcsujeet/ilamy-calendar/pull/357), [`#358`](https://github.com/kcsujeet/ilamy-calendar/pull/358))
- perf: an event bar is one drag source for moving and for resizing either edge; a press on a resize handle resizes it ([`#359`](https://github.com/kcsujeet/ilamy-calendar/pull/359)). A 500-event week is close to 3.2.1 rather than faster (next/previous 46 to 53 ms at the 90th percentile), because every resizable bar now draws its resize handles
- perf: a column of the vertical grids is one drop target instead of one per slot, which dnd-kit registers in time quadratic in their number. A resource week of 30 rooms mounts in 0.84 s at 15-minute slots (20,160 slots), down from 6.2 s on 3.2.1, and 0.58 s at 30 minutes, down from 1.83 s. Dragging in it costs a crossing step at most 37 ms of script instead of 221, and dropping 191 ms instead of 691 (Chromium, median of 3) ([`#379`](https://github.com/kcsujeet/ilamy-calendar/pull/379), [`#381`](https://github.com/kcsujeet/ilamy-calendar/pull/381))

##### Docs

- docs: the README and website no longer claim resize or overlap prevention (neither existed in 3.2.1), "100% test coverage" or "100+ locales", and say what the `timezone`, size and dark-mode claims actually cover ([`#337`](https://github.com/kcsujeet/ilamy-calendar/pull/337))
- docs: `docs/migration-v4.md` lists every name 4.0 removes and the defaults that may change; `disableDragAndDrop` and `IlamyResourceCalendar` carry a `@deprecated` tag. `docs/roadmap.md` is the plan through 4.3 ([`#361`](https://github.com/kcsujeet/ilamy-calendar/pull/361), [`#372`](https://github.com/kcsujeet/ilamy-calendar/pull/372))

##### Internal

- chore: the core bundle (`dist/index.js` plus the chunks it imports) grows about 26.3% gzipped over 3.2.1, 42.1 KB to 53.2 KB, for the features and performance work above
- chore: the e2e harness takes its port from `E2E_PORT` so several worktrees can run it at once ([`#336`](https://github.com/kcsujeet/ilamy-calendar/pull/336))
- chore: `apps/perf`, a runtime benchmark that measured the performance work above against 3.2.1 ([`#362`](https://github.com/kcsujeet/ilamy-calendar/pull/362))
- test: the engine tests no longer depend on the machine's time zone ([`#341`](https://github.com/kcsujeet/ilamy-calendar/pull/341)); `docs/timezones.md` explains why the suite runs in UTC ([`#350`](https://github.com/kcsujeet/ilamy-calendar/pull/350))

#### [v3.2.1](https://github.com/kcsujeet/ilamy-calendar/compare/v3.2.0...v3.2.1)

> 11 October 2026

##### Fixes

- fix: with a `timezone` different from the computer's, day and week boundaries no longer shift when both zones change their clocks near the same date. With a New York calendar on a Vancouver computer, the week view skipped the week of 9 March 2025 and 2 November's day view started two hours late ([`#328`](https://github.com/kcsujeet/ilamy-calendar/pull/328))
- fix: editing "All events" from an occurrence on a daylight-saving change day no longer moves the whole series an hour ([`#327`](https://github.com/kcsujeet/ilamy-calendar/pull/327))
- fix: all-day events show in the vertical resource month view and the vertical resource week view at daily granularity, and dragging an all-day event in a month or day-grid cell keeps it all-day ([`#323`](https://github.com/kcsujeet/ilamy-calendar/pull/323)) — Closes [`#322`](https://github.com/kcsujeet/ilamy-calendar/issues/322)
- fix: `scrollToNow` and `scrollTime` reapply when the rendered hours change, e.g. when business hours widen to include now; adding a resource with the same hours no longer resets the scroll ([`#321`](https://github.com/kcsujeet/ilamy-calendar/pull/321), [`#324`](https://github.com/kcsujeet/ilamy-calendar/pull/324)) — Closes [`#320`](https://github.com/kcsujeet/ilamy-calendar/issues/320) — Thanks [@troioi-vn](https://github.com/troioi-vn)!

##### Docs

- docs: `BusinessHours` without `daysOfWeek` applies to every day, weekends included; the type's comment had said Monday to Friday ([`#325`](https://github.com/kcsujeet/ilamy-calendar/pull/325))
- docs: known limitation: with a `timezone` set, a date can still read an hour off for about an hour a year on a computer whose own clocks change at a different time; a move to Temporal is planned for the next major ([`#328`](https://github.com/kcsujeet/ilamy-calendar/pull/328), [`#329`](https://github.com/kcsujeet/ilamy-calendar/pull/329))

#### [v3.2.0](https://github.com/kcsujeet/ilamy-calendar/compare/v3.1.0...v3.2.0)

> 3 October 2026

##### Features

- feat: new `onEventsChange` prop, called once per user action with every stored row it touched: `{ action, event, scope, added, updated, deleted }`. A recurring edit touches several rows ("edit all" updates the series and deletes the occurrences that were moved one by one), and `onEventAdd` / `onEventUpdate` / `onEventDelete` report them one call at a time; `onEventsChange` reports the action as one unit, so a backend can save it, or refuse it, in one transaction. FullCalendar reports an action once the same way (`eventChange` with `relatedEvents`). The per-row callbacks are unchanged. `EventsChange` is exported, and `RecurrenceEditScope` from `@ilamy/calendar/plugins/recurrence` ([`#317`](https://github.com/kcsujeet/ilamy-calendar/pull/317)) — Closes [`#309`](https://github.com/kcsujeet/ilamy-calendar/issues/309)

##### Fixes

- fix: recurring events keep their local time across a daylight-saving change. With a `timezone` that differed from the browser's, every occurrence after a change ran an hour off: a daily 09:00 New York series showed at 10:00 from 9 March. Occurrences now follow RFC 5545: the same local time, a time skipped by the spring change moves forward by the gap, and one repeated by the autumn change takes its first occurrence. Exclusions and moved occurrences saved by earlier versions for an occurrence after a change, in such a calendar, hold the old shifted time and no longer match it ([`#312`](https://github.com/kcsujeet/ilamy-calendar/pull/312)) — Closes [`#307`](https://github.com/kcsujeet/ilamy-calendar/issues/307)
- fix: on the day the clocks change, timed events and the now-line sit beside their clock time. They were drawn an hour early on the spring day and an hour late on the autumn day, in the week, day and resource timeline views ([`#313`](https://github.com/kcsujeet/ilamy-calendar/pull/313)) — Closes [`#311`](https://github.com/kcsujeet/ilamy-calendar/issues/311)
- fix: "delete this and following" also removes occurrences that were moved after the cut, and reports them to `onEventDelete`. They used to stay on the grid ([`#316`](https://github.com/kcsujeet/ilamy-calendar/pull/316)) — Closes [`#315`](https://github.com/kcsujeet/ilamy-calendar/issues/315)
- fix: a resource whose id is `0` no longer draws every resource's events, or a second dot on the now-line ([`#308`](https://github.com/kcsujeet/ilamy-calendar/pull/308))
- fix: the header fits at every width, from phone to desktop. The navigation wraps instead of being cut off, and the single-row and segmented-switcher layouts now switch where they fit: at 576px and 896px of the calendar's own width ([`#306`](https://github.com/kcsujeet/ilamy-calendar/pull/306)) — Closes [`#298`](https://github.com/kcsujeet/ilamy-calendar/issues/298)
- fix: the cell under a dragged event no longer takes the hover tint, so only the drop tint shows; hovering without a drag still tints. While an event is dragged, the calendar carries `data-dragging` for your own styles ([`#305`](https://github.com/kcsujeet/ilamy-calendar/pull/305)) — Closes [`#299`](https://github.com/kcsujeet/ilamy-calendar/issues/299)
- fix: the published type declarations reference valid `dayjs` and React types, so a project type-checking with `skipLibCheck: false` passes ([`#304`](https://github.com/kcsujeet/ilamy-calendar/pull/304)) — Closes [`#302`](https://github.com/kcsujeet/ilamy-calendar/issues/302)

##### Performance

- perf: grid cells stay mounted when you navigate, in every view and orientation, and time-grid slots no longer mount a closed all-events dialog. A horizontal resource week with 30 rooms went from 1,229 ms to 728 ms per "next" in Chromium ([`#301`](https://github.com/kcsujeet/ilamy-calendar/pull/301), [`#303`](https://github.com/kcsujeet/ilamy-calendar/pull/303)) — Closes [`#300`](https://github.com/kcsujeet/ilamy-calendar/issues/300) — Thanks [@troioi-vn](https://github.com/troioi-vn)!
- perf: a recurring series is expanded once per window rather than from its start for every column (200 series begun in 2015: 4,560 ms to 188 ms per week "next"); grid cells read a narrow context, so an event change no longer re-renders every time slot; event handlers keep one identity, so passing them inline no longer re-renders the grid; and drag hit-testing reads fewer cell edges ([`#308`](https://github.com/kcsujeet/ilamy-calendar/pull/308))

##### Docs

- docs: the recurrence page's exclusions example used `Date` objects, which exclude nothing; it now uses ISO strings, explains the time zone rule, and documents editing and deleting a series. The FAQ no longer tells you to remount the calendar when `timezone` or `locale` changes, and the performance tips no longer ask for `useCallback` around event handlers ([`#318`](https://github.com/kcsujeet/ilamy-calendar/pull/318))

##### Internal

- refactor: the source follows Bulletproof React's structure (shared → features → app), and a Biome rule rejects a shared file importing a feature ([`#319`](https://github.com/kcsujeet/ilamy-calendar/pull/319))

#### [v3.1.0](https://github.com/kcsujeet/ilamy-calendar/compare/v3.0.1...v3.1.0)

> 1 October 2026

##### Features

- feat: new `scrollToNow` prop (default `false`). Every scrolling grid opens on the current moment: the current hour in time grids, and today's column or row in the resource month and daily resource week, in both orientations. It applies only while now is on screen; otherwise it falls back to `scrollTime`, or to the start of the range. Like `scrollTime`, it is reapplied on navigation and when the prop changes, not as the clock moves ([`#287`](https://github.com/kcsujeet/ilamy-calendar/pull/287)) — Closes [`#285`](https://github.com/kcsujeet/ilamy-calendar/issues/285)
- feat: a long event scrolled partly out of the grid keeps its title on the part still in view, as FullCalendar's default event content does. This covers resource timelines, time grids, the all-day row and the drag mirror, and it also follows the page when a calendar taller than the window scrolls with it, staying below a pinned view header. A custom `renderEvent` can opt in through the new `--ilamy-sticky-left` / `--ilamy-sticky-top` CSS custom properties; see "Keeping the title in view" in the calendar docs ([`#292`](https://github.com/kcsujeet/ilamy-calendar/pull/292)) — Closes [`#290`](https://github.com/kcsujeet/ilamy-calendar/issues/290)
- feat: dragging an event paints a snapped mirror of where it would land, in the grid, labelled with the time range it would take, and the source bar dims to half opacity. A drop keeps the point you grabbed under the pointer, the way FullCalendar moves by a delta, and a timed event moved between days keeps its time of day. Sub-hour cells that draw the dashed divider carry `data-slot-divider` for styling ([`#283`](https://github.com/kcsujeet/ilamy-calendar/pull/283))
- feat: the time grids' gutter marks the hour holding now, as the resource timeline's header row already did. The marked label carries `aria-current="time"` in both ([`#295`](https://github.com/kcsujeet/ilamy-calendar/pull/295))

##### Fixes

- fix: on an hourly timeline (resource day or week, horizontal), an event's bar starts and ends at its exact times instead of filling whole hour cells. A 10:27–12:27 event no longer looks three hours long, and dragging it no longer appears to cut an hour off. This matches FullCalendar's timeline. Very short events keep a minimum width of `calc(var(--spacing) * 8)` (FullCalendar's `eventMinWidth`), on your theme's spacing scale like the hour columns ([`#296`](https://github.com/kcsujeet/ilamy-calendar/pull/296))
- fix: with a `timezone` set, a month grid spanning an autumn DST change no longer shows one week twice and drops another, whose events did not render ([`#282`](https://github.com/kcsujeet/ilamy-calendar/pull/282)) — Closes [`#246`](https://github.com/kcsujeet/ilamy-calendar/issues/246)
- fix: changing `scrollTime` on a mounted calendar scrolls to the new hour straight away, as FullCalendar does, instead of waiting for the next navigation ([`#286`](https://github.com/kcsujeet/ilamy-calendar/pull/286))
- fix: in the hourly resource timeline, two day labels meeting at midnight no longer run together ("WedThu") ([`#295`](https://github.com/kcsujeet/ilamy-calendar/pull/295))

##### Docs

- docs: the README and website state the core's measured size, ~118 KB minified / ~40 KB gzipped (React and other dependencies not included). The previous ~13 KB figure was out of date ([`#293`](https://github.com/kcsujeet/ilamy-calendar/pull/293))

##### Internal

- chore: Biome upgraded to 2.5.14 ([`#284`](https://github.com/kcsujeet/ilamy-calendar/pull/284))

#### [v3.0.1](https://github.com/kcsujeet/ilamy-calendar/compare/v3.0.0...v3.0.1)

> 14 September 2026

##### Fixes

- fix: the resource day view in horizontal orientation showed the same `+N more` on every hour cell, counting the whole day rather than the cell's own hour. Empty hours claimed to be hiding events, and clicking any of them listed the entire day. Rows were also sized from that over-long list, so a row holding one event stood as tall as `dayMaxEvents` allows ([`#281`](https://github.com/kcsujeet/ilamy-calendar/pull/281)) — Closes [`#280`](https://github.com/kcsujeet/ilamy-calendar/issues/280)
- fix: `dayMaxEvents`'s doc comment said the default is 3. It is 4, and it caps events per grid cell rather than per day: an hour cell in the resource day view is subject to it too ([`#281`](https://github.com/kcsujeet/ilamy-calendar/pull/281))

##### Docs

- docs: the v3 migration guide overstated the breaking change. It listed all-day events as affected, when an all-day event created by the built-in form renders exactly as it did in v2. Only an `end` at exactly midnight changes, and the guide now says so ([`#279`](https://github.com/kcsujeet/ilamy-calendar/pull/279))

#### [v3.0.0](https://github.com/kcsujeet/ilamy-calendar/compare/v2.0.3...v3.0.0)

> 12 September 2026

v3 aligns an event's `end` with RFC 5545 and the Google Calendar API: it is now exclusive. In practice this affects one shape of event — an `end` at exactly midnight — and most calendars upgrade without changes. Existing all-day events render exactly as they did. The release also brings a `renderEvent` that knows which slice of an event it is drawing, server-rendering that hydrates cleanly, and a run of timezone fixes.

##### ⚠️ Breaking changes

> **[v3 migration guide](https://ilamy.dev/docs/help/migration-to-v3)** — it lists exactly who is affected. If nothing in your data ends at exactly midnight, there is nothing to do.

- **`end` is exclusive.** An event runs up to, but not including, its `end`, so only an `end` at exactly midnight changes: an event from `2025-01-13T00:00` to `2025-01-14T00:00` covers 13 January only, where it used to paint 14 January as well. An `end` during the day, such as `2025-01-14T23:59`, still covers that day, and timed events inside a day are unaffected. To keep a bar that reaches a given day, end it during that day or at the following midnight. This matches [RFC 5545 §3.6.1](https://www.rfc-editor.org/rfc/rfc5545#section-3.6.1) and the [Google Calendar API](https://developers.google.com/workspace/calendar/api/v3/reference/events) ([`#250`](https://github.com/kcsujeet/ilamy-calendar/pull/250)) — Closes [`#248`](https://github.com/kcsujeet/ilamy-calendar/issues/248)
- **All-day events store an exclusive end, and display identically.** A new all-day event is stored as the midnight after the last covered day rather than `23:59`. Both forms cover the same days, so existing events render exactly as before and nothing needs migrating; the form still shows you the last covered day. This is visible only if you read `event.end` yourself or compare an iCal export, where a one-day event is now `DTSTART;VALUE=DATE:20250804` / `DTEND;VALUE=DATE:20250805`, as the RFC requires ([`#250`](https://github.com/kcsujeet/ilamy-calendar/pull/250))
- **`CellInfo.end` is the next midnight.** What `onCellClick` receives (and the `data-end` attribute plugins read) ends on the next boundary rather than at `23:59`, matching the hour and 15-minute cells, which already did ([`#250`](https://github.com/kcsujeet/ilamy-calendar/pull/250))

##### Features

- feat: `renderEvent` receives a second argument saying which slice of the event the current bar draws. An event longer than its row is drawn as one bar per row, and until now every call looked identical, so a custom renderer could not square a cut edge and round a real one. `segment.isStart` / `segment.isEnd` follow FullCalendar's event render hook ([`#264`](https://github.com/kcsujeet/ilamy-calendar/pull/264)) — Closes [`#263`](https://github.com/kcsujeet/ilamy-calendar/issues/263) — Thanks [@habovh](https://github.com/habovh)!

##### Fixes

- fix: a date carrying an explicit offset (`Z` or `±HH:MM`) keeps the instant it names instead of being re-read as wall-clock time in the configured zone, and the `timezone` prop now applies on mount rather than only when it changes ([`#249`](https://github.com/kcsujeet/ilamy-calendar/pull/249)) — Closes [`#247`](https://github.com/kcsujeet/ilamy-calendar/issues/247)
- fix: `initialDate` opens on the date you give it. A string without an offset is anchored in the calendar's zone, so `'2025-03-10'` opens on 10 March wherever it is read; a `Date`, a `Dayjs` or an offset-carrying string keeps its instant and only the clock it renders against changes ([`#266`](https://github.com/kcsujeet/ilamy-calendar/pull/266)) — Closes [`#265`](https://github.com/kcsujeet/ilamy-calendar/issues/265) — Thanks [@habovh](https://github.com/habovh)!
- fix: server-rendered calendars hydrate without a mismatch. The drag-and-drop context now takes a stable id from React's `useId` instead of a module-level counter that carried between requests ([`#262`](https://github.com/kcsujeet/ilamy-calendar/pull/262)) — Closes [`#261`](https://github.com/kcsujeet/ilamy-calendar/issues/261) — Thanks [@habovh](https://github.com/habovh)!
- fix: week and day views no longer disable days belonging to the neighbouring month, so the week of 31 March is interactive on both sides. The month grid keeps greying its own padding ([`#260`](https://github.com/kcsujeet/ilamy-calendar/pull/260)) — Closes [`#259`](https://github.com/kcsujeet/ilamy-calendar/issues/259) — Thanks [@habovh](https://github.com/habovh)!
- fix: `slotDuration` reaches the droppable cells, so a cell click on a 15- or 30-minute grid reports the slot you configured rather than a full hour ([`#256`](https://github.com/kcsujeet/ilamy-calendar/pull/256)) — Closes [`#255`](https://github.com/kcsujeet/ilamy-calendar/issues/255) — Thanks [@johanjq](https://github.com/johanjq)!
- fix: a recurrence override that has been moved no longer renders twice, and an event dragged onto another resource actually moves there ([`#257`](https://github.com/kcsujeet/ilamy-calendar/pull/257))
- fix: header labels animate only when their text changes. Navigating a month used to replay the fade over an unchanged weekday row; now a week column keeps its weekday and animates its number, and a month column does the reverse ([`#273`](https://github.com/kcsujeet/ilamy-calendar/pull/273))

##### Performance

- perf: date comparisons answer by instant rather than by formatting, and the year view resolves its events in one pass instead of one query per day ([`#253`](https://github.com/kcsujeet/ilamy-calendar/pull/253)) — Closes [`#245`](https://github.com/kcsujeet/ilamy-calendar/issues/245) — Thanks [@mattanderson-io](https://github.com/mattanderson-io)!

##### Internal

- test: a deterministic browser (E2E) suite covering all 12 rendering surfaces, with the clock, zone, locale and viewport pinned so a calendar test cannot depend on the day it runs ([`#275`](https://github.com/kcsujeet/ilamy-calendar/pull/275))
- chore: the docs site moved to Astro 7.2.10 for a critical AVIF decode advisory. The published package is unaffected ([`#276`](https://github.com/kcsujeet/ilamy-calendar/pull/276)) — Closes [`#274`](https://github.com/kcsujeet/ilamy-calendar/issues/274)

#### [v2.0.3](https://github.com/kcsujeet/ilamy-calendar/compare/v2.0.2...v2.0.3)

> 26 July 2026

##### Fixes

- fix: view headers animated the whole header cell, including its background and hover styling, so navigating slid the entire row in. Only the label inside animates now, matching the year view, and the per-item stagger is gone so labels enter together rather than cascading. Enter duration is 500ms ([`#244`](https://github.com/kcsujeet/ilamy-calendar/pull/244))
- fix: hour labels in the resource horizontal views were left-aligned instead of centered in their columns, and month view weekday labels were not vertically centered ([`#244`](https://github.com/kcsujeet/ilamy-calendar/pull/244))

#### [v2.0.2](https://github.com/kcsujeet/ilamy-calendar/compare/v2.0.1...v2.0.2)

> 26 July 2026

##### Features

- feat: `businessHours` `startTime`/`endTime` accept `'HH:mm'` strings, so sub-hour boundaries like `'09:15'` are enforced exactly. A slot is bookable only when it fits entirely inside business hours, so the calendar never allows a booking that violates the boundary; set `slotDuration` to match your finest boundary for exact shading. Whole numbers behave as before, and fractional numbers are not supported (they round to the nearest hour) ([`#239`](https://github.com/kcsujeet/ilamy-calendar/pull/239)) — Closes [`#237`](https://github.com/kcsujeet/ilamy-calendar/issues/237)

##### Fixes

- fix: typing or picking an end date for a recurring event threw `RangeError: invalid time zone`, because the date picker passed a parse format where the configured dayjs expects a timezone ([`#242`](https://github.com/kcsujeet/ilamy-calendar/pull/242)) — Thanks [@mattanderson-io](https://github.com/mattanderson-io)!
- fix: the configured dayjs no longer accepts a parse-format argument that always threw at runtime, so the mistake behind the above fix is now a compile error ([`#243`](https://github.com/kcsujeet/ilamy-calendar/pull/243))

##### Performance

- perf: dropped the `motion` dependency, cutting roughly 117kB minified (40kB gzipped) from consumer bundles, about 26% of the total. Enter animations are now CSS-only via the `tailwindcss-animate` utilities the shadcn components already use. The 150ms exit fade on view switches and the drag-settle animation on events are gone ([`#238`](https://github.com/kcsujeet/ilamy-calendar/pull/238))

#### [v2.0.1](https://github.com/kcsujeet/ilamy-calendar/compare/v2.0.0...v2.0.1)

> 12 July 2026

##### Features

- feat: add the **`onMoreEventsClick`** prop — clicking the "+N more" overflow indicator hands the cell's day and full event list to your callback instead of opening the built-in all-events dialog ([`#230`](https://github.com/kcsujeet/ilamy-calendar/pull/230)) — Thanks [@sangeetha-armtek](https://github.com/sangeetha-armtek)!

##### Fixes

- fix: clicking a day in the year view opened an empty day view for consumers loading events via `onDateChange` — date and view now change atomically, and `setView(view, date?)` accepts an optional target date ([`#233`](https://github.com/kcsujeet/ilamy-calendar/pull/233)) — Closes [`#231`](https://github.com/kcsujeet/ilamy-calendar/issues/231)
- fix: `onDateChange` payloads are computed from the latest navigation state, so navigation calls sequenced in one handler (`selectDate` then `setView`, or repeated `nextPeriod`) always emit the final date and range ([`#234`](https://github.com/kcsujeet/ilamy-calendar/pull/234))

#### [v2.0.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.8.1...v2.0.0)

> 28 June 2026

v2 reworks ilamy into a plugin-first calendar: the core is plugin-agnostic, recurrence is now an opt-in plugin, and resources are props on a single `IlamyCalendar`. New Agenda and drag-to-create plugins ship alongside.

##### ⚠️ Breaking changes

> **Read the [v2 migration guide](https://ilamy.dev/docs/help/migration-to-v2) before upgrading.** It walks through every change below with before/after code.

- **Plugins are opt-in.** Recurring events no longer work out of the box — pass the recurrence plugin (`plugins={[recurrencePlugin()]}`) to restore v1 behavior.
- **Recurrence helpers moved to a subpath** — import them from `@ilamy/calendar/plugins/recurrence`, not the package root.
- **`CalendarEvent` no longer carries recurrence fields by default** — the recurrence plugin adds them via module augmentation.
- **One unified component.** Resources are now props on `IlamyCalendar`; `IlamyResourceCalendar` stays as a deprecated alias.
- **`dayjs` is now a peer dependency** — install it yourself and import locales there.
- **Deep imports are blocked** — import only from the documented entry points (`.`, `./testing`, `./plugins/*`).
- **Context method renames** on `useIlamyCalendarContext()` — see the guide.
- **`CalendarView` is now `string`** (was a fixed union) so custom views can define their own ids.
- **Type tightening** — `Translations` is a derived alias, `data` fields are `Record<string, unknown>`, and `Resource.position` was removed.

##### Features

- feat: **plugin architecture** — the core is plugin-agnostic; plugins contribute views, providers, event handling, and event-form sections through the `IlamyPlugin` / `PluginView` contract ([`#183`](https://github.com/kcsujeet/ilamy-calendar/pull/183), [`#192`](https://github.com/kcsujeet/ilamy-calendar/pull/192))
- feat: **Agenda view plugin** (`@ilamy/calendar/plugins/agenda`) — a list view grouped by day with a configurable day/week/month/N-day window ([`#196`](https://github.com/kcsujeet/ilamy-calendar/pull/196), [`#202`](https://github.com/kcsujeet/ilamy-calendar/pull/202)) — Closes [`#139`](https://github.com/kcsujeet/ilamy-calendar/issues/139)
- feat: **drag-to-create plugin** (`@ilamy/calendar/plugins/drag-to-create`) — drag across the grid to create a time-range event, with touch support and orientation-aware edge auto-scroll ([`#214`](https://github.com/kcsujeet/ilamy-calendar/pull/214))
- feat: **custom views** — author your own views via the generalized `PluginView` contract (a columns/layout spec, or a full component) ([`#192`](https://github.com/kcsujeet/ilamy-calendar/pull/192))
- feat: **redesigned header** — an icon-based view switcher with tooltips and a context-aware date picker (day/week/month/year grids) that adapts to the active view ([`#198`](https://github.com/kcsujeet/ilamy-calendar/pull/198), [`#220`](https://github.com/kcsujeet/ilamy-calendar/pull/220), [`#225`](https://github.com/kcsujeet/ilamy-calendar/pull/225))
- feat: add a **color picker** to the event form ([`#221`](https://github.com/kcsujeet/ilamy-calendar/pull/221))
- feat: add the **`getCellClassName`** prop for per-cell custom styling ([`#211`](https://github.com/kcsujeet/ilamy-calendar/pull/211)) — Thanks [@maxdelorme](https://github.com/maxdelorme)!
- feat: **recurrence presets** and a monthly by-weekday mode ([`#187`](https://github.com/kcsujeet/ilamy-calendar/pull/187))

##### Fixes

- fix: resource calendar — the resource picker is no longer missing when creating a new event ([`#215`](https://github.com/kcsujeet/ilamy-calendar/pull/215)) — Thanks [@maxdelorme](https://github.com/maxdelorme)!
- fix: recurring override edits are kept across navigation ([`#200`](https://github.com/kcsujeet/ilamy-calendar/pull/200)) — Closes [`#197`](https://github.com/kcsujeet/ilamy-calendar/issues/197)
- fix: deleting an overriding occurrence no longer fires a spurious update ([`#189`](https://github.com/kcsujeet/ilamy-calendar/pull/189), [`#199`](https://github.com/kcsujeet/ilamy-calendar/pull/199)) — Thanks [@maxdelorme](https://github.com/maxdelorme)!
- fix: resource vertical-grid columns now fill the width and align with the header ([`#226`](https://github.com/kcsujeet/ilamy-calendar/pull/226))
- fix: localization reaches the calendar now that `dayjs` is a shared peer dependency ([`#219`](https://github.com/kcsujeet/ilamy-calendar/pull/219))
- fix: month/year grid alignment and stale week-view columns ([`#190`](https://github.com/kcsujeet/ilamy-calendar/pull/190))

##### Performance

- perf: drop sourcemaps from the published package — install size ~0.71 MB → 159 KB ([`#186`](https://github.com/kcsujeet/ilamy-calendar/pull/186))

#### [v1.8.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.8.0...v1.8.1)

> 6 June 2026

##### ⚠️ Breaking changes

> **Read before upgrading.** This release contains a breaking API change to `onCellClick`. If you use `onCellClick` or the `CellClickInfo` type, update your code as below.

- The `CellClickInfo` type is **renamed to `CellInfo`** — update any import of `CellClickInfo`.
- The cell-info payload **no longer has `resourceId`**; it now carries the full `resource` object. Replace `info.resourceId` with `info.resource?.id` in your `onCellClick` handler. ([`#180`](https://github.com/kcsujeet/ilamy-calendar/pull/180))

##### Features

- feat: add `isCellDisabled` prop — return `true` to disable a cell (blocks event-creation clicks, rejects drag-and-drop, grays it out); composes with `businessHours`. Both `isCellDisabled` and `onCellClick` receive the full `resource` object in resource calendars ([`#180`](https://github.com/kcsujeet/ilamy-calendar/pull/180)) — Closes [`#79`](https://github.com/kcsujeet/ilamy-calendar/issues/79)

##### Fixes

- fix: editing a recurring series with scope "all" now fully resets the series — clears EXDATEs and removes stale detached overrides, so a previously modified occurrence is no longer duplicated (Google Calendar behavior) ([`#182`](https://github.com/kcsujeet/ilamy-calendar/pull/182)) — Thanks [@maxdelorme](https://github.com/maxdelorme)! — Closes [`#151`](https://github.com/kcsujeet/ilamy-calendar/issues/151)

#### [v1.8.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.7.0...v1.8.0)

> 30 May 2026

##### Notes

- The month-name and day-name translation keys (`january`–`december`, `monday`–`sunday`, `mon`–`sun`) have been **removed** from the `Translations` type. Month and weekday names are now localized through the dayjs locale instead of translation overrides — import the locale and set the `locale` prop (e.g. `import 'dayjs/locale/de'` then `locale="de"`). Custom `translations` for these specific keys no longer apply.

##### Features

- feat: add `hideExportButton` prop to hide the calendar's Export button ([`#164`](https://github.com/kcsujeet/ilamy-calendar/pull/164)) — Thanks [@maxdelorme](https://github.com/maxdelorme)! — Closes [`#163`](https://github.com/kcsujeet/ilamy-calendar/issues/163)

##### Fixes

- fix: `IlamyResourceCalendar` now reflects changes to the `resources` prop after mount instead of requiring a full remount ([`#154`](https://github.com/kcsujeet/ilamy-calendar/pull/154)) — Closes [`#153`](https://github.com/kcsujeet/ilamy-calendar/issues/153)
- fix: localization — day/week view headers, the week-range title, the date picker, and the recurrence editor now follow the active dayjs locale ([`#124`](https://github.com/kcsujeet/ilamy-calendar/pull/124)) — Thanks [@maxdelorme](https://github.com/maxdelorme)! — Closes [`#141`](https://github.com/kcsujeet/ilamy-calendar/issues/141), [`#142`](https://github.com/kcsujeet/ilamy-calendar/issues/142), [`#143`](https://github.com/kcsujeet/ilamy-calendar/issues/143), [`#144`](https://github.com/kcsujeet/ilamy-calendar/issues/144), [`#145`](https://github.com/kcsujeet/ilamy-calendar/issues/145), [`#146`](https://github.com/kcsujeet/ilamy-calendar/issues/146), [`#147`](https://github.com/kcsujeet/ilamy-calendar/issues/147), [`#148`](https://github.com/kcsujeet/ilamy-calendar/issues/148)
- fix: editing a recurring series with scope "all" no longer drops the occurrences before the edited event ([`#161`](https://github.com/kcsujeet/ilamy-calendar/pull/161)) — Thanks [@maxdelorme](https://github.com/maxdelorme)! — Closes [`#150`](https://github.com/kcsujeet/ilamy-calendar/issues/150)
- fix: event title, description, and location inputs keep focus while typing ([`#128`](https://github.com/kcsujeet/ilamy-calendar/pull/128)) — Thanks [@maxdelorme](https://github.com/maxdelorme)! — Closes [`#166`](https://github.com/kcsujeet/ilamy-calendar/issues/166)
- fix: calendar body height is now dynamic instead of fixed ([`#135`](https://github.com/kcsujeet/ilamy-calendar/pull/135)) — Thanks [@maxdelorme](https://github.com/maxdelorme)!
- fix: week-view day columns align to equal width, including the all-day row and header in the vertical resource week view ([`#169`](https://github.com/kcsujeet/ilamy-calendar/pull/169)) — Thanks [@maxdelorme](https://github.com/maxdelorme)! — Closes [`#160`](https://github.com/kcsujeet/ilamy-calendar/issues/160)
- fix: compact, locale-aware week range in the header (e.g. `May 24 – 30`) ([`#167`](https://github.com/kcsujeet/ilamy-calendar/pull/167))
- fix: apply the "today" highlight consistently in the resource week view ([`#175`](https://github.com/kcsujeet/ilamy-calendar/pull/175)) — Closes [`#159`](https://github.com/kcsujeet/ilamy-calendar/issues/159)
- fix: resource week view headers show only the day number, matching the standard week view ([`#178`](https://github.com/kcsujeet/ilamy-calendar/pull/178)) — Closes [`#157`](https://github.com/kcsujeet/ilamy-calendar/issues/157)
- fix: hide the current-time line in day-resolution vertical views (resource month, resource week daily), where a sub-day line is meaningless ([`#179`](https://github.com/kcsujeet/ilamy-calendar/pull/179)) — Closes [`#123`](https://github.com/kcsujeet/ilamy-calendar/issues/123)
- fix: consistent cell borders across views, plus improved font sizing and label truncation on narrow viewports ([`#174`](https://github.com/kcsujeet/ilamy-calendar/pull/174))

#### [v1.7.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.6.3...v1.7.0)

> 18 May 2026

##### Features

- feat: `scrollTime` prop on `IlamyCalendar` and `IlamyResourceCalendar` — sets the initial scroll position for hour-resolution views (day, week, resource day, resource week, both orientations). Accepts `"HH:mm"` or `"HH:mm:ss"`, minutes floored to the hour. Independent of `businessHours`. Requires a fixed calendar height. ([`#136`](https://github.com/kcsujeet/ilamy-calendar/pull/136)) — Closes [`#132`](https://github.com/kcsujeet/ilamy-calendar/issues/132)
- feat: `slotDuration` prop on `IlamyCalendar` and `IlamyResourceCalendar` — controls time-grid granularity in minutes (`15 | 30 | 60`). Default `60` shows one row per hour with no sub-hour lines; `30` shows two; `15` shows four with dashed separators. **Note**: flips the day view and resource-day-vertical visual defaults from 15-minute to hour-only slots. Consumers wanting the prior look should pass `slotDuration={15}`. ([`#140`](https://github.com/kcsujeet/ilamy-calendar/pull/140)) — Closes [`#138`](https://github.com/kcsujeet/ilamy-calendar/issues/138)
- feat: render the "now" line in horizontal resource hour grids. Previously the current-time indicator only appeared in vertical day/week grids. Adds an optional `axis: 'vertical' | 'horizontal'` field to `RenderCurrentTimeIndicatorProps` so custom-render callbacks can branch on layout. ([`#122`](https://github.com/kcsujeet/ilamy-calendar/pull/122)) — Thanks [@sumanthneerumalla](https://github.com/sumanthneerumalla)! — Closes [`#121`](https://github.com/kcsujeet/ilamy-calendar/issues/121)

##### Fixes

- fix: truncate long labels in narrow calendar cells (`AllDayCell`, week-view corner "Week", resource header "Resources") so locale translations like "Ganztägig" no longer break the layout. CSS-only. ([`#137`](https://github.com/kcsujeet/ilamy-calendar/pull/137)) — Closes [`#133`](https://github.com/kcsujeet/ilamy-calendar/issues/133)
- fix: demo page no longer churns the GPU when idle ([`#127`](https://github.com/kcsujeet/ilamy-calendar/pull/127)) — Thanks [@maxdelorme](https://github.com/maxdelorme)!

#### [v1.6.3](https://github.com/kcsujeet/ilamy-calendar/compare/v1.6.2...v1.6.3)

> 26 April 2026

##### Features

- feat: `hideNonBusinessHours` now collapses the time grid entirely when business hours produce an empty hour range (e.g. `startTime: 0`, `endTime: 0`) — the all-day section expands to fill the available vertical space instead of leaving an empty grid below it. Applies to both `IlamyCalendar` (day/week views) and the vertical variants of `IlamyResourceCalendar` ([`#98`](https://github.com/kcsujeet/ilamy-calendar/pull/98)) — Thanks [@mark-tutton](https://github.com/mark-tutton)! — Closes [`#86`](https://github.com/kcsujeet/ilamy-calendar/issues/86)

#### [v1.6.2](https://github.com/kcsujeet/ilamy-calendar/compare/v1.6.1...v1.6.2)

> 22 April 2026

##### Fixes

- fix: quarter-hour gridlines in the vertical day view now subdivide each hour evenly at 25/50/75/100% instead of bunching at the bottom — affects both `IlamyCalendar` and `IlamyResourceCalendar`. Also keeps the column separator continuous across hour boundaries in vertical resource views ([`#120`](https://github.com/kcsujeet/ilamy-calendar/pull/120)) — Closes [`#119`](https://github.com/kcsujeet/ilamy-calendar/issues/119)

#### [v1.6.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.6.0...v1.6.1)

> 19 April 2026

##### Fixes

- fix: vertical grid layout now reliably fills the full container width — added `min-w-full` on the body and header so narrow content (few resources / hidden days) no longer leaves dead space on the right

#### [v1.6.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.5.2...v1.6.0)

> 19 April 2026

##### Features

- feat: `weekViewGranularity` prop on `IlamyResourceCalendar` — render the week view as one column per resource for the full week instead of an hour grid (`'hourly'` default, `'daily'` opts in) ([`#113`](https://github.com/kcsujeet/ilamy-calendar/pull/113)) — Thanks [@sebvg](https://github.com/sebvg)!

##### Fixes

- fix: tooltips now use localized labels ([`#66`](https://github.com/kcsujeet/ilamy-calendar/pull/66)) — Thanks [@tg-freigmbh](https://github.com/tg-freigmbh)!
- fix: sticky header horizontal positioning in hourly `ResourceWeekVertical` no longer drifts during horizontal scroll ([`#118`](https://github.com/kcsujeet/ilamy-calendar/pull/118))

##### Performance

- perf: bundle size reduced by ~14 KB raw (~2.3%) vs v1.5.2 ([`#117`](https://github.com/kcsujeet/ilamy-calendar/pull/117))
  - Removed 4 unused dependencies (`@base-ui/react`, `@radix-ui/react-tabs`, `radix-ui`, `react-day-picker`) — ~19 MB install footprint saved
  - Replaced `react-day-picker` with a lightweight internal `Calendar` component
  - Algorithm-level dedup in event-positioning utilities + calendar engine + context providers
- perf: simplified `ResourceWeekVerticalResourceHeader` and related vertical-week subcomponents ([`#118`](https://github.com/kcsujeet/ilamy-calendar/pull/118))

##### Internal

- chore: Tailwind upgraded to v4.2.2
- chore: consolidated Claude Code config under `.agents/`, added dev-log and TDD hooks ([`#116`](https://github.com/kcsujeet/ilamy-calendar/pull/116))

#### [v1.5.2](https://github.com/kcsujeet/ilamy-calendar/compare/v1.5.1...v1.5.2)

> 12 April 2026

##### Features

- feat: add `eventHeight` prop for configurable event bar height in horizontal grid views (month, resource month, resource week horizontal) ([`#115`](https://github.com/kcsujeet/ilamy-calendar/pull/115)) — Closes [`#114`](https://github.com/kcsujeet/ilamy-calendar/issues/114)
  - Defaults to 24px for backward compatibility
  - Enables multi-line event content (e.g., title + booking times on separate lines)
  - Available on both `IlamyCalendar` and `IlamyResourceCalendar`

#### [v1.5.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.5.0...v1.5.1)

> 10 April 2026

##### Features

- feat: fire `onDateChange` when view changes — ensures the callback fires on view switches so consumers can re-fetch events for the new visible range ([`#106`](https://github.com/kcsujeet/ilamy-calendar/pull/106))
- feat: add `renderHour` prop for custom hour formatting in day/week time grids ([`#109`](https://github.com/kcsujeet/ilamy-calendar/pull/109))

##### Fixes

- fix: move side-effect callbacks out of state updaters in `useCalendarEngine` — prevents cascading re-renders caused by calling `onDateChange`/`onViewChange` inside `setState` ([`#110`](https://github.com/kcsujeet/ilamy-calendar/pull/110))

##### Docs

- docs: add API parity checklist vs FullCalendar

#### [v1.5.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.4.0...v1.5.0)

> 4 April 2026

##### Breaking Changes

- ⚠️ **`onDateChange` signature changed**: Now receives `(date: Dayjs, range: { start: Dayjs; end: Dayjs })` instead of `(date: Dayjs)`. Update your handler to accept the second argument, or ignore it if not needed. ([`#103`](https://github.com/kcsujeet/ilamy-calendar/pull/103))

##### Features

- feat: add full timezone support — `timezone` prop enables timezone-aware rendering via `dayjs.tz`, with automatic conversion of `currentDate` and event times when timezone changes ([`#92`](https://github.com/kcsujeet/ilamy-calendar/pull/92))
- feat: add `fixTimezoneOffset` dayjs plugin to preserve correct UTC offsets across `.startOf()`/`.endOf()` calls during DST transitions ([`#92`](https://github.com/kcsujeet/ilamy-calendar/pull/92))
- feat: replace timezone Select with searchable Combobox and add InputGroup/Textarea UI components ([`#92`](https://github.com/kcsujeet/ilamy-calendar/pull/92))
- feat: add `data` field to `Resource` interface for custom metadata ([`#102`](https://github.com/kcsujeet/ilamy-calendar/pull/102))
- feat: add visible date range to `onDateChange` callback — enables efficient backend fetching of events for the currently visible period ([`#103`](https://github.com/kcsujeet/ilamy-calendar/pull/103))

##### Performance

- perf: row-level event computation sharing — `useProcessedWeekEvents` lifted to row level, reducing 48 filter passes to 6 per render ([`#105`](https://github.com/kcsujeet/ilamy-calendar/pull/105))
- perf: remove `isDeepEqual` from events sync effect, guard locale/timezone effects with refs to skip redundant mount-time updates ([`#105`](https://github.com/kcsujeet/ilamy-calendar/pull/105))

##### Fixes

- fix: resolve timezone-related date shifts where `.startOf()`/`.endOf()` dropped timezone info near DST boundaries ([`#92`](https://github.com/kcsujeet/ilamy-calendar/pull/92))
- fix: resolve 52 TypeScript errors after stricter type checking ([`#92`](https://github.com/kcsujeet/ilamy-calendar/pull/92))
- fix: header dropdown date sync ([`#95`](https://github.com/kcsujeet/ilamy-calendar/pull/95)) - Thanks [@sumanthneerumalla](https://github.com/sumanthneerumalla)!
- fix: resource horizontal view bugs ([`#88`](https://github.com/kcsujeet/ilamy-calendar/pull/88)) - Thanks [@sumanthneerumalla](https://github.com/sumanthneerumalla)!

#### [v1.4.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.3.3...v1.4.0)

> 1 March 2026

##### Breaking Changes

- **Context Hook API**: The **sole public-facing hook is now `useIlamyCalendarContext`**. If you were importing any other context hooks directly, you must migrate to `useIlamyCalendarContext`. Internally, hooks have been unified into `useSmartCalendarContext`. ([`#77`](https://github.com/kcsujeet/ilamy-calendar/pull/77))

##### Features

- feat: add `hiddenDays` prop to hide specific weekdays from the week view ([`#85`](https://github.com/kcsujeet/ilamy-calendar/pull/85))

##### Fixes

- fix: resolve scroll overflow in fixed-height calendar and DST grid corruption ([`#84`](https://github.com/kcsujeet/ilamy-calendar/pull/84))
- fix: resolve translation type errors in recurrence editor

#### [v1.3.3](https://github.com/kcsujeet/ilamy-calendar/compare/v1.3.2...v1.3.3)

> 31 January 2026

##### Features

- feat: implement resource-specific business hours with split shifts support ([`#74`](https://github.com/kcsujeet/ilamy-calendar/pull/74))
- feat: implement resource-aware validation in `EventForm` ([`#74`](https://github.com/kcsujeet/ilamy-calendar/pull/74))
- feat: add `data-view` attribute to `DroppableCell` ([`#76`](https://github.com/kcsujeet/ilamy-calendar/pull/76))

##### Fixes

- fix: resolve recurring series deletion failure when `uid` is missing ([`#78`](https://github.com/kcsujeet/ilamy-calendar/pull/78))


#### [v1.3.2](https://github.com/kcsujeet/ilamy-calendar/compare/v1.3.1...v1.3.2)

> 24 January 2026

##### Fixes

- fix: resolve recurring event timezone day-shift bug ([`#70`](https://github.com/kcsujeet/ilamy-calendar/issues/70))
  - Implemented Floating Time evaluation for recurring events to ensure events stay on the correct local day regardless of UTC day boundaries.
  - Added permanent test suite in `recurrence-timezone.test.ts` and updated demo seed data.

#### [v1.3.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.3.0...v1.3.1)

> 20 January 2026

##### Features

- feat: standardize animations with `AnimatedSection` component and remove unused dependencies [`#60`](https://github.com/kcsujeet/ilamy-calendar/pull/60)

##### Fixes

- fix: resolve vertical resource grid cell rendering [`#68`](https://github.com/kcsujeet/ilamy-calendar/pull/68) - Thanks [@sfradel](https://github.com/sfradel)!
- fix: export `BusinessHours` type from main entry point [`#69`](https://github.com/kcsujeet/ilamy-calendar/pull/69)

#### [v1.3.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.2.3...v1.3.0)

> 4 January 2026

##### Features

- feat: implement `hideNonBusinessHours` support to collapse non-working hours in the view [`#51`](https://github.com/kcsujeet/ilamy-calendar/pull/51)
- feat: add `renderCurrentTimeIndicator` prop for custom current time indicator rendering [`#53`](https://github.com/kcsujeet/ilamy-calendar/pull/53)
- feat: add `eventSpacing` prop to `GridCell` for more granular event layout control [`#55`](https://github.com/kcsujeet/ilamy-calendar/pull/55)


#### [v1.2.3](https://github.com/kcsujeet/ilamy-calendar/compare/v1.2.2...v1.2.3)

> 2 January 2026

##### Fixes

- fix: resolve Month View height expansion and clickability issues [`#54`](https://github.com/kcsujeet/ilamy-calendar/pull/54)
- feat: add layout regression tests for grid components


#### [v1.2.2](https://github.com/kcsujeet/ilamy-calendar/compare/v1.2.1...v1.2.2)

> 25 December 2025

##### Fixes

- fix: improve responsiveness in month view and resource components [`#48`](https://github.com/kcsujeet/ilamy-calendar/pull/48)
- fix(tailwind): explicitly declare form color option classes [`#47`](https://github.com/kcsujeet/ilamy-calendar/pull/47) - Thanks [@habovh](https://github.com/habovh)!

#### [v1.2.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.2.0...v1.2.1)

> 24 December 2025

##### Breaking Changes

- **BREAKING:** Removed default `dayjs` locale imports from the library bundle. Users are now responsible for importing the necessary `dayjs` locales in their application to reduce bundle size.

##### Fixes

- fix: resolve sticky-header issues and update dependencies
- fix: remove borders from day and week view headers for a cleaner appearance
- fix: update border styles in `GridCell` and refactor available views in `ViewControls`

#### [v1.2.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.1.1...v1.2.0)

> 24 December 2025

##### Features

- feat: implement vertical resource view for Resource Calendar [`#42`](https://github.com/kcsujeet/ilamy-calendar/pull/42)
- feat: implement generic horizontal grid and refine calendar architecture [`#42`](https://github.com/kcsujeet/ilamy-calendar/pull/42)
- feat: migrate MonthView to HorizontalGrid and refine all-day event filtering [`#42`](https://github.com/kcsujeet/ilamy-calendar/pull/42)
- feat: improve cell click info and fix hour/minute passing in resource calendar [`#46`](https://github.com/kcsujeet/ilamy-calendar/pull/46)
- feat: enhance grid components with `variant` and `dayNumberHeight` props

##### Tooling & Infrastructure

- docs: update README with examples directory and demo link

#### [v1.1.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.1.0...v1.1.1)

> 6 December 2025

##### Features

- feat: add `eventSpacing` prop for customizable event spacing in calendar views [`#32`](https://github.com/kcsujeet/ilamy-calendar/pull/32) - Thanks [@owyndevz](https://github.com/owyndevz)!
- feat: add `classesOverride` prop for custom disabled cell styling [`#33`](https://github.com/kcsujeet/ilamy-calendar/pull/33)
- feat: support `BusinessHours` array for different hours per day [`#29`](https://github.com/kcsujeet/ilamy-calendar/pull/29) - Thanks [@okejminja](https://github.com/okejminja)!

##### Tooling & Infrastructure

- chore: migrate from oxlint + Prettier to Biome for unified linting and formatting [`#34`](https://github.com/kcsujeet/ilamy-calendar/pull/34)
  - Replaced oxlint and Prettier with Biome v2.3.8
  - Faster linting and formatting with Rust-based tooling
  - Unified configuration for consistent code style

##### Fixes

- fix: scrollbar hidden behind sticky resource column and events [`#35`](https://github.com/kcsujeet/ilamy-calendar/pull/35)
  - Added `z-30` to horizontal scrollbars in all calendar views (Month, Week, Day, Year)
  - Ensures scrollbars appear above sticky resource columns (`z-20`) and event layers (`z-10`)
  - Fixes issue where horizontal scrollbar was invisible in Resource Calendar views

#### [v1.1.0](https://github.com/kcsujeet/ilamy-calendar/compare/v1.0.2...v1.1.0)

##### Features

- feat: add `renderEventForm` prop for custom event form support [`#24`](https://github.com/kcsujeet/ilamy-calendar/pull/24)
- feat: add `businessHours` prop for restricting calendar interactions [`#23`](https://github.com/kcsujeet/ilamy-calendar/pull/23)
- feat: add `timeFormat` prop to configure 12-hour or 24-hour time display [`#25`](https://github.com/kcsujeet/ilamy-calendar/pull/25) - Thanks [@git-ari](https://github.com/git-ari)!

##### Breaking Changes

- **BREAKING:** `onCellClick` callback signature changed from `(start, end) => void` to `(info: CellClickInfo) => void`. The new `CellClickInfo` type includes `{ start, end, resourceId }` for better extensibility and resource calendar support.
- **BREAKING:** `openEventForm` now accepts `Partial<CalendarEvent>` as argument instead of just a date string, enabling pre-populated event form fields.
- **BREAKING:** `ResourceCalendarEvent` type has been removed. `CalendarEvent` now includes `resourceId` and `resourceIds` properties directly.

##### Fixes

- fix: resolve stale current date issue [`#22`](https://github.com/kcsujeet/ilamy-calendar/pull/22) - Thanks [@WhiteLady1](https://github.com/WhiteLady1)!

#### [v1.0.2](https://github.com/kcsujeet/ilamy-calendar/compare/v1.0.1...v1.0.2)

##### Features

- feat: add initialDate prop [`0709260`](https://github.com/kcsujeet/ilamy-calendar/commit/0709260)
- feat: enhance drag-and-drop functionality for calendar events with all-day and timed event conversions [`85fe985`](https://github.com/kcsujeet/ilamy-calendar/commit/85fe985)

##### Fixes

- fix: update package versions and improve ScrollArea component props handling [`63988c2`](https://github.com/kcsujeet/ilamy-calendar/commit/63988c2)
- fix: correct week/month range calculation for firstDayOfWeek [`576d79e`](https://github.com/kcsujeet/ilamy-calendar/commit/576d79e)
- fix: add month state management to DatePicker for dropdown navigation

#### [v1.0.1](https://github.com/kcsujeet/ilamy-calendar/compare/v1.0.0...v1.0.1)

- fix: add data-testid to day view time cells, resolve CI failures and add type checking to pipeline [`#16`](https://github.com/kcsujeet/ilamy-calendar/pull/16)

### [v1.0.0](https://github.com/kcsujeet/ilamy-calendar/compare/v0.3.3...v1.0.0)

> 13 October 2025

- feat: add resource calendar [`#13`](https://github.com/kcsujeet/ilamy-calendar/pull/13)

#### [v0.3.3](https://github.com/kcsujeet/ilamy-calendar/compare/v0.3.2...v0.3.3)

- fix: capitalize weekday names in month header [`#11`](https://github.com/kcsujeet/ilamy-calendar/pull/11)

#### [v0.3.2](https://github.com/kcsujeet/ilamy-calendar/compare/0.3.1...v0.3.2)

> 12 September 2025

- fix: improve week view time indicator alignment [`a43a3c7`](https://github.com/kcsujeet/ilamy-calendar/commit/a43a3c7156a0fea8325bbd600a138d7f80306d60)
- feat: add translation support for 'all-day' label and week number in calendar views [`b787e0d`](https://github.com/kcsujeet/ilamy-calendar/commit/b787e0d22c88436f3ce14ee1a4fdfc0f017b9906)
- fix: update 'All-day' label to 'All day' for consistency in day view tests [`3566637`](https://github.com/kcsujeet/ilamy-calendar/commit/3566637f89f54e98fe54e94864caab93a2caef13)

#### [0.3.1](https://github.com/kcsujeet/ilamy-calendar/compare/v0.3.1...0.3.1)

> 20 August 2025

- feat: add translation keys for 'new' and 'export' actions in header component [`9faf464`](https://github.com/kcsujeet/ilamy-calendar/commit/9faf464931d3e735c1a653a390ce6e034a50ea88)
- chore: update changelog for v0.3.1 release [`5f2f70f`](https://github.com/kcsujeet/ilamy-calendar/commit/5f2f70f3084de1accf8224f452fdac5f99dbd639)

#### [v0.3.0](https://github.com/kcsujeet/ilamy-calendar/compare/v0.2.1...v0.3.0)

> 20 August 2025

- Feat/add support for translations [`#2`](https://github.com/kcsujeet/ilamy-calendar/pull/2)
- Feature/event continuation indicators and recurring event generation fix [`#1`](https://github.com/kcsujeet/ilamy-calendar/pull/1)
- feat(i18n): Implement internationalization support with translation objects and functions [`083a963`](https://github.com/kcsujeet/ilamy-calendar/commit/083a9638b16ea370e9e435a8c7d732ed4f233f9a)
- feat: add event handling callbacks for adding, updating, deleting events and date changes in CalendarProvider [`d415b48`](https://github.com/kcsujeet/ilamy-calendar/commit/d415b48b97239e2f3e9c092b5e746c91a8b53072)
- feat: improve recurring events and add visual continuation indicators [`1d4f95c`](https://github.com/kcsujeet/ilamy-calendar/commit/1d4f95cc7775ed4ded05c274b383bbfbf959d5c5)

#### [v0.2.1](https://github.com/kcsujeet/ilamy-calendar/compare/v0.2.0...v0.2.1)

> 4 August 2025

#### [v0.2.0](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.10...v0.2.0)

> 4 August 2025

- feat: add support for rrule based recurring events and add corresponding tests [`bc28261`](https://github.com/kcsujeet/ilamy-calendar/commit/bc28261a1010a520d7bcf789e236373cf69fc811)
- feat: add recurrence support [`440c11a`](https://github.com/kcsujeet/ilamy-calendar/commit/440c11ac2d739c5f12e61424e3113fc811bc0c7a)
- feat: use object rrule instead of string rrule for simplicity and remove originalStart and originalEnd [`649e5c1`](https://github.com/kcsujeet/ilamy-calendar/commit/649e5c1a1197cbbc86562beaf0df61a57957d3e1)

#### [v0.1.10](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.9...v0.1.10)

> 21 July 2025

- chore: update changelog and package.json for version 0.1.9 enhancements [`b55f8f7`](https://github.com/kcsujeet/ilamy-calendar/commit/b55f8f7459dfae1062d01568e7f5cdb10a69f663)
- feat: add type support for useIlamyCalendarConetxt hook [`d4ca380`](https://github.com/kcsujeet/ilamy-calendar/commit/d4ca380bd870fc9016fd02080faa661e7de0e838)
- Update README.md [`45ad45d`](https://github.com/kcsujeet/ilamy-calendar/commit/45ad45dbe9bb38725f042dca878d506524294d69)

#### [v0.1.9](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.8...v0.1.9)

> 21 July 2025

- feat: refactor openEventForm to accept only date parameter and implement handleOpenEventForm for event creation [`fa179f8`](https://github.com/kcsujeet/ilamy-calendar/commit/fa179f83b049f4c6084ed656c022066d44dcdee4)
- chore: update changelog for version 0.1.9 with fixes and enhancements [`e9b5a44`](https://github.com/kcsujeet/ilamy-calendar/commit/e9b5a445688b715584a10f5566c7771643ec8569)

#### [v0.1.8](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.7...v0.1.8)

> 21 July 2025

- feat: introduce IlamyCalendarEvent and update event normalization for improved type safety [`6050607`](https://github.com/kcsujeet/ilamy-calendar/commit/6050607030e7d76dbf92b958c2222fdcb964e7f4)

#### [v0.1.7](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.6...v0.1.7)

> 21 July 2025

- feat: enhance calendar event handling and update types for better type safety [`43fb0f2`](https://github.com/kcsujeet/ilamy-calendar/commit/43fb0f29800d549300a7ebed48a3da81fec25ac9)
- feat: remove support for cjs and enhance calendar component [`7bd0267`](https://github.com/kcsujeet/ilamy-calendar/commit/7bd02677f94fdfe5a6daf12d84c6128d4b005fdb)
- fix: ensure recurrence endDate is handled correctly in normalizeCalendarEvents [`1085903`](https://github.com/kcsujeet/ilamy-calendar/commit/1085903687a7cbddb371c7f0b42d51df30101ad5)

#### [v0.1.6](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.5...v0.1.6)

> 20 July 2025

- fix: set NODE_ENV to production in build script for consistency [`c8b8cd4`](https://github.com/kcsujeet/ilamy-calendar/commit/c8b8cd441bd2e215a549ac5eb584275b6ec26cc9)

#### [v0.1.5](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.4...v0.1.5)

> 20 July 2025

- fix: replace ScrollArea with a div for fixed height in MonthView component [`824a7db`](https://github.com/kcsujeet/ilamy-calendar/commit/824a7db4afcf22f83caa57e79263d5746894e8a9)
- fix: update homepage URL in README.md and package.json to reflect the correct domain [`029e44d`](https://github.com/kcsujeet/ilamy-calendar/commit/029e44d5403b7dd37c3d78239701732f0d2648e2)
- fix: update homepage URL in README.md and package.json to reflect the correct domain [`2d53499`](https://github.com/kcsujeet/ilamy-calendar/commit/2d534993629a61d7ee1519a0bfccf0c40257cf56)

#### [v0.1.4](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.3...v0.1.4)

> 20 July 2025

- refactor: rename stickyHeader to stickyViewHeader and update related props across components [`4fdd07f`](https://github.com/kcsujeet/ilamy-calendar/commit/4fdd07f5233a137ceff17857814748f3236b2476)
- feat: update dayjs imports to use custom configuration and enhance calendar components [`ed7594a`](https://github.com/kcsujeet/ilamy-calendar/commit/ed7594a7644e2e029052ea61ce04f8840120957f)
- chore: remove installation and quick start sections from README.md [`7b30637`](https://github.com/kcsujeet/ilamy-calendar/commit/7b306371d46b2abaeee8e73bccfe9d0359d231b9)

#### [v0.1.3](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.2...v0.1.3)

> 19 July 2025

- fix: update dayjs locale imports to include .js extension [`7cf557a`](https://github.com/kcsujeet/ilamy-calendar/commit/7cf557a7e0acc127494e37518003081e89e2a342)

#### [v0.1.2](https://github.com/kcsujeet/ilamy-calendar/compare/v0.1.1...v0.1.2)

> 19 July 2025

#### v0.1.1

> 19 July 2025

- feat: initialize project with Bun and React setup [`cfbff21`](https://github.com/kcsujeet/ilamy-calendar/commit/cfbff2174adec9a8e215b2a34b5091f0ca6c935c)
- refactor: standardize import statements and formatting across multiple files [`cc84462`](https://github.com/kcsujeet/ilamy-calendar/commit/cc8446237ea4ac6662666f63388f65537803d184)
- test: added tests for day, week, and month view components [`9552034`](https://github.com/kcsujeet/ilamy-calendar/commit/9552034c8b81fd1e9df04a7087acd39c09b88884)
