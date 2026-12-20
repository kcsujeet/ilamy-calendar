import type { VerticalLayoutInput } from '@/lib/layout/layout.types'
import type { CalendarEvent } from '@/types/calendar.types'
import { now, parseDate } from '@/utils/temporal/temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { wallClockDiff } from '@/utils/temporal/temporal-compare.utils'
import { createDayColumnSpanner } from './layout-columns.utils'
import type { ZonedBounds } from '@/lib/layout/layout.types'
import type {
	ColumnSpan,
	VerticalPositionedEvent,
} from '@/lib/layout/layout.types'

interface VisualSpan {
	startUnits: number
	endUnits: number
	isTruncatedStart: boolean
	isTruncatedEnd: boolean
}

interface ParsedEvent {
	event: CalendarEvent
	bounds: ZonedBounds
	visualSpan?: VisualSpan
}

type DayColumnSpanner = (bounds: ZonedBounds) => ColumnSpan | null

interface GridMetrics {
	days: ZonedDate[]
	gridStart: ZonedDate
	totalUnits: number
	gridType: 'day' | 'hour' | 'minute'
	spanDayColumns: DayColumnSpanner | null
	minEventDurationUnits: number
}

const VISUAL_SPAN_EPSILON = 1e-9

const resolveVerticalVisualSpan = (
	bounds: ZonedBounds,
	{ gridStart, totalUnits, gridType, minEventDurationUnits }: GridMetrics
): VisualSpan | null => {
	const rawStart = wallClockDiff(bounds.start, gridStart, gridType)
	const rawEnd = wallClockDiff(bounds.end, gridStart, gridType)
	const isTruncatedStart = rawStart < 0
	const isTruncatedEnd = rawEnd > totalUnits
	const clippedStart = isTruncatedStart ? 0 : rawStart
	const clippedEnd = isTruncatedEnd ? totalUnits : rawEnd
	const rawVisibleDuration = Math.max(0, clippedEnd - clippedStart)
	if (rawVisibleDuration === 0) return null

	const needsMinExpansion = rawVisibleDuration < minEventDurationUnits
	let endUnits = clippedEnd
	if (needsMinExpansion) {
		endUnits = Math.min(totalUnits, clippedStart + minEventDurationUnits)
	}
	return {
		startUnits: clippedStart,
		endUnits,
		isTruncatedStart,
		isTruncatedEnd,
	}
}

const clusterOverlappingEvents = (
	sortedEvents: ParsedEvent[]
): ParsedEvent[][] => {
	const clusters: ParsedEvent[][] = []
	let currentCluster: ParsedEvent[] = []
	let lastVisualEnd: number | null = null
	for (const parsedEvent of sortedEvents) {
		const span = parsedEvent.visualSpan
		if (!span) continue
		const startsAfterCluster =
			lastVisualEnd !== null &&
			span.startUnits >= lastVisualEnd - VISUAL_SPAN_EPSILON
		if (startsAfterCluster && currentCluster.length > 0) {
			clusters.push(currentCluster)
			currentCluster = []
		}
		currentCluster.push(parsedEvent)
		if (lastVisualEnd === null) lastVisualEnd = span.endUnits
		else lastVisualEnd = Math.max(lastVisualEnd, span.endUnits)
	}
	if (currentCluster.length > 0) {
		clusters.push(currentCluster)
	}
	return clusters
}

const clusterOverlappingDayRows = (
	sortedEvents: ParsedEvent[],
	spanDayColumns: DayColumnSpanner
): ParsedEvent[][] => {
	const clusters: ParsedEvent[][] = []
	let currentCluster: ParsedEvent[] = []
	let lastEndCol = -1
	for (const parsedEvent of sortedEvents) {
		const span = spanDayColumns(parsedEvent.bounds)
		if (!span) continue
		if (span.startCol > lastEndCol && currentCluster.length > 0) {
			clusters.push(currentCluster)
			currentCluster = []
		}
		currentCluster.push(parsedEvent)
		lastEndCol = Math.max(lastEndCol, span.endCol)
	}
	if (currentCluster.length > 0) {
		clusters.push(currentCluster)
	}
	return clusters
}

interface TopHeight {
	top: number
	height: number
	isTruncatedStart: boolean
	isTruncatedEnd: boolean
}

const computeDayRowsTopHeight = (
	bounds: ZonedBounds,
	dayCount: number,
	spanDayColumns: DayColumnSpanner
): TopHeight | null => {
	const span = spanDayColumns(bounds)
	if (!span) return null
	const rowCount = span.endCol - span.startCol + 1
	return {
		top: (span.startCol / dayCount) * 100,
		height: (rowCount / dayCount) * 100,
		isTruncatedStart: span.isTruncatedStart,
		isTruncatedEnd: span.isTruncatedEnd,
	}
}

