# v4 Audit Fixes & API Simplification Plan

**Branch:** `roadmap/4.0` (do NOT commit directly to `main`; do NOT commit or push without explicit user approval).
**Base commit:** `d9de1bb7` (`roadmap/4.0`).
**Source:** Read-only v3 (`main`) vs v4 (`roadmap/4.0`) audit + user-approved product decisions from 2026-12-06 through 2026-12-10.

## Non-Negotiable Rules for This Session

1. Read `AGENTS.md` and `docs/` before editing code.
2. **NEVER** start or stop dev servers (`:4100` demo and `:4200` website are managed externally).
3. **NEVER** commit or push without explicit user permission. Stop after verification for user QA.
4. **TDD mandatory:** write failing unit and/or Playwright E2E tests before implementing each fix.
5. **No silent behavior/API changes:** every item below was explicitly approved by the owner; ask before altering anything outside this list.
6. Keep code dead simple (no duplicate ways of doing the same thing).
7. Update `docs/logs/YYYY-MM-DD.md` (max 10 log files in `docs/logs/`) before reporting completion.

---

## Locked-In Owner Decisions (Approved)

1. **A1 (`onEventClick` & `onCellClick`)**: Revert to v3 — passing `onEventClick` or `onCellClick` suppresses the built-in event form dialog (matching `onMoreEventsClick` and `onRangeSelect`). Restore `api.onEventClick(event)` fallback to open the edit dialog when no `onEventClick` prop is passed. In non-React adapters (Vue `@event-click` / Angular `(eventClick)`), only treat a callback as attached when the consumer actually passed a handler/listener, not unconditionally via a bridged wrapper.
2. **A6 (`BusinessHours` omitted `daysOfWeek`)**: Revert to v3 — omitting `daysOfWeek` applies to **all 7 days** in both single-object and array forms (no Western Mon–Fri assumption).
3. **A7 + Styling API Cleanup ("One Clean Way")**:
   - Remove redundant v3 class props: `classesOverride`, `headerClassName`, `viewHeaderClassName`.
   - Keep only `slotProps` (add a `viewHeader` / `gridHeader` slot if not already exposed so nothing loses capability), `className` (root shortcut), `unstyled`, and `getCellClassName` (per-cell dynamic classes).
   - Non-business hour styling uses `slotProps.cellNonBusiness`; disabled cells use `slotProps.cellDisabled`.
4. **A12 + Business Hours Enforcement Cleanup**:
   - Keep `disableCellClick` and `disableEventClick` granular and literal (revert A12: `disableCellClick` only disables clicking empty cells; it does **not** hide the header `+ New` button or block `dragToCreate`).
   - Replace `eventConstraint` and `selectConstraint` with a single self-documenting boolean: **`disableNonBusinessHours?: boolean`** (default `false`; companion to `hideNonBusinessHours`). When `true`, blocks creating, moving, resizing, and form-editing events outside `businessHours`.
