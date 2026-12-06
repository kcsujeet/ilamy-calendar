import type { TranslatorFunction } from '../utils/i18n/core-translations'
import type { ZonedDate } from '../utils/temporal'
import type {
	BusinessHours,
	CalendarConstraint,
	CalendarEvent,
	CalendarEventInput,
	CalendarOwnerState,
	CalendarSlotProps,
	CalendarView,
	CellInfo,
	EventDelta,
	EventDropInfo,
	EventSegment,
	HeadlessCalendarController,
	HeadlessCalendarState,
	IsoDateString,
	OpenEventFormInput,
	PluginDateRange,
	PluginMutationArgs,
	PluginMutationResult,
	PluginViewRangeSpec,
	Resource,
	SnapDuration,
	StyleRecord,
	TimeFormat,
	ViewConfig,
} from './calendar.types'
import type { EventSlotContext, SlotMount, SlotMountHandle } from './slot.types'

export const SLOT_EVENT_FORM = 'event-form'
export const SLOT_EVENT_MUTATION_SCOPE = 'event-mutation-scope'
export const SLOT_TOOLBAR = 'toolbar'

export type PluginSlotName =
	| typeof SLOT_EVENT_FORM
	| typeof SLOT_EVENT_MUTATION_SCOPE
	| typeof SLOT_TOOLBAR
	| (string & {})

export interface PluginViewContext {
	controller: HeadlessCalendarController
	state: HeadlessCalendarState
	events: CalendarEvent[]
	ownerState: CalendarOwnerState
	t: TranslatorFunction
	slotProps?: CalendarSlotProps
	dayMaxEvents?: number
	firstDayOfWeek: number
	timezone: string
	locale: string
	timeFormat?: TimeFormat
	nowIndicator?: boolean
	disableEventClick?: boolean
	unstyled?: boolean
	openEventForm: (input?: OpenEventFormInput) => void
	onEventClick: (event: CalendarEvent) => void
	onCellClick: (cell: CellInfo) => void
	onMoreEventsClick?: (day: IsoDateString, events: CalendarEvent[]) => void
	eventSlot?: SlotMount<EventSlotContext>
	renderEvent?: (
		container: HTMLElement,
		context: { event: CalendarEvent; segment: EventSegment }
	) => (() => void) | undefined
	getEventClassName?: (event: CalendarEvent) => string | undefined
	getEventStyle?: (event: CalendarEvent) => StyleRecord | undefined
}

export interface PluginToolbarContext {
	placement: 'desktop' | 'mobile'
	events: CalendarEvent[]
	resources: Resource[]
	currentDate: IsoDateString
	view: CalendarView
	timezone: string
	locale: string
	t: TranslatorFunction
	collect: (point: string, context: unknown) => unknown[]
	slotProps?: CalendarSlotProps
	ownerState?: CalendarOwnerState
}

export interface PluginEventFormContext {
	event: Partial<CalendarEvent>
	onChange: (updates: Partial<CalendarEvent>) => void
	rawEvents?: readonly CalendarEvent[]
	firstDayOfWeek?: number
	timezone: string
	locale: string
	t: TranslatorFunction
}

export interface PluginMutationScopeContext {
	event: CalendarEvent
	operation: 'edit' | 'delete'
	resolve: (scope: unknown) => void
	cancel: () => void
	t: TranslatorFunction
}

/** Active pointer interaction mode. */
export type InteractionMode = 'move' | 'resize' | 'select'

/** Live drag, resize, or range-selection preview emitted during pointer moves. */
export interface InteractionPreview {
	mode: InteractionMode
	eventId?: string | number
	cellEl: HTMLElement
	allowed: boolean
	cursor: string
	bounds?: { left: number; top: number; width: number; height: number }
	start?: ZonedDate
	end?: ZonedDate
	allDay?: boolean
	resourceId?: string | number
}

/** Which edges of an event can be resized via pointer handles. */
export type EventResizeMode = 'none' | 'start' | 'end' | 'both'

/** Resolved edge-level resize permissions for an event bar. */
export interface EventResizeEdges {
	start: boolean
	end: boolean
}

