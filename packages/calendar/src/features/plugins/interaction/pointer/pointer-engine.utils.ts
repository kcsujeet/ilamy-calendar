import type { CalendarInteractionState } from '@/features/plugins/interaction/interaction.types'
import { MINUTES_PER_HOUR } from '@/features/plugins/interaction/interaction.constants'
import {
	type CalendarEvent,
	diffDayAndTime,
	type EventDelta,
	type EventDropInfo,
	elapsedDiff,
	parseDate,
	type Resource,
	startOf,
	type ZonedDate,
} from '@ilamy/calendar'
import type { TimeAxis } from '@/utils/calendar-utils.types'
import type { SnappedCell } from '@/features/plugins/interaction/interaction.types'
import type { PlacementCell } from '@/features/plugins/interaction/interaction.types'
import { computeGrabOffset, getDragSegment } from '../grab-offset.utils'
import type {
	DragSegment,
	GrabOffset,
} from '@/features/plugins/interaction/interaction.types'
import { NO_GRAB_OFFSET } from '@/features/plugins/interaction/interaction.constants'

/** Runtime calendar state queried during pointer interactions. */
/** Configuration passed to `attachCalendarInteractions`. */
/** Handle returned by `attachCalendarInteractions`. */
export const findResourceById = (
	resources: Resource[],
	id: string | number | undefined
): Resource | undefined => {
	if (id === undefined) return undefined
	return resources.find((item) => String(item.id) === String(id))
}

export const snappedCellToPlacementCell = (
	cell: SnappedCell,
	state: CalendarInteractionState
): PlacementCell => {
	const hasTimeAxis = cell.axis !== undefined && !cell.allDay
	let hour: number | undefined
	let minute: number | undefined
	let slotDurationMinutes = state.slotDurationMinutes
	if (hasTimeAxis) {
		hour = cell.start.hour
		minute = cell.start.minute
		slotDurationMinutes = Math.max(
			1,
			elapsedDiff(cell.end, cell.start, 'minute')
		)
	}
	return {
		date: cell.start,
		hour,
		minute,
		slotDurationMinutes,
		snapMinutes: cell.snapMinutes ?? state.snapDurationMinutes,
		axis: cell.axis,
		allDay: cell.allDay,
		isAllDaySlot: cell.isAllDaySlot,
		resourceId: cell.resourceId,
	}
}

export const resolvePlacementResourceId = (
	rawId: string | undefined,
	resources: Resource[]
): string | number | undefined => {
	if (rawId === undefined) return undefined
	return findResourceById(resources, rawId)?.id ?? rawId
}

const resolveDragAxis = (
	barEl: HTMLElement,
	event: CalendarEvent
): TimeAxis => {
	const axisAttr = barEl.dataset.dragAxis
	if (axisAttr === 'horizontal' || axisAttr === 'vertical') return axisAttr
	return event.allDay ? 'horizontal' : 'vertical'
}

const resolveDragSlotMinutes = (
	axis: TimeAxis,
	state: CalendarInteractionState
): number => {
	if (axis !== 'vertical') return MINUTES_PER_HOUR
	return (
		state.snapDurationMinutes ?? state.slotDurationMinutes ?? MINUTES_PER_HOUR
	)
}

const resolveSegmentBound = (
	iso: string | undefined,
	fallback: ZonedDate,
	timezone: string
): ZonedDate => (iso ? parseDate(iso, timezone) : undefined) ?? fallback

export const buildGrabOffset = (
	event: CalendarEvent,
	barEl: HTMLElement,
	press: PointerEvent,
	state: CalendarInteractionState
): GrabOffset => {
	const start = parseDate(event.start, state.timezone)
	const end = parseDate(event.end, state.timezone)
	if (!(start && end)) return NO_GRAB_OFFSET
	const axis = resolveDragAxis(barEl, event)
	const segStart = resolveSegmentBound(
		barEl.dataset.segStart,
		start,
		state.timezone
	)
	const segEnd = resolveSegmentBound(barEl.dataset.segEnd, end, state.timezone)
	const segment: DragSegment = getDragSegment(
		event,
		{ start: segStart, end: segEnd },
		axis,
		state.hiddenDays
	) ?? { start, end, axis, hiddenDays: state.hiddenDays }
	return computeGrabOffset({
		activeEvent: event,
		initialRect: barEl.getBoundingClientRect(),
		pointer: { x: press.clientX, y: press.clientY },
		segment,
		slotDurationMinutes: resolveDragSlotMinutes(axis, state),
	})
}

export const computeEventDeltas = (
	event: CalendarEvent,
	nextStart: ZonedDate,
	nextEnd: ZonedDate,
	allDayDrop: boolean | undefined,
	timezone: string
): { delta?: EventDelta; endDelta?: EventDelta } => {
	const prevStart = parseDate(event.start, timezone)
	const prevEnd = parseDate(event.end, timezone)
	let deltaFromStart = prevStart
	if (prevStart && allDayDrop && !event.allDay) {
		deltaFromStart = startOf(prevStart, 'day')
	}
	let delta: EventDelta | undefined
	if (deltaFromStart) delta = diffDayAndTime(deltaFromStart, nextStart)
	let endDelta: EventDelta | undefined
	if (prevEnd) endDelta = diffDayAndTime(prevEnd, nextEnd)
	return { delta, endDelta }
}

const timestampsDiffer = (a: string, b: string, timezone: string): boolean => {
	const left = parseDate(a, timezone)
	const right = parseDate(b, timezone)
	if (!(left && right)) return true
	return left.epochMilliseconds !== right.epochMilliseconds
}

const haveDifferentResourceIds = (
	prev: readonly (string | number)[] | undefined,
	next: readonly (string | number)[] | undefined
): boolean => {
	if (!next) return false
	if (!prev) return true
	if (prev.length !== next.length) return true
	return prev.some((id, idx) => String(id) !== String(next.at(idx)))
}

export const isDropChanged = (
	event: CalendarEvent,
	drop: EventDropInfo,
	timezone: string
): boolean => {
	let resourceChanged =
		String(drop.resourceId ?? '') !== String(event.resourceId ?? '')
	if (event.resourceIds) {
		resourceChanged = haveDifferentResourceIds(
			event.resourceIds,
			drop.resourceIds
		)
	}
	return (
		timestampsDiffer(event.start, drop.start, timezone) ||
		timestampsDiffer(event.end, drop.end, timezone) ||
		Boolean(drop.allDay) !== Boolean(event.allDay) ||
		resourceChanged
	)
}

/**
 * Attaches a single unified pointer interaction engine (event move, resize, click,
 * and drag-to-create selection) to a calendar container element.
 */