5. **A13 (Month outside-month padding days)**: Keep v4 default (lightly shaded + clickable/droppable, matching FullCalendar & Google Calendar) and add **`isOutsideMonth?: boolean`** to `CellInfo` so consumers can disable them via `isCellDisabled={(cell) => Boolean(cell.isOutsideMonth)}` or style them via `getCellClassName`.
6. **B-D1 (`theme` prop)**: Add **`theme?: 'light' | 'dark' | 'system'`**. When omitted, default to **light** (ignore OS `prefers-color-scheme: dark` on light-only sites, while still bridging `.dark` CSS vars on Tailwind/shadcn pages). Explicit `theme="light"` forces light even inside `.dark`; `theme="dark"` forces dark; `theme="system"` follows OS `prefers-color-scheme`.
7. **B-D2 (Event Form Color Picker)**: Restore v3's **14 preset color swatches + custom native `<input type="color">` / hex input** in `event-form-dialog.tsx`. Keep saving **hex** colors (`{ backgroundColor, color }`) and document the format change in `migration-to-v4.mdx`.
8. **B-D3 (Current-hour highlight)**: Keep v4 `--ilamy-primary` token (`10%` tint + primary text).
9. **C-D1 (Plugin/slot types)**: Keep v4 framework-agnostic `IlamyPlugin`, `PluginView`, `EventFormSlotContext`, `PluginEventFormContext`, `PluginMutationScopeContext`; document all removed/renamed/rewritten types in `migration-to-v4.mdx`.
10. **C-D2 (Cross-framework direct props)**: **Direct props everywhere** across React, Vue, Svelte, Solid, and Angular. Remove the duplicate `:options` bag prop on Vue `<IlamyCalendar>` and `[options]` bag prop on Angular `<ilamy-calendar>`. Wire all missing Vue props (`className` instead of `calendarClass`, `on*` callbacks / emits), generate all Angular `<ilamy-calendar>` property getters/setters from one shared option-key list, and add `controller` to React `IlamyCalendarProps`.
11. **C-D3 (1) (`slots` only)**: Consolidate custom UI regions onto **`slots`** across all 5 frameworks. Add `hour` and `currentTimeIndicator` to `slots` (`event`, `header`, `resource`, `eventForm`, `moreEventsDialog`, `recurrenceScopeDialog`, `hour`, `currentTimeIndicator`), and remove `renderEvent`, `headerComponent`, `renderResource`, `renderEventForm`, `renderHour`, `renderCurrentTimeIndicator` (and `LegacyRenderHost` if unused). Ensure React's slot bridge reads inline slot functions through a ref so inline arrow functions in `slots` update in place without unmounting or losing focus.
12. **C-D3 (2) (`translations` only)**: Merge `translator` into `translations` (`translations?: Partial<Translations> | Record<string, string> | TranslatorFunction`) and drop `translator`.
13. **C-D4 (Minor v4 defaults)**: Keep v4 resolved IANA `timezone` string (never `undefined` on `api.timezone` / `EventsFetchInfo.timezone`) and keep `resources` fetcher respecting `lazyFetching`. Document both in `migration-to-v4.mdx` / `calendar.mdx`.
14. **Plugin callbacks**: Keep `onRangeSelect` (and `eventAllow`, `onEventUpdate`, etc.) on `<IlamyCalendar>` (matching FullCalendar and avoiding stateful plugin recreation). Optionally emit a dev warning if `onRangeSelect` is passed without `interactionPlugin({ dragToCreate: true })`.

---

## Phased Execution Plan

### Phase 1 — Core Runtime, Controller & Renderer View Bug Fixes
Fix all verified bugs (zero breaking prop renames yet, keeping diff clean and bisect-friendly):

1. **A1 (`onEventClick` / `onCellClick` dialog suppression)**:
   - `packages/calendar/src/lib/renderer/app/calendar-app.tsx` (`onEventClick`), `event-bar.tsx`, `more-events-dialog.tsx`, `agenda-view.tsx`, `month-grid-cells.tsx`, `time-grid-view.tsx`, `resource-horizontal-grid.tsx`: only open built-in edit/create dialog when `options.onEventClick` / `options.onCellClick` is NOT provided.
   - `packages/calendar/src/features/adapters/react/calendar-context.tsx`: `api.onEventClick(event)` calls `opts.onEventClick(event)` if provided, else opens the edit dialog via mounted handle.
2. **A3 (`setView` fires `onDateChange`)**:
   - `packages/calendar/src/lib/controller/core-calendar-controller.ts`: fire `callbacks.onDateChange?.(iso, visibleRange)` whenever `setView(newView, date?)` changes view or date (matching `calendar.mdx#L164` and v3).
3. **A4 (System-zone initial event normalization)**:
   - `packages/calendar/src/features/adapters/react/ilamy-calendar.tsx` and `packages/calendar/src/lib/renderer/app/mount-calendar.tsx`: replace `timezone ?? 'UTC'` with `resolveZone(timezone)` so omitted `timezone` anchors offset-less initial events in local system zone.
4. **A5 (Clear removed props on re-render in React & Svelte)**:
   - `packages/calendar/src/features/adapters/react/ilamy-calendar.tsx` and `packages/calendar/src/features/adapters/svelte/index.ts`: track previous applied keys and apply `buildReplacedOptionsPatch(prevKeys, next)` before calling `mounted.update(patch)` (matching Vue/Solid/Angular).
5. **A6 (`BusinessHours` omitted `daysOfWeek` = all 7 days)**:
   - `packages/calendar/src/utils/core-business-hours.utils.ts`: when `config.daysOfWeek` is omitted in single-object OR array form, match all 7 days (`ALL_WEEK_DAYS`) instead of Mon–Fri / skipping.
