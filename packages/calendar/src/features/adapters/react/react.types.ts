import type { ComponentType, ReactNode, Ref } from 'react'
import type {
	BusinessHours,
	CalendarEvent,
	CalendarEventInput,
	CalendarPlugin,
	CalendarPluginView,
	CalendarSlotProps,
	CalendarView,
	DateRange,
	DomCalendarOptions,
	HeadlessCalendarController,
	IsoDateString,
	MountedCalendar,
	OpenEventFormInput,
	PublicDateInput,
	Resource,
	SlotContextMap,
	SlotMount,
	SlotName,
	TimeFormat,
} from '@/'
import type { TranslatorFunction } from '@/utils/i18n/translations.types'

type PortalKind = SlotName

export type IlamyPlugin = CalendarPlugin
export type PluginView = CalendarPluginView
export type IlamyCalendarPropEvent = CalendarEventInput

/** Region slot components keyed by region slot name. */
export type ReactCalendarSlots = Partial<{
	[K in SlotName]: ComponentType<SlotContextMap[K]>
}>

/** Theme bundle accepted via spread (`<IlamyCalendar {...muiTheme} />`). */
export interface CalendarThemeAdapter {
	unstyled?: boolean
	slotProps?: CalendarSlotProps
}

/** Public API exposed by `useIlamyCalendarContext()` and `ref.current`. */
export interface IlamyCalendarApi {
	readonly currentDate: IsoDateString
	readonly currentRange: DateRange
	readonly view: CalendarView
	readonly events: CalendarEvent[]
	readonly rawEvents: CalendarEvent[]
	readonly refetchEvents: () => void
	readonly scrollToTime: (time: string) => void
	readonly refetchResources: () => void
	readonly isEventFormOpen: boolean
	readonly selectedEvent: CalendarEvent | null
	readonly selectedDate: IsoDateString | null
	readonly firstDayOfWeek: number
	readonly resources: Resource[]
	readonly hasResourceAxis: boolean
	readonly orientation: 'horizontal' | 'vertical'
	readonly setCurrentDate: (date: PublicDateInput) => void
	readonly selectDate: (date: PublicDateInput) => void
	readonly setView: (view: CalendarView, date?: PublicDateInput) => void
	readonly nextPeriod: () => void
	readonly prevPeriod: () => void
	readonly today: () => void
	readonly addEvent: (event: CalendarEventInput) => void
	readonly updateEvent: (
		eventId: string | number,
		event: Partial<CalendarEventInput>
	) => void
	readonly deleteEvent: (eventId: string | number) => void
	readonly openEventForm: (eventData?: OpenEventFormInput) => void
	readonly closeEventForm: () => void
	readonly onEventClick: (event: CalendarEvent) => void
	readonly getEventsForResource: (
		resourceId: string | number
	) => CalendarEvent[]
	readonly businessHours?: BusinessHours | BusinessHours[]
	readonly disableNonBusinessHours?: boolean
	readonly t: TranslatorFunction
	readonly timeFormat: TimeFormat
	readonly timezone?: string
	readonly currentLocale: string
	readonly getEventsForDateRange: (
		start: PublicDateInput,
		end: PublicDateInput
	) => CalendarEvent[]
	readonly applyScopedEdit: (
		event: CalendarEvent,
		updates: Partial<CalendarEventInput>,
		scope: unknown
	) => void
	readonly applyScopedDelete: (event: CalendarEvent, scope: unknown) => void
	readonly getEventManager: (event: CalendarEvent) => IlamyPlugin | undefined
	readonly renderSlot: (slotName: string, context: unknown) => ReactNode[]
	readonly collect: (point: string, context: unknown) => unknown[]
	readonly getViews: () => PluginView[]
}

/** Props accepted by React 19 `<IlamyCalendar />`. */
export interface IlamyCalendarProps extends Omit<DomCalendarOptions, 'slots'> {
	ref?: Ref<IlamyCalendarApi>
	slots?: ReactCalendarSlots
	children?: ReactNode
}

export interface CalendarContextSource {
	controller: HeadlessCalendarController
	getMounted: () => MountedCalendar | undefined
	getOptions: () => Partial<IlamyCalendarProps>
	subscribeAll: (listener: () => void) => () => void
	getSnapshotKey: () => string
}

export type SlotMountCache = Partial<{
	[K in PortalKind]: SlotMount<never>
}>

export interface PortalEntry {
	id: string
	kind: PortalKind
	host: HTMLElement
	context: unknown
}

export interface PortalRegistry {
	subscribe: (listener: () => void) => () => void
	getSnapshot: () => readonly PortalEntry[]
	getServerSnapshot: () => readonly PortalEntry[]
	upsert: (entry: PortalEntry) => void
	updateProps: (id: string, context: unknown) => void
	remove: (id: string) => void
	clear: () => void
}
