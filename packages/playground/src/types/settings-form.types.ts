import type {
	CalendarView,
	SlotDuration,
	SnapDuration,
	TimeFormat,
	WeekDays,
	WeekNumberCalculation,
} from '@ilamy/calendar'
import type { AgendaWindow } from '@ilamy/calendar/plugins/agenda'
import type { EventResizeMode } from '@ilamy/calendar/plugins/interaction'

export type FrameworkId = 'react' | 'vue' | 'svelte' | 'solid' | 'angular'

export interface FrameworkOption {
	value: FrameworkId
	label: string
	version: string
}
export type CssMode = 'unstyled' | 'plain' | 'tailwind' | 'stylex'

export interface CssModeOption {
	value: CssMode
	label: string
	description: string
}
export type ComponentLibraryId = 'native' | 'radix' | 'base-ui' | 'mui'

export interface ComponentLibraryOption {
	value: ComponentLibraryId
	label: string
	description: string
	supportedFrameworks: readonly FrameworkId[]
	supportedCssModes: readonly CssMode[]
}
export type ThemeColorMode = 'auto' | 'light' | 'dark'
export type ThemeAccent = 'default' | 'indigo' | 'emerald' | 'rose' | 'amber'
export type CalendarMode = 'regular' | 'resource' | 'multi-zone'

// The single react-hook-form shape backing the playground settings panel.
export interface PlaygroundSettings {
	// Active UI framework runtime (v4.0)
	framework: FrameworkId

	// Calendar mode + resource axis
	calendarType: CalendarMode
	orientation: 'horizontal' | 'vertical'
	weekViewGranularity: 'hourly' | 'daily'

	// Styling & component library axes (v4.0)
	cssMode: CssMode
	componentLibrary: ComponentLibraryId
	themeMode: ThemeColorMode
	themeAccent: ThemeAccent
	useCustomSlotProps: boolean

	// Opt-in plugins (v4.0)
	enableRecurrencePlugin: boolean
	enableAgendaPlugin: boolean
	enableInteractionPlugin: boolean
	enableYearPlugin: boolean
	enableIcalPlugin: boolean

	// View + date
	firstDayOfWeek: WeekDays
	initialView: CalendarView
	agendaWindow: AgendaWindow
	initialDate: string | undefined
	initialDateRevision: number

	// Locale / format / multi-zone
	locale: string
	timezone: string
	secondaryTimezone: string
	timeFormat: TimeFormat

	// Layout / sizing
	calendarHeight: string
	dayMaxEvents: number
	eventHeight: number
	eventSpacing: number
	slotDuration: SlotDuration
	snapDuration: SnapDuration | 0
	slotMinTime: string
	slotMaxTime: string
	scrollTime: string
	stickyViewHeader: boolean
	scrollToNow: boolean
	hideExportButton: boolean
	hiddenDays: WeekDays[]
	weekends: boolean
	allDaySlot: boolean
	nowIndicator: boolean
	weekNumbers: 'default' | 'show' | 'hide'
	weekNumberCalculation: WeekNumberCalculation
	showEventTimes: boolean
	showEventEnd: boolean

	// Business hours & constraints (v4.0)
	enableBusinessHours: boolean
	businessHoursDays: WeekDays[]
	businessHoursStart: number
	businessHoursEnd: number
	hideNonBusinessHours: boolean
	disableNonBusinessHours: boolean

	// Custom slots
	useCustomEventRenderer: boolean
	useCustomResourceRenderer: boolean
	useCustomCalendarHeader: boolean
	useCustomEventForm: boolean
	useCustomCurrentTimeIndicator: boolean
	useCustomHourRenderer: boolean
	useCustomClasses: boolean

	// Interaction handlers
	useCustomOnDateClick: boolean
	useCustomOnEventClick: boolean
	useCustomOnMoreEventsClick: boolean
	useEventLifecycleCallbacks: boolean
	disableCellClick: boolean
	disableEventClick: boolean
	draggableEvents: boolean
	resizableEvents: EventResizeMode
	dragToCreate: boolean
}
