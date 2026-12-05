# ilamy Calendar

[![NPM Version](https://img.shields.io/npm/v/@ilamy/calendar?style=flat-square&color=black)](https://www.npmjs.com/package/@ilamy/calendar)
[![License](https://img.shields.io/npm/l/@ilamy/calendar?style=flat-square&color=black)](https://github.com/kcsujeet/ilamy-calendar/blob/main/LICENSE)
[![Build Status](https://img.shields.io/github/actions/workflow/status/kcsujeet/ilamy-calendar/ci.yml?branch=main&style=flat-square)](https://github.com/kcsujeet/ilamy-calendar/actions)

A framework-agnostic, **lightweight and pluggable** calendar library with a TC39 Temporal core, a layered CSS token contract (`@ilamy/calendar/styles.css`), and symmetric first-class adapters for **React 19, Vue 3.5+, Svelte 5, Solid 2.0, and Angular 22**. Works standalone out of the box with zero third-party UI, CSS, or drag-and-drop runtime packages, and auto-bridges Tailwind/shadcn CSS variables when present.

<div align="center">
  <img width="1159" height="698" alt="Screenshot 2026-07-12 at 2 44 36 PM" src="https://github.com/user-attachments/assets/316c6ad4-2965-4dc4-b779-88b0ac916669" />
  <p align="center"><i>Elegant month view with seamless event transitions</i></p>
</div>

---

## Support

ilamy Calendar is free and open source. If you'd like to support its development:

<a href="https://ko-fi.com/kcsujeet" target="_blank"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Buy me a coffee at ko-fi.com" style="height: 50px;" /></a>

---

## Features

- **Core Views & Resources**: Month, Week, Day, and Resource Timeline views (horizontal & vertical layouts, split-shift business hours, resource-aware availability).
- **Multi-Framework & Headless Architecture**: One headless core (`@ilamy/calendar`) with matching UI adapters for React, Vue, Svelte, Solid, and Angular, framework-agnostic plugins, and persistent region `slots` across every adapter.
- **Layered CSS, Zero Tailwind Required**: Import `@ilamy/calendar/styles.css` (`@layer ilamy.base, ilamy.theme`) in any CSS setup. Automatically bridges shadcn/ui variables (`--background`, `--primary`, `--border`, `--radius`, `.dark`) when present, with zero `@source` directive needed.
- **RFC 5545 Recurring Events & iCal**: Opt-in `@ilamy/calendar/plugins/recurrence` (RRULE expansion, EXDATE, overrides, Google Calendar-style scoped edits) and `@ilamy/calendar/plugins/ical` (`.ics` export with `VTIMEZONE` / `TZID`).
- **TC39 Temporal & Native `Intl` i18n**: Exact timezone and DST math using TC39 Temporal with zero external locale bundles. Any BCP 47 `locale` works natively, plus `translations` / `translator` for UI copy.
- **Drag, Drop & Resize**: Smooth event moving and edge resizing via a zero-dependency pointer engine across every framework, with business-hour constraints and `eventAllow` validation.

---

## Entry Points

| Entry Point | Purpose |
|---|---|
| `@ilamy/calendar` | Pure headless core (`createCalendarController`, Temporal helpers, layout engines, view-model builders, `defaultTranslations`, `createTranslator`, canonical domain, slot, and plugin types: `CalendarEvent`, `Resource`, `BusinessHours`, `Translations`, `CalendarPlugin`, `CalendarPluginView`, `HeaderSlotContext`, `SLOT_*`) — zero UI, framework, or CSS code |
| `@ilamy/calendar/react` | React 19 adapter (`IlamyCalendar`, `useIlamyCalendarContext`, `IlamyPlugin`, `PluginView`) supporting region `slots` / `slotProps` as well as React portal callbacks (`renderEvent`, `headerComponent`, `renderResource`, `renderEventForm`, `renderHour`, `renderCurrentTimeIndicator`, `onMoreEventsClick`) |
| `@ilamy/calendar/vue` | Vue 3.5+ adapter (`IlamyCalendar`, `useIlamyCalendar`, `createVueSlotMount`) with persistent scoped region `slots` |
| `@ilamy/calendar/svelte` | Svelte 5 adapter (`ilamyCalendar`, `ilamyCalendarAction`, `createIlamyCalendar`, `createSvelteSlotMount`, `mountIlamyCalendar`) |
| `@ilamy/calendar/solid` | Solid 2.0 adapter (`IlamyCalendar`, `createIlamyCalendar`, `createSolidSlotMount`, `mountSolidCalendar`) |
| `@ilamy/calendar/angular` | Angular 22 adapter (`registerIlamyCalendarElement`, `IlamyCalendarElement`, `createAngularCalendar`, `mountAngularCalendar`) |
| `@ilamy/calendar/styles.css` | Combined layered CSS (`@layer ilamy.base, ilamy.theme`) — covers grid, header, dialogs, popovers, inputs, selects, and checkboxes with zero Tailwind |
| `@ilamy/calendar/styles/base.css` | Structural layout only (`@layer ilamy.base`, zero visual chrome) |
| `@ilamy/calendar/styles/theme.css` | Visual theme tokens (`@layer ilamy.theme`, `--ilamy-*` CSS custom properties) |
| `@ilamy/calendar/plugins/*` | Opt-in framework-agnostic plugins working across React, Vue, Svelte, Solid, and Angular: `interaction`, `recurrence`, `agenda`, `year`, `ical` |
| `@ilamy/calendar/testing` | React test harness (`CalendarTestProvider`) |

---

## Installation

```bash
npm install @ilamy/calendar
# or
bun add @ilamy/calendar
# or
pnpm add @ilamy/calendar
```

`temporal-polyfill` and `preact` (internal rendering engine) are the **only** runtime dependencies — `@ilamy/calendar` ships with zero third-party UI component, styling, icon, date, or drag-and-drop libraries.

All other integrations are **optional peer dependencies** — install only what you use:

- **React UI**: `react`, `react-dom`
- **Other Frameworks**: `vue`, `svelte`, `solid-js`, `@angular/core`
- **Recurrence Plugin (`@ilamy/calendar/plugins/recurrence`)**: `rrule`
- **Optional Tailwind Integration**: `tailwindcss` (optional; `@ilamy/calendar/styles.css` renders standalone with zero Tailwind)

---

## Styling Systems (Framework-Agnostic)

All styling patterns work across React, Vue, Svelte, Solid, and Angular using the shared CSS layer contract, `--ilamy-*` CSS variables, `unstyled`, and `slotProps` — with zero library-specific runtime packages in `@ilamy/calendar`.

### Importing Styles (Pick One)

Import `@ilamy/calendar/styles.css` **once** at your app's root — it covers the grid, header, dialogs, popovers, inputs, selects, and checkboxes out of the box with **no Tailwind installation or `@source` directive**:

- **Standard JS/TS apps** (no Tailwind CSS) — import once in your root entry file (`src/main.tsx`, `src/main.ts`, `App.svelte`):

```ts
import '@ilamy/calendar/styles.css';
```

- **Tailwind CSS v4 apps** — import in your global CSS (`globals.css` / `index.css`) **before** `@import 'tailwindcss';` so Tailwind utilities sit in a higher cascade layer:

```css
@import '@ilamy/calendar/styles.css';
@import 'tailwindcss';
```

If your app defines shadcn/ui CSS variables (`--background`, `--foreground`, `--border`, `--primary`, `--muted`, `--radius`, or `.dark`), `--ilamy-*` tokens inherit them automatically — working seamlessly with Base UI, Radix, React Aria, shadcn-vue, shadcn-svelte, and plain CSS.

### Unstyled / Structural Layout Only (`@ilamy/calendar/styles/base.css`)

Import `@ilamy/calendar/styles/base.css` (structural layout only, `@layer ilamy.base`) and/or pass `unstyled` with `slotProps`, or target `[data-ilamy-slot="..."]` directly without `!important`. You can also import `@ilamy/calendar/styles/theme.css` separately for just the `@layer ilamy.theme` token defaults.

### StyleX (`--ilamy-*` Tokens + `slotProps`)

Pass StyleX variables (`--ilamy-*`) and `stylex.props(...)` output directly into `slotProps` across React, Vue, Svelte, Solid, or Angular with zero wrapper library:

```tsx
import * as stylex from '@stylexjs/stylex';
import type { CalendarSlotProps } from '@ilamy/calendar';
import { IlamyCalendar } from '@ilamy/calendar/react';

const styles = stylex.create({
  root: {
    '--ilamy-primary': '#2563eb',
    '--ilamy-radius': '8px',
  },
});

const slotProps: CalendarSlotProps = {
  root: stylex.props(styles.root),
};

export function StylexCalendar({ events }) {
  return <IlamyCalendar events={events} slotProps={slotProps} />;
}
```

### Material UI Tokens (`Theme` → `--ilamy-*` Variables)

Map a MUI `Theme` palette and shape into `--ilamy-*` CSS custom properties via `slotProps.root.style` — with **zero** `@mui/material` runtime components in `@ilamy/calendar`, usable across any styling system:

```tsx
import { useTheme } from '@mui/material/styles';
import { IlamyCalendar } from '@ilamy/calendar/react';

export function MuiCalendar({ events }) {
  const muiTheme = useTheme();
  return (
    <IlamyCalendar
      events={events}
      slotProps={{
        root: {
          style: {
            '--ilamy-background': muiTheme.palette.background.paper,
            '--ilamy-foreground': muiTheme.palette.text.primary,
            '--ilamy-primary': muiTheme.palette.primary.main,
            '--ilamy-border': muiTheme.palette.divider,
          },
        },
      }}
    />
  );
}
```

---

## Quick Start

### React 19

```tsx
import { IlamyCalendar } from '@ilamy/calendar/react';
import type { CalendarEvent } from '@ilamy/calendar';
// Ensure `@ilamy/calendar/styles.css` is imported once in your root entry or globals.css

const events: CalendarEvent[] = [
  {
    id: '1',
    title: 'Project Kickoff',
    start: '2026-05-01T10:00:00Z',
    end: '2026-05-01T11:30:00Z',
    backgroundColor: '#2563eb',
    color: '#ffffff',
  },
];

export function MyApp() {
  return (
    <div style={{ height: '700px' }}>
      <IlamyCalendar
        events={events}
        initialView="week"
        onEventClick={(event) => console.log('Clicked:', event)}
      />
    </div>
  );
}
```

### Multi-Framework & Headless Examples

<details>
<summary>Vue 3.5+ (<code>@ilamy/calendar/vue</code>)</summary>

```vue
<script setup lang="ts">
import { IlamyCalendar } from '@ilamy/calendar/vue';

const events = [
  {
    id: '1',
    title: 'Team Sync',
    start: '2026-05-01T10:00:00-05:00',
    end: '2026-05-01T11:00:00-05:00',
  },
];
</script>

<template>
  <div style="height: 600px">
    <IlamyCalendar :events="events" />
  </div>
</template>
```

</details>

<details>
<summary>Svelte 5 (<code>@ilamy/calendar/svelte</code>)</summary>

```svelte
<script lang="ts">
  import { ilamyCalendar } from '@ilamy/calendar/svelte';

  const events = [
    {
      id: '1',
      title: 'Team Sync',
      start: '2026-05-01T10:00:00-05:00',
      end: '2026-05-01T11:00:00-05:00',
    },
  ];
</script>

<div style="height: 600px" {@attach ilamyCalendar({ events })} />
```

</details>

<details>
<summary>Solid 2.0 (<code>@ilamy/calendar/solid</code>)</summary>

```tsx
import { IlamyCalendar } from '@ilamy/calendar/solid';

export function App() {
  return (
    <div style={{ height: '600px' }}>
      <IlamyCalendar
        events={[
          {
            id: '1',
            title: 'Team Sync',
            start: '2026-05-01T10:00:00-05:00',
            end: '2026-05-01T11:00:00-05:00',
          },
        ]}
      />
    </div>
  );
}
```

</details>

<details>
<summary>Angular 22 (<code>@ilamy/calendar/angular</code>)</summary>

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { registerIlamyCalendarElement } from '@ilamy/calendar/angular';

registerIlamyCalendarElement();

@Component({
  selector: 'app-calendar',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<ilamy-calendar style="height: 600px" [events]="events"></ilamy-calendar>`,
})
export class CalendarComponent {
  events = [
    {
      id: '1',
      title: 'Team Sync',
      start: '2026-05-01T10:00:00-05:00',
      end: '2026-05-01T11:00:00-05:00',
    },
  ];
}
```

</details>

<details>
<summary>Headless Core (<code>@ilamy/calendar</code>)</summary>

```ts
// Framework-agnostic headless controller & view-models
import { createCalendarController, buildMonthViewModel } from '@ilamy/calendar';

const controller = createCalendarController({
  initialView: 'month',
  timezone: 'America/New_York',
});
```

</details>

---

## Custom UI & Portals / Slots

`@ilamy/calendar` ships **zero UI-library wrappers** (`@radix-ui/*`, `@mui/material`, etc.) — every framework wraps the same accessible DOM renderer styled via `--ilamy-*` CSS tokens by default.

Design systems (**shadcn/ui with Base UI or Radix, React Aria, MUI, Vuetify, Bits UI**, or your own components) plug in cleanly through `--ilamy-*` CSS token mapping, `slotProps`, and whole-region `slots` (`header`, `event`, `resource`, `eventForm`, `moreEventsDialog`, `recurrenceScopeDialog`) — plus React portal render props (`renderEventForm`, `headerComponent`, `renderEvent`, `renderResource`, `onMoreEventsClick`):

- **React (`@ilamy/calendar/react`)**: Region `slots` (`header`, `event`, `resource`, `eventForm`, `moreEventsDialog`, `recurrenceScopeDialog`) and React portal callbacks (`renderEventForm`, `headerComponent`, `renderEvent`, `renderResource`, `onMoreEventsClick`) mount into persistent DOM hosts via `ReactDOM.createPortal` and stay synced with `useIlamyCalendarContext()`
- **Vue (`@ilamy/calendar/vue`)**: Persistent scoped slots (`#header`, `#event`, `#resource`, `#event-form`, `#more-events-dialog`, `#recurrence-scope-dialog`)
- **Svelte / Solid / Angular**: Persistent region `slots` via `createSvelteSlotMount` / `createSolidSlotMount` or imperative `SlotMount` objects

```tsx
import type { EventFormSlotContext } from '@ilamy/calendar';
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction';
import { IlamyCalendar } from '@ilamy/calendar/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function CustomEventForm({ open, event, onClose }: EventFormSlotContext) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{event ? 'Edit Event' : 'New Event'}</DialogTitle>
        </DialogHeader>
        {/* Render your own Base UI, Radix, React Aria, or MUI form controls */}
        <Input defaultValue={event?.title ?? ''} />
        <Button onClick={onClose}>Close</Button>
      </DialogContent>
    </Dialog>
  );
}

const plugins = [interactionPlugin({ dragToCreate: true })];

export function ShadcnCalendar({ events }) {
  return (
    <IlamyCalendar
      events={events}
      plugins={plugins}
      slots={{
        eventForm: (ctx) => <CustomEventForm {...ctx} />,
        event: ({ event }) => <strong>{event.title}</strong>,
      }}
    />
  );
}
```

---

## Plugins

The core ships **no plugins**. Every plugin is a **framework-agnostic plugin** — define your `plugins` array once outside your component (callbacks live on `<IlamyCalendar />` specifically so `plugins` stays pure with a stable reference) and pass it in **React, Vue, Svelte, Solid, or Angular**:

```tsx
// React (the same `plugins` array works identically in Vue, Svelte, Solid, and Angular)
import { IlamyCalendar } from '@ilamy/calendar/react';
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction';
import { recurrencePlugin } from '@ilamy/calendar/plugins/recurrence';
import { agendaPlugin } from '@ilamy/calendar/plugins/agenda';
import { yearPlugin } from '@ilamy/calendar/plugins/year';
import { icalPlugin } from '@ilamy/calendar/plugins/ical';

const plugins = [
  interactionPlugin({ dragToCreate: true }),
  recurrencePlugin(),
  agendaPlugin({ window: 'week' }),
  yearPlugin(),
  icalPlugin(),
];

export function App({ events }) {
  return <IlamyCalendar events={events} plugins={plugins} />;
}
```

- **`@ilamy/calendar/plugins/interaction`** — opt-in drag-and-drop, event resizing (`resizableEvents: 'none' | 'start' | 'end' | 'both'`), drag-to-create (`dragToCreate`), and `snapDuration`.
- **`@ilamy/calendar/plugins/recurrence`** — RFC 5545 recurring-event expansion and scoped edit/delete. Augments `CalendarEvent` with `rrule`, `recurrenceId`, and `exdates`.
- **`@ilamy/calendar/plugins/agenda`** — an agenda (upcoming-events list) view scoped to a `window`.
- **`@ilamy/calendar/plugins/year`** — 12-month year overview grid.
- **`@ilamy/calendar/plugins/ical`** — RFC 5545 `.ics` export with `VTIMEZONE` & `TZID` support.

---

## Examples

Explore the [examples directory](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples) for complete implementation patterns across frameworks, CSS strategies, and component libraries:

- [Vite + React 19](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/vite) — Plain CSS, Unstyled, Tailwind + Radix/Base UI, StyleX + Radix, and MUI.
- [Next.js App Router](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/nextjs) — Dedicated App Router routes for Plain CSS, Unstyled, Tailwind + Radix/Base UI, and MUI.
- [Astro 7](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/astro) — `client:only="react"` pages for Plain CSS, Unstyled, Tailwind + Radix/Base UI, and MUI.
- [Vue 3.5](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/vue) — Plain CSS, Unstyled, and Tailwind + Reka UI scoped slots.
- [Svelte 5](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/svelte) — Plain CSS, Unstyled, and Tailwind + Bits UI slots.
- [Solid 2.0](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/solid) — Plain CSS, Unstyled, and Tailwind + Solid slot components.
- [Angular 22](https://github.com/kcsujeet/ilamy-calendar/tree/main/examples/angular) — Standalone zoneless `<ilamy-calendar>` with Plain CSS, Unstyled, and Tailwind + custom `SlotMount`.

---

## Documentation

For comprehensive guides, API references, and interactive demos, visit [ilamy.dev](https://ilamy.dev).

---

## License

MIT © [Sujeet Kc](https://github.com/kcsujeet)
