import type { TranslationsInput } from '@/utils/i18n/translations.types'
import type {
	BusinessHours,
	CalendarEvent,
	CalendarEventInput,
	CalendarSlotProps,
	CalendarTheme,
	CalendarView,
	CellInfo,
	DateRange,
	EventDropInfo,
	EventsChange,
	EventsFetcher,
	HeadlessCalendarController,
	IsoDateString,
	OpenEventFormInput,
	PublicDateInput,
	Resource,
	ResourcesFetcher,
	SlotDuration,
	TimeFormat,
	WeekDays,
	WeekNumberCalculation,
} from './calendar.types'
import type { CalendarPlugin } from './plugin.types'
import type { CalendarSlots } from './slot.types'

export type DomMutationScope = unknown
export type DomCalendarEvent = CalendarEvent
export type DomCalendarEventInput = CalendarEventInput

/** Live dialog & plugin state exposed by a mounted calendar instance. */
export interface MountedCalendarSnapshot {
	isEventFormOpen: boolean
	selectedEvent: DomCalendarEvent | null
	selectedDate: IsoDateString | null
	rawEvents: readonly DomCalendarEvent[]
	visibleEvents: readonly DomCalendarEvent[]
	timeFormat: TimeFormat
}

export interface DomCalendarOptions {
	controller?: HeadlessCalendarController
	plugins?: readonly CalendarPlugin[]
	events?: DomCalendarEventInput[] | EventsFetcher
	lazyFetching?: boolean
	loading?: (isLoading: boolean) => void
	onEventsError?: (error: unknown) => void
	resources?: Resource[] | ResourcesFetcher
	refetchResourcesOnNavigate?: boolean
	resourcesSet?: (resources: Resource[]) => void
	onResourcesError?: (error: unknown) => void
	initialView?: CalendarView
	initialDate?: PublicDateInput
	views?: CalendarView[]
	firstDayOfWeek?: WeekDays
	hiddenDays?: WeekDays[]
	weekends?: boolean
	timezone?: string
	locale?: string
	translations?: TranslationsInput
	timeFormat?: TimeFormat
	slotHeaderFormat?: Intl.DateTimeFormatOptions
	eventTimeFormat?: Intl.DateTimeFormatOptions
	dayHeaderFormat?: Intl.DateTimeFormatOptions
	titleFormat?: Intl.DateTimeFormatOptions
	dayMaxEvents?: number
	eventHeight?: number
	/** Minimum bar height (`px`) for short timed events in vertical Day and Week time grids (default `15`; set `0` for exact proportional height). */
	verticalEventMinHeight?: number
	eventSpacing?: number
	slotDuration?: SlotDuration
	slotMinTime?: string
	slotMaxTime?: string
	scrollTime?: string
	scrollToNow?: boolean
	allDaySlot?: boolean
	businessHours?: BusinessHours | BusinessHours[]
	hideNonBusinessHours?: boolean
	disableNonBusinessHours?: boolean
	nowIndicator?: boolean
	displayEventTime?: boolean
	displayEventEnd?: boolean
	weekNumbers?: boolean
	weekNumberCalculation?: WeekNumberCalculation
	orientation?: 'vertical' | 'horizontal'
	weekViewGranularity?: 'hourly' | 'daily'
	stickyViewHeader?: boolean
	disableCellClick?: boolean
	disableEventClick?: boolean
	unstyled?: boolean
	theme?: CalendarTheme
	slotProps?: CalendarSlotProps
	slots?: CalendarSlots
	className?: string
	eventAllow?: (dropInfo: EventDropInfo, event: CalendarEvent) => boolean
	isCellDisabled?: (cell: CellInfo) => boolean
	getCellClassName?: (cell: CellInfo) => string | undefined
	onMoreEventsClick?: (day: IsoDateString, events: CalendarEvent[]) => void
	onEventClick?: (event: DomCalendarEvent) => void
	onCellClick?: (cell: CellInfo) => void
	onEventAdd?: (event: DomCalendarEvent) => void
	onEventUpdate?: (event: DomCalendarEvent) => void
	onEventDelete?: (event: DomCalendarEvent) => void
	onEventsChange?: (change: EventsChange) => void
	onRangeSelect?: (
		selection: CellInfo,
		openEventForm: (input: OpenEventFormInput) => void
	) => void
	onViewChange?: (view: CalendarView) => void
	onDateChange?: (date: IsoDateString, range: DateRange) => void
}

export interface MountedCalendar {
	update: (nextOptions: Partial<DomCalendarOptions>) => void
	destroy: () => void
	controller: HeadlessCalendarController
	scrollToTime: (time: string) => void
	refetchEvents: () => void
	refetchResources: () => void
	openEventForm: (input?: OpenEventFormInput) => void
	closeEventForm: () => void
	addEvent: (input: DomCalendarEventInput) => DomCalendarEvent
	updateEvent: (
		eventId: string | number,
		updates: Partial<DomCalendarEventInput>
	) => DomCalendarEvent | undefined
	deleteEvent: (eventId: string | number) => DomCalendarEvent | undefined
	applyScopedEdit: (
		event: DomCalendarEvent,
		updates: Partial<DomCalendarEventInput>,
		scope: DomMutationScope
	) => DomCalendarEvent | undefined
	applyScopedDelete: (
		event: DomCalendarEvent,
		scope: DomMutationScope
	) => DomCalendarEvent | undefined
	getEventManager: (event: DomCalendarEvent) => CalendarPlugin | undefined
	collectPlugin: (point: string, context: unknown) => unknown[]
	getSnapshot: () => MountedCalendarSnapshot
	subscribeSnapshot: (listener: () => void) => () => void
}