/** Host calendar state read lazily by the interaction plugin on pointer events. */
export interface PluginInteractionHostState {
	events: CalendarEvent[]
	resources: Resource[]
	timezone: string
	hiddenDays?: Set<number>
	businessHours?: BusinessHours | BusinessHours[]
	eventConstraint?: CalendarConstraint
	selectConstraint?: CalendarConstraint
	disableCellClick?: boolean
	isCellDisabled?: (cell: CellInfo) => boolean
	eventAllow?: (dropInfo: EventDropInfo, event: CalendarEvent) => boolean
	slotDurationMinutes?: number
	scrollAxis?: 'x' | 'y' | 'both'
}

/** Renderer callbacks handed to an interaction plugin when attaching to a calendar root. */
export interface PluginInteractionAttachConfig {
	root: HTMLElement
	resolveEvent: (eventId: string) => CalendarEvent | undefined
	getHostState: () => PluginInteractionHostState
	getInteraction: () => PluginInteractionContract | undefined
	onEventClick: (event: CalendarEvent) => void
	onPreviewChange: (preview: InteractionPreview | null) => void
	onMoveCommit: (
		event: CalendarEvent,
		placement: EventDropInfo,
		info: { delta?: EventDelta; endDelta?: EventDelta }
	) => void
	onResizeCommit: (
		event: CalendarEvent,
		placement: EventDropInfo,
		info: { delta?: EventDelta; endDelta?: EventDelta }
	) => void
	onRangeSelect: (selection: CellInfo) => void
}

/** Runtime interaction options carried inside `PluginInteractionContract`. */
export interface PluginInteractionOptionsState {
	draggableEvents: boolean
	resizableEvents: EventResizeMode
	dragToCreate: boolean
	snapDuration?: SnapDuration
}

/** Framework-agnostic pointer interaction capability provided by `@ilamy/calendar/plugins/interaction`. */
export interface PluginInteractionContract {
	readonly snapDuration?: SnapDuration
	readonly canDragEvent: (event: CalendarEvent) => boolean
	readonly getResizeEdges: (event: CalendarEvent) => EventResizeEdges
	readonly getOptions: () => PluginInteractionOptionsState
	readonly attach: (config: PluginInteractionAttachConfig) => {
		destroy: () => void
	}
}

/** Framework-agnostic view contributed by a calendar plugin. */
export interface CalendarPluginView extends PluginViewRangeSpec {
	label?: string
	supportsResources?: boolean
	headerTitle?: (date: IsoDateString, config: ViewConfig) => string
	mountView?: SlotMount<PluginViewContext>
}

/** Canonical framework-agnostic calendar plugin contract. */
export interface CalendarPlugin {
	name: string
	transformEvents?: (
		events: CalendarEvent[],
		range: PluginDateRange
	) => CalendarEvent[]
	normalizeEvent?: (
		event: CalendarEventInput,
		timezone: string
	) => CalendarEventInput
	managesEvent?: (event: CalendarEvent) => boolean
	applyEdit?: (
		args: PluginMutationArgs
	) => CalendarEvent[] | PluginMutationResult
	applyDelete?: (
		args: PluginMutationArgs
	) => CalendarEvent[] | PluginMutationResult
	contribute?: (point: string, context: unknown) => unknown[]
	views?: CalendarPluginView[]
	mountSlot?: (
		slotName: PluginSlotName,
		host: HTMLElement,
		context: unknown
	) => SlotMountHandle<unknown> | null
	interaction?: PluginInteractionContract
}

/** Core plugin runtime aggregating all registered plugins. */
export interface PluginRuntime {
	readonly plugins: readonly CalendarPlugin[]
	transformEvents: (
		events: CalendarEvent[],
		range: PluginDateRange
	) => CalendarEvent[]
	normalizeEvent: (
		event: CalendarEventInput,
		timezone: string
	) => CalendarEventInput
	getEventManager: (event: CalendarEvent) => CalendarPlugin | undefined
	collect: (point: string, context: unknown) => unknown[]
	getViews: () => CalendarPluginView[]
	getView: (name: string) => CalendarPluginView | undefined
	getInteraction: () => PluginInteractionContract | undefined
}
