import type {
	CalendarEventInput,
	CellInfo,
	EventDelta,
	HeadlessCalendarController,
	IsoDateString,
	OpenEventFormInput,
	Resource,
	StyleRecord,
} from '@/types/calendar.types'
import type { PluginRuntime } from '@/types/plugin.types'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	DomMutationScope,
} from '@/types/renderer.types'
import type { createCalendarController } from '@/lib/controller/calendar-controller'
import type { ScrollRequest } from '@/utils/calendar-utils.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type { RendererActions } from './renderer.types'

export interface CalendarAppProps {
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	pluginRuntime: PluginRuntime
	storedEvents: DomCalendarEvent[]
	eventDialog: EventFormDialogState
	moreDialog: MoreEventsDialogState
	scopeDialog: ScopeDialogState
	scrollRequest?: ScrollRequest
	onOpenCreateDialog: (
		cell?: Parameters<RendererActions['openCreateDialog']>[0]
	) => void
	onOpenEditDialog: (event: DomCalendarEvent) => void
	onOpenEventForm: (input?: OpenEventFormInput) => void
	onOpenOverflowDialog: (
		dateIso: string,
		title: string,
		events: DomCalendarEvent[]
	) => void
	onCloseEventDialog: () => void
	onCloseMoreDialog: () => void
	onRequestScope: (
		event: DomCalendarEvent,
		mode: 'edit' | 'delete',
		onConfirm: (scope: DomMutationScope) => void
	) => void
	onCloseScope: () => void
	onCommitAdd: (input: DomCalendarEventInput) => DomCalendarEvent
	onCommitUpdate: RendererActions['commitUpdate']
	onCommitDelete: RendererActions['commitDelete']
	onFetchedEvents: (rows: CalendarEventInput[]) => void
	onFetchedResources: (
		rows: NonNullable<
			ReturnType<HeadlessCalendarController['getState']>['resources']
		>
	) => void
	registerRefetchEvents: (fn: () => void) => void
	registerRefetchResources: (fn: () => void) => void
}

export interface MountedRenderState {
	controller: ReturnType<typeof createCalendarController>
	eventDialog: EventFormDialogState
	moreDialog: MoreEventsDialogState
	scopeDialog: ScopeDialogState
	options: DomCalendarOptions
	pluginRuntime: PluginRuntime
	scrollRequest: ScrollRequest | undefined
	storedEvents: DomCalendarEvent[]
	closeEventDialog: () => void
	closeMoreDialog: () => void
	closeScopeDialog: () => void
	commitAdd: (input: DomCalendarEventInput) => DomCalendarEvent
	commitDelete: (
		event: DomCalendarEvent,
		scope?: DomMutationScope
	) => DomCalendarEvent | undefined
	commitUpdate: (
		event: DomCalendarEvent,
		updates: Partial<DomCalendarEventInput>,
		scope?: DomMutationScope,
		deltas?: { delta?: EventDelta; endDelta?: EventDelta }
	) => DomCalendarEvent | undefined
	handleFetchedEvents: (rows: CalendarEventInput[]) => void
	handleFetchedResources: (rows: Resource[]) => void
	openCreateDialog: (cell?: CellInfo) => void
	openEditDialog: (event: DomCalendarEvent) => void
	openEventForm: (input?: OpenEventFormInput) => void
	openOverflowDialog: (
		dateIso: string,
		title: string,
		events: DomCalendarEvent[]
	) => void
	requestScope: (
		target: DomCalendarEvent,
		operation: 'edit' | 'delete',
		onConfirm: (scope: DomMutationScope) => void
	) => void
	registerRefetchEvents: (fn: () => void) => void
	registerRefetchResources: (fn: () => void) => void
}

export interface EventFormBodyProps {
	existing: DomCalendarEvent | null
	seedDraft?: OpenEventFormInput
	initialStart: ZonedDate
	initialEnd: ZonedDate
	initialAllDay: boolean
	initialResourceId: string | number | undefined
	resources: Resource[]
	timezone: string
	locale: string
	firstDayOfWeek: number
	timeFormat: '12-hour' | '24-hour'
	options: DomCalendarOptions
	actions: RendererActions
	onRequestScope: (
		event: DomCalendarEvent,
		mode: 'edit' | 'delete',
		onConfirm: (scope: DomMutationScope) => void
	) => void
	onClose: () => void
}

export interface EventFormDialogState {
	open: boolean
	event: DomCalendarEvent | null
	cell?: CellInfo
	draft?: OpenEventFormInput
}

export interface TimeOption {
	key: string
	label: string
	hour: number
	minute: number
}

export interface ScheduleFieldsState {
	allDay: boolean
	startDate: ZonedDate
	endDate: ZonedDate
	startTime: { hour: number; minute: number }
	endTime: { hour: number; minute: number }
}

export interface MoreEventsDialogState {
	open: boolean
	dateIso: IsoDateString
	title: string
	events: DomCalendarEvent[]
}

export interface ScopeDialogState {
	open: boolean
	event: DomCalendarEvent | null
	operation: 'edit' | 'delete'
	onConfirm?: (scope: DomMutationScope) => void
}

export interface PrecomputedHourSlot {
	slotStart: ZonedDate
	slotIso: string
	slotEndIso: string
	startUtcIso: string
	endUtcIso: string
	dateKey: string
	hour: number
	snapMinutes: string | undefined
}

export interface TimeGridColumnLayout {
	firstHourNum: number
	lastHourNum: number
	slotMinutes: number
	slotsPerHour: number
	slotHeightPx: number
	hourRowHeightPx: number
	minEventDurationHours: number
	showAllDayRow: boolean
}

export interface ResolvedEventSurface {
	className: string | undefined
	style: StyleRecord | undefined
	hasCustomColor: boolean
}

export type GridNavigationMode =
	'month' | 'time-grid' | 'vertical-daily-resource' | 'horizontal-resource'

export interface GridCoord {
	row: number
	col: number
}

export interface GridCellKeyboardProps {
	tabIndex: 0 | -1
	'data-grid-row': string
	'data-grid-col': string
	onFocus: () => void
	onKeyDown: (evt: KeyboardEvent) => void
}

export interface PendingFocusTarget {
	row: number | 'last'
	col: number
	dateKey?: string
}
