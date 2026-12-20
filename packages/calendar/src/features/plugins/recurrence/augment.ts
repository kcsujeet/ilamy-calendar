import '@ilamy/calendar'
import type { RRuleOptions } from './recurrence.types'

// The augmentation targets `@ilamy/calendar`, the package whose runtime exposes
// events (e.g. `useIlamyCalendarContext().rawEvents`). Declaration merging is
// scoped to this plugin's compilation, so keeping `@ilamy/calendar` external in
// the plugin build ensures every CalendarEvent (imported here AND returned by
// the calendar runtime) shares the same interface and gains
// `rrule`/`recurrenceId`/`exdates` rather than splitting across a bundled copy.
declare module '@ilamy/calendar' {
	interface CalendarEvent {
		rrule?: RRuleOptions
		recurrenceId?: string
		exdates?: string[]
	}
}

/**
 * Marker re-exported by the recurrence entry so the declaration bundler keeps
 * this module — and therefore the `declare module '@ilamy/calendar'`
 * augmentation above — in the emitted `index.d.ts`. A side-effect-only
 * `import './augment'` is otherwise tree-shaken from the type bundle, which
 * would strip `rrule`/`recurrenceId`/`exdates` from the public `CalendarEvent`.
 */
export type RecurrenceAugmentation = RRuleOptions
