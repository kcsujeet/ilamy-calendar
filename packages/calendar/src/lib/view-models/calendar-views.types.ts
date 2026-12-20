import type {
	BusinessHours,
	CalendarEvent,
	CellInfo,
	Resource,
	WeekNumberCalculation,
} from '@/types/calendar.types'
import type { HorizontalLayoutResult } from '@/lib/layout/layout.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

export type AgendaWindow = 'day' | 'week' | 'month' | number

export interface AgendaZonedRange {
	start: ZonedDate
	end: ZonedDate
}

export interface AgendaStep {
	amount: number
	unit: 'day' | 'week' | 'month'
}

export interface AgendaEventEntry {
	event: CalendarEvent
	start: ZonedDate
	end: ZonedDate
	startMs: number
	dayIndex: number
	totalDays: number
	isMultiDay: boolean
	isFirstDay: boolean
	isLastDay: boolean
	isAllDayLabel: boolean
}

export interface AgendaDayGroup {
	key: string
	date: ZonedDate
	isToday: boolean
	nowIndicatorPercent: number | null
	entries: AgendaEventEntry[]
}

export interface AgendaViewModel {
	range: AgendaZonedRange
	groups: AgendaDayGroup[]
}

export interface BuildAgendaViewModelInput {
	currentDate: ZonedDate
	events: CalendarEvent[]
	window: AgendaWindow
	firstDayOfWeek?: number
	timezone: string
	nowIndicator?: boolean
}

export interface MonthCellViewModel {
	date: ZonedDate
	key: string
	cellInfo: CellInfo
	isToday: boolean
	isOutsideMonth: boolean
	isNonBusiness: boolean
	isDisabled: boolean
}

export interface MonthWeekViewModel {
	weekNumber?: number
	days: MonthCellViewModel[]
	layout: HorizontalLayoutResult
}

export interface MonthViewModel {
	weeks: MonthWeekViewModel[]
	colCount: number
	weekdayHeaders: string[]
}

export interface BuildMonthViewModelInput {
	currentDate: ZonedDate
	events: CalendarEvent[]
	firstDayOfWeek: number
	locale: string
	hiddenDays?: Set<number>
	weekNumbers?: boolean
	weekNumberCalculation?: WeekNumberCalculation
	dayMaxEvents?: number
	businessHours?: BusinessHours | BusinessHours[]
	resource?: Resource
	isCellDisabled?: (info: CellInfo) => boolean
}

export interface YearWeekdayHeader {
	id: string
	label: string
}

export interface YearDayViewModel {
	date: ZonedDate
	dayKey: string
	isInCurrentMonth: boolean
	isToday: boolean
	isSelected: boolean
	eventCount: number
}

export interface YearMonthViewModel {
	month: number
	date: ZonedDate
	name: string
	monthKey: string
	yearMonthKey: string
	eventCount: number
	days: YearDayViewModel[]
}

export interface YearViewModel {
	year: number
	weekdayHeaders: YearWeekdayHeader[]
	months: YearMonthViewModel[]
}

export interface BuildYearViewModelInput {
	currentDate: ZonedDate
	events: CalendarEvent[]
	firstDayOfWeek: number
	timezone: string
	locale: string
}
