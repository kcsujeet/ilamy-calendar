import type {
	CalendarEvent,
	CalendarSlotProps,
	CalendarTheme,
	CalendarView,
	CellInfo,
	DateRange,
	EventsChange,
	IsoDateString,
	SlotDuration,
	TimeFormat,
	Translations,
	WeekDays,
	WeekNumberCalculation,
} from '@ilamy/calendar'
import type { IlamyPlugin, ReactCalendarSlots } from '@ilamy/calendar/react'

type BusinessHours = {
	daysOfWeek: WeekDays[]
	startTime: number
	endTime: number
}[]

export type EventHandler = (event: CalendarEvent) => void

export type LifecycleHandlers = {
	onEventAdd: EventHandler
	onEventUpdate: EventHandler
	onEventDelete: EventHandler
	onEventsChange: (change: EventsChange) => void
	onDateNavigate: (date: IsoDateString, range: DateRange) => void
}

export interface SharedCalendarProps {
	businessHours: BusinessHours | undefined
	disableNonBusinessHours: boolean
	isCellDisabled: ((cell: CellInfo) => boolean) | undefined
	dayMaxEvents: number
	eventHeight: number
	eventSpacing: number
	plugins: IlamyPlugin[]
	disableCellClick: boolean
	disableEventClick: boolean
	firstDayOfWeek: WeekDays
	hiddenDays: WeekDays[]
	hideNonBusinessHours: boolean
	initialDate: IsoDateString | undefined
	locale: string
	scrollTime: string | undefined
	scrollToNow: boolean
	slotDuration: SlotDuration
	slotMinTime: string
	slotMaxTime: string
	weekends: boolean
	allDaySlot: boolean
	nowIndicator: boolean
	weekNumbers: boolean | undefined
	weekNumberCalculation: WeekNumberCalculation
	displayEventTime: boolean
	displayEventEnd: boolean | undefined
	stickyViewHeader: boolean
	timeFormat: TimeFormat
	timezone: string
	translations: Translations
	theme: CalendarTheme | undefined
	unstyled: boolean
	slotProps: CalendarSlotProps | undefined
	slots: ReactCalendarSlots | undefined
	onCellClick: ((info: CellInfo) => void) | undefined
	onMoreEventsClick:
		((day: IsoDateString, events: CalendarEvent[]) => void) | undefined
	onDateChange: (date: IsoDateString, range: DateRange) => void
	onViewChange: (view: CalendarView) => void
	onEventAdd: EventHandler | undefined
	onEventUpdate: EventHandler | undefined
	onEventDelete: EventHandler | undefined
	onEventsChange: (change: EventsChange) => void
}

export interface HeaderSlotStyleTokens {
	header: string
	arrowGroup: string
	arrowBtn: string
	todayBtn: string
	titleBtn: string
	switcherGroup: string
	viewBtn: string
	viewBtnActive: string
	newBtn: string
	menuDropdown: string
	menuItem: string
	menuItemActive: string
}
