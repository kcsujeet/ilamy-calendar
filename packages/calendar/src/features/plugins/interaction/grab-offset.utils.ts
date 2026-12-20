import type {
	DragSegment,
	GrabOffset,
	GrabOffsetInput,
} from '@/features/plugins/interaction/interaction.types'
import { NO_GRAB_OFFSET } from '@/features/plugins/interaction/interaction.constants'
import {
	add,
	elapsedDiff,
	getFields,
	isAfter,
	isBefore,
	parseDate,
	startOf,
	wallClockDiff,
	type ZonedDate,
} from '@ilamy/calendar'
import type { Rect } from '@/features/plugins/interaction/interaction.types'

/** Grab offset from event start into the pressed drag segment. */
/** Zero grab offset (preserves exact cell start on drop). */
/** Segment bounds and axis along which a bar was grabbed. */
/** Clips an event range to a visible segment bounds and axis for grab math. */
export const getDragSegment = (
	event: { start: string; end: string },
	range: { start: ZonedDate | undefined; end: ZonedDate | undefined },
	axis: DragSegment['axis'],
	hiddenDays?: Set<number>
): DragSegment | undefined => {
	if (!(range.start && range.end)) {
		return undefined
	}
	const zone = range.start.timeZoneId
	const eventStart = parseDate(event.start, zone)
	const eventEnd = parseDate(event.end, zone)
	if (!(eventStart && eventEnd)) {
		return undefined
	}
	const start = isBefore(eventStart, range.start) ? range.start : eventStart
	const end = isAfter(eventEnd, range.end) ? range.end : eventEnd
	return { start, end, axis, hiddenDays }
}

const getFractionWithin = (
	pointer: number,
	rectStart: number,
	rectLength: number
): number => {
	const offset = Math.max(0, pointer - rectStart)
	return Math.min(1, offset / rectLength)
}

const getGrabbedDayColumn = (
	segment: DragSegment,
	fraction: number
): ZonedDate => {
	const firstColumn = startOf(segment.start, 'day')
	const lastColumn = startOf(add(segment.end, -1, 'millisecond'), 'day')
	const spanDays = Math.max(
		1,
		Math.round(wallClockDiff(lastColumn, firstColumn, 'day')) + 1
	)
	const spannedColumns = Array.from({ length: spanDays }, (_, offset) =>
		startOf(add(firstColumn, offset, 'day'), 'day')
	)
	const columns = spannedColumns.filter(
		(day) => !segment.hiddenDays?.has(getFields(day).dayOfWeek)
	)
	const grabbedIndex = Math.floor(fraction * columns.length)
	const clampedIndex = Math.min(Math.max(0, grabbedIndex), columns.length - 1)
	return columns.at(clampedIndex) ?? firstColumn
}

const getGrabbedMinutesInto = (
	eventStart: ZonedDate,
	eventEnd: ZonedDate,
	grabbedAt: ZonedDate,
	slotDurationMinutes: number
): number => {
	const eventMinutes = elapsedDiff(eventEnd, eventStart, 'minute')
	const lastSlotStart = Math.max(0, eventMinutes - slotDurationMinutes)
	const grabbedMinutes = elapsedDiff(grabbedAt, eventStart, 'minute')
	const snapped =
		Math.floor(grabbedMinutes / slotDurationMinutes) * slotDurationMinutes
	return Math.min(Math.max(0, snapped), lastSlotStart)
}

const getGrabbedDaysInto = (
	eventStart: ZonedDate,
	eventEnd: ZonedDate,
	grabbedAt: ZonedDate
): number => {
	const firstDay = startOf(eventStart, 'day')
	const lastDay = startOf(add(eventEnd, -1, 'millisecond'), 'day')
	const occupiedDays = Math.max(
		0,
		Math.round(wallClockDiff(lastDay, firstDay, 'day'))
	)
	const grabbedDays = Math.round(
		wallClockDiff(startOf(grabbedAt, 'day'), firstDay, 'day')
	)
	return Math.min(Math.max(0, grabbedDays), occupiedDays)
}

/** Input parameters for `computeGrabOffset`. */
const readAxisMetrics = (
	axis: DragSegment['axis'],
	pointer: { x: number; y: number },
	initialRect: Rect | null
): { coord: number; rectStart: number; rectLength: number } | null => {
	const isVertical = axis === 'vertical'
	const coord = isVertical ? pointer.y : pointer.x
	const rectStart = isVertical ? initialRect?.top : initialRect?.left
	const rectLength = isVertical ? initialRect?.height : initialRect?.width
	if (rectStart === undefined || rectLength === undefined || rectLength <= 0) {
		return null
	}
	return { coord, rectStart, rectLength }
}

/** Computes how far into the dragged event the pointer pressed it. */
export const computeGrabOffset = ({
	activeEvent,
	initialRect,
	pointer,
	segment,
	slotDurationMinutes,
}: GrabOffsetInput): GrabOffset => {
	const metrics = readAxisMetrics(segment.axis, pointer, initialRect)
	if (!metrics) return NO_GRAB_OFFSET

	const zone = segment.start.timeZoneId
	const eventStart = parseDate(activeEvent.start, zone)
	const eventEnd = parseDate(activeEvent.end, zone)
	if (!(eventStart && eventEnd)) return NO_GRAB_OFFSET

	const fraction = getFractionWithin(
		metrics.coord,
		metrics.rectStart,
		metrics.rectLength
	)
	const segmentMinutes = elapsedDiff(segment.end, segment.start, 'minute')
	const grabbedAt = add(
		segment.start,
		Math.round(fraction * segmentMinutes),
		'minute'
	)
	const columnDay = getGrabbedDayColumn(segment, fraction)
	const drawsDayColumns =
		segment.axis !== 'vertical' || Boolean(segment.hiddenDays)
	const grabbedDayAt = drawsDayColumns ? columnDay : grabbedAt

	return {
		minutes: getGrabbedMinutesInto(
			eventStart,
			eventEnd,
			grabbedAt,
			slotDurationMinutes
		),
		days: getGrabbedDaysInto(eventStart, eventEnd, grabbedDayAt),
	}
}
