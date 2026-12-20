import type { CalendarEvent } from '@/types/calendar.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

interface PositionedEventBase {
	event: CalendarEvent
	left: number
	width: number
	isTruncatedStart: boolean
	isTruncatedEnd: boolean
}

export interface ZonedBounds {
	start: ZonedDate
	end: ZonedDate
}

export interface VerticalPositionedEvent extends PositionedEventBase {
	kind: 'vertical'
	top: number
	height: number
	isTruncatedStart: boolean
	isTruncatedEnd: boolean
	zIndex?: number
}

export interface ColumnSpan {
	startCol: number
	endCol: number
	isTruncatedStart: boolean
	isTruncatedEnd: boolean
	spansMultipleUnits: boolean
}

export interface HorizontalPositionedEvent extends PositionedEventBase {
	kind: 'horizontal'
	row: number
	isTruncatedStart: boolean
	isTruncatedEnd: boolean
}

export interface HorizontalCellLayout {
	events: CalendarEvent[]
	rowCount: number
	hiddenCount: number
}

export interface HorizontalLayoutInput {
	days: ZonedDate[]
	events: CalendarEvent[]
	dayMaxEvents: number
	gridType?: 'day' | 'hour'
}

export interface HorizontalLayoutResult {
	positionedEvents: HorizontalPositionedEvent[]
	columnLayouts: HorizontalCellLayout[]
}

export interface VerticalLayoutInput {
	days: ZonedDate[]
	gridType?: 'day' | 'hour' | 'minute'
	events: CalendarEvent[]
	/** Minimum visual length in `gridType` units (non-day grids only), applied before overlap clustering and capped at the column end. */
	minEventDurationUnits?: number
}
