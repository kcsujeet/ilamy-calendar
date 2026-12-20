import type { DomCalendarOptions } from '@/types/renderer.types'
import type {
	EventFormDialogState,
	MoreEventsDialogState,
	ScopeDialogState,
} from '@/lib/renderer/types/renderer-ui.types'

type Id = string | number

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

export const CLOSED_EVENT_DIALOG: EventFormDialogState = {
	open: false,
	event: null,
}

export const CLOSED_MORE_DIALOG: MoreEventsDialogState = {
	open: false,
	dateIso: '',
	title: '',
	events: [],
}

export const CLOSED_SCOPE_DIALOG: ScopeDialogState = {
	open: false,
	event: null,
	operation: 'edit',
}

export const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export const COLOR_SWATCHES = [
	{ bg: '#dbeafe', fg: '#1e40af', label: 'Blue' },
	{ bg: '#dcfce7', fg: '#166534', label: 'Green' },
	{ bg: '#ede9fe', fg: '#5b21b6', label: 'Purple' },
	{ bg: '#fee2e2', fg: '#991b1b', label: 'Red' },
	{ bg: '#fef9c3', fg: '#854d0e', label: 'Yellow' },
	{ bg: '#fce7f3', fg: '#9d174d', label: 'Pink' },
	{ bg: '#e0e7ff', fg: '#3730a3', label: 'Indigo' },
	{ bg: '#fef3c7', fg: '#92400e', label: 'Amber' },
	{ bg: '#d1fae5', fg: '#065f46', label: 'Emerald' },
	{ bg: '#e0f2fe', fg: '#075985', label: 'Sky' },
	{ bg: '#f3e8ff', fg: '#6b21a8', label: 'Violet' },
	{ bg: '#ffe4e6', fg: '#9f1239', label: 'Rose' },
	{ bg: '#ccfbf1', fg: '#115e59', label: 'Teal' },
	{ bg: '#ffedd5', fg: '#9a3412', label: 'Orange' },
]

export const VIEW_LABELS: Record<string, string> = {
	day: 'Day',
	week: 'Week',
	month: 'Month',
	agenda: 'Agenda',
	year: 'Year',
}

export const ROW_BAR_HEIGHT_PX = 24

export const ROW_BAR_GAP_PX = 1

export const MONTH_HEADER_OFFSET_PX = 28

export const HOUR_COL_WIDTH_PX = 81

export const RESOURCE_COL_WIDTH_PX = 160

export const DAILY_RESOURCE_WIDTH_PX = 176

export const ROW_MIN_HEIGHT_PX = 60

export const HOURLY_BAR_HEIGHT_PX = 24

export const HOURLY_BAR_GAP_PX = 1

export const DEFAULT_HOURLY_MAX_EVENTS = 4

export const ALL_DAY_BAR_HEIGHT_PX = 24

export const ALL_DAY_BAR_GAP_PX = 1

export const ALL_DAY_PADDING_PX = 4

export const DEFAULT_ALL_DAY_MAX_EVENTS = 4

export const HOUR_ROW_HEIGHT_PX = 60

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

export const DOM_CALENDAR_OPTION_KEYS = [
	...DOM_CALENDAR_NON_EVENT_KEYS,
	...DOM_CALENDAR_EVENT_CALLBACK_KEYS,
] as const satisfies ReadonlyArray<keyof DomCalendarOptions>

export const rendererKeys = {
	testId: {
		dayCell: (dateKey: string) => `day-cell-${dateKey}`,
		monthWeekday: (weekdayKey: string) => `month-header-weekday-${weekdayKey}`,
		weekWeekday: (weekdayKey: string) => `week-header-weekday-${weekdayKey}`,
		moreEvents: (dateKey: string) => `more-events-${dateKey}`,
		timeSlot: (dateKey: string, hour: number, minute: number) =>
			`time-slot-${dateKey}-${hour}-${minute}`,
		resourceHeader: (resourceId: Id) => `resource-header-${resourceId}`,
		resourceHourSlot: (resourceId: Id, dateKey: string, hour: number) =>
			`dom-resource-hour-slot-${resourceId}-${dateKey}-${hour}`,
		resourceWeekTimeLabel: (hourStr: string) =>
			`resource-week-time-label-${hourStr}`,
		eventBar: (eventId: Id, staticPill: boolean) => {
			if (staticPill) return `all-events-dialog-event-${eventId}`
			return `calendar-event-${eventId}`
		},
		dragPreview: (axis: 'horizontal' | 'vertical') =>
			`event-drag-preview-${axis}`,
		resizeHandle: (edge: 'start' | 'end', eventId: Id) =>
			`resize-handle-${edge}-${eventId}`,
		viewBtn: (view: string) => `view-btn-${view}`,
		viewMenuItem: (view: string) => `view-menu-item-${view}`,
		agendaDay: (groupKey: string) => `agenda-day-${groupKey}`,
		agendaEvent: (eventId: Id) => `agenda-event-${eventId}`,
		scopeOption: (scope: string) => `dom-scope-${scope}`,
		modeView: (mode: string) => `dom-${mode}-view`,
		datePicker: (id: string) => `date-picker-${id}`,
		timePicker: (id: string) => `time-picker-${id}`,
	},
	key: {
		slot: (name: string, id: Id) => `${name}:${id}`,
		pluginSlot: (slotName: string, pluginName: string) =>
			`${slotName}:${pluginName}`,
		eventSlot: (id: Id, axis: string, isStart: boolean, isEnd: boolean) =>
			`event:${id}:${axis}:${isStart ? 's' : 'm'}:${isEnd ? 'e' : 'm'}`,
		monthEvent: (id: Id, left: number, width: number, row: number) =>
			`${id}:${left}:${width}:${row}`,
		previewEvent: (id: Id, leftOrTop: number, span: number) =>
			`preview:${id}:${leftOrTop}:${span}`,
		weekRow: (weekIndex: number) => `week-${weekIndex}`,
		weekdayCol: (label: string, idx: number) => `${label}-${idx}`,
		timeCol: (dateKey: string, resourceId: Id | undefined, idx: number) =>
			`col-${dateKey}-${resourceId ?? idx}`,
		timeHeader: (dateKey: string, resourceId: Id | undefined, idx: number) =>
			`${dateKey}-${resourceId ?? idx}`,
		allDayCell: (dateKey: string, resourceId: Id | undefined, idx: number) =>
			`all-day-${dateKey}-${resourceId ?? idx}`,
		hourMinute: (hour: number, minute: number) => `${hour}:${minute}`,
		timeAxisHour: (hour: number, index: number) => `${hour}-${index}`,
		resourceDay: (resourceId: Id, dateKey: string) =>
			`${resourceId}-${dateKey}`,
		hourlyBar: (id: Id, lane: number) => `${id}-${lane}`,
		groupDay: (dateKey: string) => `grp-${dateKey}`,
		groupHour: (dateKey: string, hour: number) => `hr-${dateKey}-${hour}`,
		agendaEntry: (id: Id, startStr: string) => `${id}-${startStr}`,
		dialogEvent: (id: Id, startStr: string) => `${id}-${startStr}`,
		eventFormKey: (
			id: Id | undefined,
			start: string,
			end: string,
			resourceId: Id | undefined
		) => `${id ?? 'new'}:${start}:${end}:${String(resourceId ?? '')}`,
		yearDot: (dateKey: string, dotNum: number) => `${dateKey}-dot-${dotNum}`,
	},
} as const