const computeTopHeight = (
	item: ParsedEvent,
	metrics: GridMetrics
): TopHeight | null => {
	if (metrics.spanDayColumns) {
		return computeDayRowsTopHeight(
			item.bounds,
			metrics.days.length,
			metrics.spanDayColumns
		)
	}
	const span = item.visualSpan
	if (!span) return null
	const visualDuration = span.endUnits - span.startUnits
	if (visualDuration <= 0) return null
	return {
		top: (span.startUnits / metrics.totalUnits) * 100,
		height: (visualDuration / metrics.totalUnits) * 100,
		isTruncatedStart: span.isTruncatedStart,
		isTruncatedEnd: span.isTruncatedEnd,
	}
}

const MAX_OFFSET_PERCENT_BY_COUNT: Record<number, number> = {
	2: 25,
	3: 50,
	4: 60,
}
const DEFAULT_MAX_OFFSET_PERCENT = 70
const getMaxOffsetPercent = (count: number): number =>
	MAX_OFFSET_PERCENT_BY_COUNT[count] ?? DEFAULT_MAX_OFFSET_PERCENT

const placeCluster = (
	cluster: ParsedEvent[],
	metrics: GridMetrics
): VerticalPositionedEvent[] => {
	const onlyItem = cluster.length === 1 ? cluster.at(0) : undefined
	if (onlyItem) {
		const pos = computeTopHeight(onlyItem, metrics)
		if (!pos) return []
		return [
			{ kind: 'vertical', event: onlyItem.event, left: 0, width: 100, ...pos },
		]
	}

	const sortedCluster = cluster.toSorted((a, b) => {
		const aDuration =
			a.bounds.end.epochMilliseconds - a.bounds.start.epochMilliseconds
		const bDuration =
			b.bounds.end.epochMilliseconds - b.bounds.start.epochMilliseconds
		const durDiff = bDuration - aDuration
		if (durDiff !== 0) {
			return durDiff
		}
		return a.bounds.start.epochMilliseconds - b.bounds.start.epochMilliseconds
	})

	const count = sortedCluster.length
	const offsetPerEvent =
		count > 1 ? getMaxOffsetPercent(count) / (count - 1) : 0
	const placed: VerticalPositionedEvent[] = []

	for (let index = 0; index < count; index++) {
		const parsedEvent = sortedCluster.at(index)
		if (!parsedEvent) continue
		const pos = computeTopHeight(parsedEvent, metrics)
		if (!pos) continue
		const left = index === 0 ? 0 : offsetPerEvent * index
		placed.push({
			kind: 'vertical',
			event: parsedEvent.event,
			...pos,
			left,
			width: 100 - left,
			zIndex: index + 1,
		})
	}
	return placed
}

const resolveSafeMinDuration = (
	isDayGrid: boolean,
	minEventDurationUnits: number | undefined
): number => {
	const isPositiveFinite =
		minEventDurationUnits !== undefined &&
		Number.isFinite(minEventDurationUnits) &&
		minEventDurationUnits > 0
	return !isDayGrid && isPositiveFinite ? minEventDurationUnits : 0
}

const parseVerticalEvents = (
	events: CalendarEvent[],
	zone: string | undefined,
	metrics: GridMetrics
): ParsedEvent[] => {
	const parsedEvents: ParsedEvent[] = []
	for (const event of events) {
		const start = parseDate(event.start, zone)
		const end = parseDate(event.end, zone)
		if (!start || !end) continue
		const bounds = { start, end }
		if (metrics.spanDayColumns) {
			parsedEvents.push({ event, bounds })
			continue
		}
		const visualSpan = resolveVerticalVisualSpan(bounds, metrics)
		if (!visualSpan) continue
		parsedEvents.push({ event, bounds, visualSpan })
	}
	return parsedEvents
}

/** Positions events inside a vertical day or hour grid column. */
export const layoutVertical = ({
	days,
	gridType = 'hour',
	events,
	minEventDurationUnits,
}: VerticalLayoutInput): VerticalPositionedEvent[] => {
	const isDayGrid = gridType === 'day'
	const zone = days.at(0)?.timeZoneId
	let drawnEvents = events
	if (!isDayGrid) drawnEvents = events.filter((event) => !event.allDay)

	const metrics: GridMetrics = {
		days,
		gridStart: days.at(0) ?? now(zone),
		totalUnits: days.length,
		gridType,
		spanDayColumns: isDayGrid ? createDayColumnSpanner(days) : null,
		minEventDurationUnits: resolveSafeMinDuration(
			isDayGrid,
			minEventDurationUnits
		),
	}

	const sortedEvents = parseVerticalEvents(drawnEvents, zone, metrics).toSorted(
		(a, b) =>
			a.bounds.start.epochMilliseconds - b.bounds.start.epochMilliseconds
	)

	if (sortedEvents.length === 0) {
		return []
	}

	let clusters: ParsedEvent[][]
	if (metrics.spanDayColumns) {
		clusters = clusterOverlappingDayRows(sortedEvents, metrics.spanDayColumns)
	} else {
		clusters = clusterOverlappingEvents(sortedEvents)
	}
	return clusters.flatMap((cluster) => placeCluster(cluster, metrics))
}