6. **A8 (Multi-resource `resourceIds` DnD)**:
   - `packages/calendar/src/lib/renderer/app/calendar-app.tsx` (`onMoveCommit`): wire `getResourceUpdates` from `event-placement.utils.ts` so dragging a cross-resource event updates `resourceIds` rather than overwriting `resourceId`.
7. **A9 (`api.updateEvent` / `deleteEvent` direct row mutation)**:
   - `packages/calendar/src/lib/renderer/app/mount-calendar.tsx`: `updateEvent(id, updates)` and `deleteEvent(id)` mutate the stored event row by `id` directly (matching v3); keep `applyScopedEdit` / `applyScopedDelete` for scoped recurring mutations.
8. **A10 (`api.getEventsForDateRange` range expansion)**:
   - `packages/calendar/src/features/adapters/react/calendar-context.tsx` (and controller/mounted snapshot helper): expand stored events via `pluginRuntime.transformEvents(rawEvents, { start, end })` for the requested range instead of filtering current-view `visibleEvents`.
9. **A11 (`onEventsChange` payload & selective `revert()`)**:
   - `packages/calendar/src/lib/renderer/app/mount-calendar.tsx`:
     - `change.event` on plain update = pre-update event (matching v3 / `docs/event-change-callback-design.md`).
     - `change.scope` = `undefined` for non-managed/plain events (only set `'this' | 'following' | 'all'` for scoped recurring mutations).
     - `change.revert()` selectively undoes only this action's `added`/`updated`/`deleted` rows instead of replacing the entire stored array with `prev`.
10. **A12 (`disableCellClick` literal)**:
    - `packages/calendar/src/lib/renderer/features/header/calendar-header.tsx`: always render `+ New` button regardless of `disableCellClick`.
    - `packages/calendar/src/utils/core-business-hours.utils.ts`: `disableCellClick` does not block `dragToCreate` range selection.
11. **A14 (`CalendarTestProvider` real runtime)**:
    - `packages/calendar/src/features/adapters/react/testing/index.tsx`: mount/wire real controller + plugin runtime + dialog/callback state instead of `getMounted: () => undefined` no-ops.
