import type {
	BusinessHours,
	CalendarEvent,
	Resource,
} from '@/types/calendar.types'
import type {
	HorizontalLayoutResult,
	VerticalPositionedEvent,
} from '@/lib/layout/layout.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

export interface TimeGridColumnViewModel {
	day: ZonedDate
	resource?: Resource
	label: string
	sublabel: string
	isToday: boolean
	allDayEvents: CalendarEvent[]
	timedEvents: CalendarEvent[]
	positionedEvents: VerticalPositionedEvent[]
	nowIndicatorPercent: number | null
}

export interface TimeGridViewModel {
	days: ZonedDate[]
	hours: ZonedDate[]
	columns: TimeGridColumnViewModel[]
}

export interface BuildTimeGridViewModelInput {
	mode: 'day' | 'week'
	currentDate: ZonedDate
	events: CalendarEvent[]
	resources?: Resource[]
	firstDayOfWeek: number
	timezone: string
	locale: string
	hiddenDays?: Set<number>
	businessHours?: BusinessHours | BusinessHours[]
	hideNonBusinessHours?: boolean
	slotMinTime?: string
	slotMaxTime?: string
	nowIndicator?: boolean
	minEventDurationUnits?: number
}

export type TimelineGranularity = 'hourly' | 'daily'

export interface HourlyTimelineBar {
	event: CalendarEvent
	leftPercent: number
	widthPercent: number
	lane: number
}

export interface ResourceTimelineRowViewModel {
	resource: Resource
	events: CalendarEvent[]
	hourlyBars: HourlyTimelineBar[]
	hourlyLayout: HorizontalLayoutResult | undefined
	dailyLayout: HorizontalLayoutResult | undefined
}

export interface ResourceTimelineViewModel {
	granularity: TimelineGranularity
	days: ZonedDate[]
	hours: ZonedDate[]
	hourSlots: ZonedDate[]
	rangeStartMs: number
	rangeEndMs: number
	nowIndicatorPercent: number | null
	rows: ResourceTimelineRowViewModel[]
}

export interface BuildResourceTimelineViewModelInput {
	mode: 'day' | 'week' | 'month'
	currentDate: ZonedDate
	events: CalendarEvent[]
	resources: Resource[]
	firstDayOfWeek: number
	timezone: string
	hiddenDays?: Set<number>
	dayMaxEvents?: number
	businessHours?: BusinessHours | BusinessHours[]
	hideNonBusinessHours?: boolean
	slotMinTime?: string
	slotMaxTime?: string
	weekViewGranularity?: TimelineGranularity
	nowIndicator?: boolean
}
