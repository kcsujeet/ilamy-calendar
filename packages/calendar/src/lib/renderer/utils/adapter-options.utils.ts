import type { DomCalendarOptions } from '@/types/renderer.types'

/**
 * All non-emitted `DomCalendarOptions` keys forwarded as direct props
 * across framework adapters (excludes the 9 `on*` events emitted separately in Vue).
 */
export const DOM_CALENDAR_NON_EVENT_KEYS = [
	'controller',
	'plugins',
	'events',
	'lazyFetching',
	'loading',
	'onEventsError',
	'resources',
	'refetchResourcesOnNavigate',
	'resourcesSet',
	'onResourcesError',
	'initialView',
	'initialDate',
	'views',
	'firstDayOfWeek',
	'hiddenDays',
	'weekends',
	'timezone',
	'locale',
	'translations',
	'timeFormat',
	'slotHeaderFormat',
	'eventTimeFormat',
	'dayHeaderFormat',
	'titleFormat',
	'dayMaxEvents',
	'eventHeight',
	'verticalEventMinHeight',
	'eventSpacing',
	'slotDuration',
	'slotMinTime',
	'slotMaxTime',
	'scrollTime',
	'scrollToNow',
	'allDaySlot',
	'businessHours',
	'hideNonBusinessHours',
	'disableNonBusinessHours',
	'nowIndicator',
	'displayEventTime',
	'displayEventEnd',
	'weekNumbers',
	'weekNumberCalculation',
	'orientation',
	'weekViewGranularity',
	'stickyViewHeader',
	'disableCellClick',
	'disableEventClick',
	'unstyled',
	'theme',
	'slotProps',
	'slots',
	'className',
	'eventAllow',
	'isCellDisabled',
	'getCellClassName',
	'onMoreEventsClick',
] as const satisfies ReadonlyArray<keyof DomCalendarOptions>

/** All 9 DOM interaction / lifecycle callback keys on `DomCalendarOptions`. */
const DOM_CALENDAR_EVENT_CALLBACK_KEYS = [
	'onEventAdd',
	'onEventUpdate',
	'onEventDelete',
	'onEventsChange',
	'onEventClick',
	'onCellClick',
	'onRangeSelect',
	'onViewChange',
	'onDateChange',
] as const satisfies ReadonlyArray<keyof DomCalendarOptions>

/** Canonical full list of `DomCalendarOptions` keys for direct-prop adapters. */
export const DOM_CALENDAR_OPTION_KEYS = [
	...DOM_CALENDAR_NON_EVENT_KEYS,
	...DOM_CALENDAR_EVENT_CALLBACK_KEYS,
] as const satisfies ReadonlyArray<keyof DomCalendarOptions>

/**
 * Builds an update patch from `next` that explicitly sets any key present in
 * `prevKeys` but absent from `next` to `undefined`, so `mountCalendar.update`
 * clears removed callbacks, slots, or options cleanly.
 */
export const buildReplacedOptionsPatch = <T extends object>(
	prevKeys: Iterable<string>,
	next: T
): Partial<T> => {
	const patch = { ...next } as Record<string, unknown>
	for (const key of prevKeys) {
		if (!(key in patch)) {
			patch[key] = undefined
		}
	}
	return patch as Partial<T>
}

/** Shallowly compares two plain option records using `Object.is` per key. */
export const shallowEqualOptions = <T extends object>(a: T, b: T): boolean => {
	const aKeys = Object.keys(a) as Array<keyof T>
	const bKeys = Object.keys(b) as Array<keyof T>
	if (aKeys.length !== bKeys.length) return false
	for (const key of aKeys) {
		if (!Object.is(a[key], b[key])) return false
	}
	return true
}