12. **C1/C2 (View omissions & controller/adapter bugs)**:
    - `packages/calendar/src/lib/renderer/features/views/time-grid-view.tsx`:
      - Call `options.getCellClassName` in `DailyResourceDayCell` and `TimeGridAllDayRow`.
      - Apply `isCellDisabled` + `slotProps.cell*` (`data-disabled`, `data-non-business`) visually in `TimeGridAllDayRow`.
      - Honor `options.dayHeaderFormat` in `VerticalResourceDayGrid`.
      - Pass accurate `segment` (`{ isStart, isEnd }`) in `VerticalResourceDayColumn`.
    - `packages/calendar/src/lib/renderer/features/views/resource-horizontal-grid.tsx`: apply `buildSlotProps(options.slotProps, 'nowIndicator', ...)` in `HorizontalNowLine`.
    - `packages/calendar/src/lib/renderer/app/mount-calendar.tsx`: handle simultaneous `initialView` + `initialDate` change in one `update()` (don't drop `initialDate` with `else if`).
    - `packages/calendar/src/features/adapters/react/calendar-context.tsx`: `hasResourceAxis` checks `typeof options.resources === 'function' || state.resources.length > 0`.
    - `packages/calendar/src/lib/controller/core-calendar-controller.ts`: `setCurrentDate` & `selectDate` call `skipHiddenDays` in `day` view; restore default `locale` to `'en'` (matching `calendar.mdx#L105`).
    - `packages/calendar/src/lib/renderer/utils/prop-warnings.utils.ts`: restore dev warning when `orientation` is set without `resources` (and add dev warning when `onRangeSelect` is set without `interactionPlugin({ dragToCreate: true })`).
    - Vue & Angular `setView(view, date?)`: forward optional 2nd `date` argument; add `selectDate` to Angular Custom Element.

**Phase 1 Verification:** `bun run check:fix && bun run ci` + Playwright demo suite (`cd apps/e2e && E2E_PORT=4205 E2E_DEMO_PORT=4100 bunx playwright test --project=demo`).

---

### Phase 2 — v4 API Simplifications ("One Clean Way") & Cross-Framework Direct-Prop Parity

1. **Styling props cleanup**:
   - Remove `classesOverride`, `CalendarClassesOverride`, `headerClassName`, `viewHeaderClassName` from `packages/calendar/src/types/`, `index.ts`, `renderer/`, and all 5 adapters.
   - Ensure `slotProps` includes `gridHeader` (or `viewHeader`) for view headers alongside `header`, `cellDisabled`, `cellNonBusiness`, etc.
2. **Unified `slots` (remove legacy `render*` / `headerComponent`)**:
   - Add `hour` (`HourSlotContext`: `{ date: IsoDateString; timezone: string; locale: string }`) and `currentTimeIndicator` (`CurrentTimeIndicatorSlotContext` = `RenderCurrentTimeIndicatorProps`) to `CalendarSlots` / `ReactCalendarSlots` / `SlotName`.
   - Wire `slots.currentTimeIndicator` in `TimeGridView`, `ResourceHorizontalGrid`, AND `AgendaView` (`PluginViewContext`).
   - Wire `slots.hour` in `TimeGridView` and `ResourceHourlyHeader`.
   - Remove `renderEvent`, `headerComponent`, `renderResource`, `renderEventForm`, `renderHour`, `renderCurrentTimeIndicator`, `EventFormProps`, and `LegacyRenderHost` (once unused).
   - Update React's `useResolvedReactSlots` to keep stable `SlotMount` wrappers keyed by slot name reading latest slot renderer via ref, so inline functions (`slots={{ event: (ctx) => ... }}`) never unmount on re-render.
3. **Merge `translator` into `translations`**:
   - Widen `translations?: Partial<Translations> | Record<string, string> | TranslatorFunction`; remove `translator` prop from types, controller, renderer, and all 5 adapters.
4. **Replace `eventConstraint` + `selectConstraint` with `disableNonBusinessHours?: boolean`**:
   - Remove `eventConstraint`, `selectConstraint`, `CalendarConstraint`.
   - Wire `disableNonBusinessHours?: boolean` across `core-business-hours.utils.ts`, `interaction` plugin (`calendar-pointer-engine.ts`, `event-placement.utils.ts`), `event-form-dialog.tsx`, and all views/adapters.
5. **Add `isOutsideMonth?: boolean` to `CellInfo`**:
   - Populate `isOutsideMonth` on month-view `CellInfo` passed to `isCellDisabled`, `getCellClassName`, `onCellClick`.
6. **Add `theme?: 'light' | 'dark' | 'system'`**:
   - Forward `theme` across `DomCalendarOptions` and all 5 adapters.
   - Emit `data-theme="light" | "dark" | "system"` (or `data-color-scheme`) on `[data-ilamy-root]`; default omitted `theme` to light (no OS dark takeover on light-only sites, while still bridging `.dark` vars on Tailwind/shadcn pages).
7. **Direct-prop parity across all 5 adapters**:
   - **React**: Add `controller?: HeadlessCalendarController` to `IlamyCalendarProps`.
   - **Vue**: Support ALL `DomCalendarOptions` as direct props (use `className`, remove `calendarClass`, remove duplicate `:options` bag prop); wire `on*` callbacks cleanly alongside emits without breaking A1 dialog suppression.
   - **Angular**: Generate all property getters/setters on `IlamyCalendarElement` from one shared `DOM_CALENDAR_OPTION_KEYS` list; remove duplicate `[options]` bag prop; ensure CustomEvents don't falsely suppress built-in dialogs unless an actual handler is passed.
   - **Solid**: Include `controller: props.controller` in `<IlamyCalendar>` `readSnapshot()`.
   - **Svelte**: Confirm full direct-prop parity + `buildReplacedOptionsPatch`.
8. **Update `@ilamy/playground`, `apps/demo`, and `apps/e2e`**:
   - Update `FrameworkCalendarHost` (Vue `h(IlamyCalendar, opts)`, Angular `Object.assign(el, opts)`), `calendar-display*`, `theme-panel.tsx`, `schedule-panel.tsx`, `code-snippet.utils.ts`, and E2E specs (`demo-defaults.spec.ts`, `custom-render-props-parity.spec.ts`, `playground-axes.spec.ts`, etc.) to use the new clean API (`slots`, `slotProps`, `disableNonBusinessHours`, `theme`, `translations`).

**Phase 2 Verification:** `bun run check:fix && bun run ci` + `bunx fallow@3.20.0 audit --changed-since main --gate new-only --no-cache` + full Playwright demo suite (`--project=demo`).

---

### Phase 3 — Styling Fixes, 14-Swatch Event Form Color Picker & Docs

1. **`event-color.utils.ts` fixes (B1)**:
   - Include Tailwind `400`/`500` dark-ish shades (or default omitted `color` on Tailwind `bg-*` to `#ffffff` unless light `50-300` / `white`), keep default `#3b82f6` background when only `color` (Tailwind or CSS) is passed, default non-hex CSS `backgroundColor` without `color` to `#ffffff` (matching v3), and detect Tailwind classes even when prefixed with variants like `dark:bg-blue-900`.
2. **Typography, dimensions & dark-mode CSS fixes (B2 & B3)**:
   - `event-bar.tsx` + `theme.css`: emit `[data-ilamy-part='event-title']` span so event titles render `font-weight: 600` (not `500`).
   - `base.css`: add `overflow: hidden; text-overflow: ellipsis;` on compact vertical event labels; fix `all-day-row` `min-height: 3rem` conflict and restore `24px` bar height / `1px` gap defaults in `time-grid-view.tsx`.
   - `more-events-dialog.tsx`: honor `options.eventHeight ?? 24`.
   - `time-grid-view.tsx` + `theme.css`: emit `data-today="true"` and primary tint on Day view banner when today; keep Week view non-today day numbers in `--ilamy-foreground`.
   - `base.css` + `theme.css`: separate `--ilamy-muted-dark` from `--ilamy-border-dark` (e.g. `#27272a` vs `#3f3f46` or `rgba(255,255,255,0.12)`) so borders never vanish on disabled/muted surfaces; fix `.dark [data-ilamy-root]` fallback outside `@supports (color: light-dark(...))`; restore dashed sub-hour slot dividers with `[data-slot-divider="true"]` attribute (matching `calendar.mdx#L117`).
   - Update `base.css` / `theme.css` for the `theme` prop (`light` default, `.dark` bridging, explicit `light` override, `dark`, and `system` OS media query).
3. **Restore 14 swatches + custom color/hex picker in Event Form (B-D2)**:
   - `packages/calendar/src/lib/renderer/features/dialogs/event-form-dialog.tsx`: restore all 14 preset hex swatches (Blue, Green, Purple, Red, Yellow, Pink, Indigo, Amber, Emerald, Sky, Violet, Rose, Teal, Orange) plus native `<input type="color">` and hex text input, saving `{ backgroundColor, color }` hex pairs with automatic readable foreground color.
4. **Update documentation (`apps/website/src/content/docs/`)**:
   - `help/migration-to-v4.mdx`: document every single v4 breaking/default change cleanly (`slots` replacing `render*`/`headerComponent`, `slotProps` replacing `classesOverride`/`headerClassName`/`viewHeaderClassName`, `translations` merging `translator`, `disableNonBusinessHours`, `theme`, `CellInfo.isOutsideMonth`, rewritten plugin/slot types, hex Event Form colors, resolved `timezone`, `lazyFetching` for `resources`, Tailwind v3 bare HSL note).
   - Update `components/calendar.mdx`, `components/resource-calendar.mdx`, `components/use-ilamy-calendar-context.mdx`, `customization/components.mdx`, `customization/styling.mdx`, `features/internationalization.mdx`, and `frameworks/{react,vue,svelte,solid,angular}.mdx` so zero docs reference removed props or stale defaults.
5. **Final Verification Gate**:
   - `bun run check:fix && bun run ci`
   - `bunx fallow@3.20.0 audit --changed-since main --gate new-only --no-cache`
   - `NODE_ENV=test bun run --filter '@ilamy/website' build`
   - `cd apps/e2e && E2E_PORT=4205 E2E_DEMO_PORT=4100 bunx playwright test --project=demo`
   - Update `docs/logs/YYYY-MM-DD.md` (pruning oldest if > 10 files).
   - STOP without committing or pushing; report results and how to QA on `http://localhost:4200/demo`.
