import type { PropType } from 'vue'
import type { DomCalendarOptions, SlotName } from '@/'
import { DOM_CALENDAR_NON_EVENT_KEYS } from '@/lib/renderer/constants/renderer.constants'

export const VUE_CALENDAR_PROPS = {
	controller: {
		type: Object as PropType<DomCalendarOptions['controller']>,
		default: undefined,
	},
	plugins: {
		type: Array as PropType<DomCalendarOptions['plugins']>,
		default: undefined,
	},
	events: {
		type: [Array, Function] as PropType<DomCalendarOptions['events']>,
		default: undefined,
	},
	loading: {
		type: Function as PropType<DomCalendarOptions['loading']>,
		default: undefined,
	},
	onEventsError: {
		type: Function as PropType<DomCalendarOptions['onEventsError']>,
		default: undefined,
	},
	resources: {
		type: [Array, Function] as PropType<DomCalendarOptions['resources']>,
		default: undefined,
	},
	refetchResourcesOnNavigate: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	resourcesSet: {
		type: Function as PropType<DomCalendarOptions['resourcesSet']>,
		default: undefined,
	},
	onResourcesError: {
		type: Function as PropType<DomCalendarOptions['onResourcesError']>,
		default: undefined,
	},
	initialView: {
		type: String as PropType<DomCalendarOptions['initialView']>,
		default: undefined,
	},
	initialDate: {
		type: [String, Date, Object] as PropType<DomCalendarOptions['initialDate']>,
		default: undefined,
	},
	views: {
		type: Array as PropType<DomCalendarOptions['views']>,
		default: undefined,
	},
	firstDayOfWeek: {
		type: String as PropType<DomCalendarOptions['firstDayOfWeek']>,
		default: undefined,
	},
	hiddenDays: {
		type: Array as PropType<DomCalendarOptions['hiddenDays']>,
		default: undefined,
	},
	weekends: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	timezone: { type: String, default: undefined },
	locale: { type: String, default: undefined },
	timeFormat: {
		type: String as PropType<DomCalendarOptions['timeFormat']>,
		default: undefined,
	},
	dayMaxEvents: { type: Number, default: undefined },
	eventHeight: { type: Number, default: undefined },
	verticalEventMinHeight: { type: Number, default: undefined },
	eventSpacing: { type: Number, default: undefined },
	slotDuration: {
		type: Number as PropType<DomCalendarOptions['slotDuration']>,
		default: undefined,
	},
	slotMinTime: { type: String, default: undefined },
	slotMaxTime: { type: String, default: undefined },
	businessHours: {
		type: [Object, Array] as PropType<DomCalendarOptions['businessHours']>,
		default: undefined,
	},
	hideNonBusinessHours: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	disableNonBusinessHours: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	allDaySlot: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	scrollTime: { type: String, default: undefined },
	scrollToNow: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	orientation: {
		type: String as PropType<DomCalendarOptions['orientation']>,
		default: undefined,
	},
	weekViewGranularity: {
		type: String as PropType<DomCalendarOptions['weekViewGranularity']>,
		default: undefined,
	},
	stickyViewHeader: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	disableCellClick: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	disableEventClick: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	lazyFetching: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	slotHeaderFormat: {
		type: Object as PropType<DomCalendarOptions['slotHeaderFormat']>,
		default: undefined,
	},
	eventTimeFormat: {
		type: Object as PropType<DomCalendarOptions['eventTimeFormat']>,
		default: undefined,
	},
	dayHeaderFormat: {
		type: Object as PropType<DomCalendarOptions['dayHeaderFormat']>,
		default: undefined,
	},
	titleFormat: {
		type: Object as PropType<DomCalendarOptions['titleFormat']>,
		default: undefined,
	},
	translations: {
		type: [Object, Function] as PropType<DomCalendarOptions['translations']>,
		default: undefined,
	},
	slots: {
		type: Object as PropType<DomCalendarOptions['slots']>,
		default: undefined,
	},
	nowIndicator: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	displayEventTime: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	displayEventEnd: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	weekNumbers: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	weekNumberCalculation: {
		type: String as PropType<DomCalendarOptions['weekNumberCalculation']>,
		default: undefined,
	},
	unstyled: {
		type: Boolean as PropType<boolean | undefined>,
		default: undefined,
	},
	theme: {
		type: String as PropType<DomCalendarOptions['theme']>,
		default: undefined,
	},
	slotProps: {
		type: Object as PropType<DomCalendarOptions['slotProps']>,
		default: undefined,
	},
	className: { type: String, default: undefined },
	eventAllow: {
		type: Function as PropType<DomCalendarOptions['eventAllow']>,
		default: undefined,
	},
	isCellDisabled: {
		type: Function as PropType<DomCalendarOptions['isCellDisabled']>,
		default: undefined,
	},
	getCellClassName: {
		type: Function as PropType<DomCalendarOptions['getCellClassName']>,
		default: undefined,
	},
	onMoreEventsClick: {
		type: Function as PropType<DomCalendarOptions['onMoreEventsClick']>,
		default: undefined,
	},
}

export const VUE_CALENDAR_EMITS = [
	'event-add',
	'event-update',
	'event-delete',
	'events-change',
	'event-click',
	'cell-click',
	'range-select',
	'view-change',
	'date-change',
]

export const VUE_SLOT_BINDINGS: ReadonlyArray<{
	region: SlotName
	vueName: string
}> = [
	{ region: 'header', vueName: 'header' },
	{ region: 'event', vueName: 'event' },
	{ region: 'resource', vueName: 'resource' },
	{ region: 'eventForm', vueName: 'event-form' },
	{ region: 'moreEventsDialog', vueName: 'more-events-dialog' },
	{ region: 'recurrenceScopeDialog', vueName: 'recurrence-scope-dialog' },
	{ region: 'hour', vueName: 'hour' },
	{ region: 'currentTimeIndicator', vueName: 'current-time-indicator' },
]

export const FORWARDED_DOM_OPTION_KEYS = DOM_CALENDAR_NON_EVENT_KEYS
