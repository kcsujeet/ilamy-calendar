import type {
	BusinessHours,
	CalendarEvent,
	CellInfo,
	EventsFetchInfo,
} from '@/types/calendar.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

interface FetchedRange {
	startMs: number
	endMs: number
}

export interface BusinessHoursRange {
	minStart: number
	maxEnd: number
	hasBusinessHours: boolean
}

export interface SelectionConstraintOptions {
	businessHours?: BusinessHours | BusinessHours[]
	disableNonBusinessHours?: boolean
	disableCellClick?: boolean
	isCellDisabled?: (cell: CellInfo) => boolean
}

export interface IsBusinessHourOptions {
	date: ZonedDate
	hour?: number
	minute?: number
	/** When set, checks whole-slot containment `[hour:minute, +durationMinutes)`. */
	durationMinutes?: number
	businessHours?: BusinessHours | BusinessHours[]
}

export interface GetDayHoursOptions {
	referenceDate?: ZonedDate
	length?: number
}

export interface GetViewHoursOptions {
	referenceDate: ZonedDate
	businessHours?: BusinessHours | BusinessHours[]
	hideNonBusinessHours?: boolean
	allDates?: ZonedDate[]
	resourceBusinessHours?: (BusinessHours | BusinessHours[])[]
	slotMinTime?: string
	slotMaxTime?: string
}

export interface CalendarFormatters {
	formatDateRange: (
		startInput: ZonedDate | string,
		endInput: ZonedDate | string
	) => string
	formatSlotHeader: (dateInput: ZonedDate | string) => string
	formatDayHeader: (dateInput: ZonedDate | string) => string
	formatEventTime: (event: CalendarEvent) => string | undefined
	formatTitle: (
		startInput: ZonedDate | string,
		endInput: ZonedDate | string
	) => string | undefined
}

export type TimeAxis = 'vertical' | 'horizontal'

export type RangeFetcher<Row> = (
	info: EventsFetchInfo,
	options: { signal: AbortSignal }
) => Promise<Row[]>

export interface FetchTracker {
	latestRequestId: number
	inFlight?: AbortController
	isLoading: boolean
	lastFetched?: FetchedRange
	hasAttempted: boolean
}

export interface ScrollRequest {
	time: string
}

export type ScrollToTimeAxis = 'vertical' | 'horizontal'
