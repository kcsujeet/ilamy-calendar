import type {
	PlacementCell,
	ResizeEdge,
	ConstraintCheckOptions,
} from '@/features/plugins/interaction/interaction.types'
import {
	add,
	type CalendarEvent,
	type EventDropInfo,
	type EventResizeEdges,
	type EventResizeMode,
	fromFields,
	isAfter,
	isRangeWithinBusinessHours,
	isSameInstant,
	parseDate,
	type Resource,
	startOf,
	wallClockMs,
	withTime,
	type ZonedDate,
} from '@ilamy/calendar'
import { getCellMinutes } from '@/utils/helpers.utils'
import type { GrabOffset } from '@/features/plugins/interaction/interaction.types'
import { NO_GRAB_OFFSET } from '@/features/plugins/interaction/interaction.constants'

/** Resize handle edge identifier. */
/** Resize granularity matching grid representation. */
/** Target cell descriptor accepted by move and resize placement helpers. */
/** Options evaluated when checking drag/resize/selection constraints. */
const HOUR_MS = 3_600_000
const DEFAULT_TIMED_DURATION_MS = HOUR_MS

/** Whether `cell` identifies a time-grid slot rather than a whole-day cell. */
export const isTimeSlotDrop = (cell: PlacementCell): boolean =>
	cell.hour !== undefined

const getWallClockLength = (start: ZonedDate, end: ZonedDate): number =>
	wallClockMs(end) - wallClockMs(start)

const addWallClockLength = (
	start: ZonedDate,
	wallClockLength: number
): ZonedDate => {
	const endWall = new Date(wallClockMs(start) + wallClockLength)
	return fromFields(
		{
			year: endWall.getUTCFullYear(),
			month: endWall.getUTCMonth() + 1,
			day: endWall.getUTCDate(),
			hour: endWall.getUTCHours(),
			minute: endWall.getUTCMinutes(),
			second: endWall.getUTCSeconds(),
			millisecond: endWall.getUTCMilliseconds(),
		},
		start.timeZoneId
	)
}

const resolveDayDropPlacement = (
	targetDate: ZonedDate,
	cell: PlacementCell,
	eventStart: ZonedDate,
	eventIsAllDay: boolean,
	keepingLength: (start: ZonedDate) => { start: ZonedDate; end: ZonedDate }
): { start: ZonedDate; end: ZonedDate; allDay: boolean } => {
	const dropsOnAllDayRow = cell.isAllDaySlot ?? cell.allDay === true
	if (dropsOnAllDayRow || eventIsAllDay) {
		const dayStart = startOf(targetDate, 'day')
		if (!eventIsAllDay) {
			return {
				start: dayStart,
				end: startOf(add(targetDate, 1, 'day'), 'day'),
				allDay: true,
			}
		}
		return { ...keepingLength(dayStart), allDay: true }
	}
	const keptTimeOfDay = withTime(targetDate, {
		hour: eventStart.hour,
		minute: eventStart.minute,
		second: eventStart.second,
		millisecond: eventStart.millisecond,
	})
	return { ...keepingLength(keptTimeOfDay), allDay: false }
}

/**
 * Calculates candidate `start`, `end`, and `allDay` for moving `activeEvent`
 * onto `cell`, preserving wall-clock span and `grabOffset`.
 */
export const calculateMovePlacement = (
	activeEvent: CalendarEvent,
	cell: PlacementCell,
	grabOffset: GrabOffset = NO_GRAB_OFFSET
): { start: ZonedDate; end: ZonedDate; allDay: boolean } => {
	const { date, hour = 0, minute = 0 } = cell
	const zone = date?.timeZoneId
	const eventStart = parseDate(activeEvent.start, zone)
	const eventEnd = parseDate(activeEvent.end, zone)
	if (!(date && eventStart && eventEnd)) {
		throw new Error('Cannot calculate drop times without valid date and event')
	}

	const eventIsAllDay = Boolean(activeEvent.allDay)
	const wallClockLength = getWallClockLength(eventStart, eventEnd)
	const keepingLength = (start: ZonedDate) => ({
		start,
		end: addWallClockLength(start, wallClockLength),
	})

	if (isTimeSlotDrop(cell)) {
		const slotTime = withTime(date, { hour, minute, second: 0, millisecond: 0 })
		if (eventIsAllDay) {
			return {
				start: slotTime,
				end: addWallClockLength(slotTime, DEFAULT_TIMED_DURATION_MS),
				allDay: false,
			}
		}
		const grabbedSlot = add(slotTime, -grabOffset.minutes, 'minute')
		return { ...keepingLength(grabbedSlot), allDay: false }
	}

	const targetDate = add(date, -grabOffset.days, 'day')
	return resolveDayDropPlacement(
		targetDate,
		cell,
		eventStart,
		eventIsAllDay,
		keepingLength
	)
}

/** Reads `start` or `end` resize handle edge from an activator event target. */
export const getPressedResizeEdge = (
	activatorEvent: Event
): ResizeEdge | undefined => {
	const { target } = activatorEvent
	if (!(target instanceof Element)) {
		return undefined
	}
	const edge = target
		.closest('[data-resize-handle]')
		?.getAttribute('data-resize-handle')
	if (edge === 'start' || edge === 'end') {
		return edge
	}
	return undefined
}

const getSlotSpan = (
	cell: PlacementCell
): { start: ZonedDate; end: ZonedDate } | undefined => {
	const { date, hour = 0, minute, slotDurationMinutes } = cell
	if (!date) return undefined
	const slotMinutes = getCellMinutes(minute, slotDurationMinutes)
	const start = withTime(date, {
		hour,
		minute: minute ?? 0,
		second: 0,
		millisecond: 0,
	})
	return { start, end: add(start, slotMinutes, 'minute') }
}

/** Returns the `[start, end)` zoned bounds represented by a placement cell. */
export const getCellSpan = (
	cell: PlacementCell
): { start: ZonedDate; end: ZonedDate } | undefined => {
	if (!cell.date) return undefined
	if (isTimeSlotDrop(cell)) {
		return getSlotSpan(cell)
	}
	const start = startOf(cell.date, 'day')
	return { start, end: startOf(add(cell.date, 1, 'day'), 'day') }
}

const copyTimeOntoDate = (date: ZonedDate, source: ZonedDate): ZonedDate =>
	withTime(date, {
		hour: source.hour,
		minute: source.minute,
		second: source.second,
		millisecond: source.millisecond,
	})

const resolveDayResizeRange = (
	event: CalendarEvent,
	date: ZonedDate,
	edge: ResizeEdge,
	eventStart: ZonedDate,
	eventEnd: ZonedDate
): { start: ZonedDate; end: ZonedDate } => {
	if (edge === 'end') {
		const endsAtMidnight = isSameInstant(eventEnd, startOf(eventEnd, 'day'))
		const endsAtDayBoundary = Boolean(event.allDay) || endsAtMidnight
		if (endsAtDayBoundary) {
			return { start: eventStart, end: startOf(add(date, 1, 'day'), 'day') }
		}
		return { start: eventStart, end: copyTimeOntoDate(date, eventEnd) }
	}
	if (event.allDay) return { start: startOf(date, 'day'), end: eventEnd }
	return { start: copyTimeOntoDate(date, eventStart), end: eventEnd }
}

/**
 * Calculates candidate `start` and `end` when resizing an edge over `cell`,
 * returning `null` if start resizing is disallowed or the resulting span is empty.
 */
export const calculateResizePlacement = (
	event: CalendarEvent,
	cell: PlacementCell,
	edge: ResizeEdge,
	options?: { resizableFromStart?: boolean }
): { start: ZonedDate; end: ZonedDate } | null => {
	if (edge === 'start' && options?.resizableFromStart === false) {
		return null
	}
	const { date } = cell
	if (!date) return null
	const zone = date.timeZoneId
	const eventStart = parseDate(event.start, zone)
	const eventEnd = parseDate(event.end, zone)
	if (!(eventStart && eventEnd)) return null

	const slot = getSlotSpan(cell)
	let next: { start: ZonedDate; end: ZonedDate }
	if (isTimeSlotDrop(cell) && slot) {
		if (edge === 'end') next = { start: eventStart, end: slot.end }
		else next = { start: slot.start, end: eventEnd }
	} else {
		next = resolveDayResizeRange(event, date, edge, eventStart, eventEnd)
	}

	return isAfter(next.end, next.start) ? next : null
}

type ResourceId = string | number

/** Computes `resourceId` or `resourceIds` update when moving across resource lanes. */
export const getResourceUpdates = (
	activeEvent: CalendarEvent,
	fromResourceId: ResourceId | undefined,
	toResourceId: ResourceId | undefined
): Partial<CalendarEvent> => {
	if (toResourceId === undefined || fromResourceId === toResourceId) {
		return {}
	}
	if (!activeEvent.resourceIds) {
		return { resourceId: toResourceId }
	}
	const sourceIndex = activeEvent.resourceIds.indexOf(
		fromResourceId as ResourceId
	)
	if (sourceIndex === -1) {
		return {}
	}
	const resourceIds = activeEvent.resourceIds.slice()
	resourceIds.splice(sourceIndex, 1)
	if (!resourceIds.includes(toResourceId)) {
		resourceIds.push(toResourceId)
	}
	return { resourceIds }
}

/** Whether `event` may be moved given plugin `draggableEvents` and per-event overrides. */
export const canDragEvent = (
	event: CalendarEvent,
	draggableEvents = true
): boolean => event.startEditable ?? event.editable ?? draggableEvents

/** Resolves enabled start/end resize handles for `event` given `mode` and per-event overrides. */
export const resolveEventResizeEdges = (
	event: CalendarEvent,
	mode: EventResizeMode = 'end'
): EventResizeEdges => {
	const allowed = event.durationEditable ?? event.editable ?? mode !== 'none'
	if (!allowed) {
		return { start: false, end: false }
	}
	if (mode === 'none') {
		return { start: false, end: true }
	}
	return {
		start: mode === 'start' || mode === 'both',
		end: mode === 'end' || mode === 'both',
	}
}

/** Evaluates disabled cell, business-hours constraint, and `eventAllow` for a drop. */
export const isPlacementAllowed = (
	event: CalendarEvent,
	dropInfo: EventDropInfo,
	options: ConstraintCheckOptions,
	timezone: string,
	resource?: Resource
): boolean => {
	const start = parseDate(dropInfo.start, timezone)
	const end = parseDate(dropInfo.end, timezone)
	if (!(start && end)) return false

	if (
		options.isCellDisabled?.({
			start: dropInfo.start,
			end: dropInfo.end,
			resource,
			allDay: dropInfo.allDay,
		})
	) {
		return false
	}

	if (options.disableNonBusinessHours) {
		const effectiveHours = resource?.businessHours ?? options.businessHours
		const withinHours = isRangeWithinBusinessHours({
			start,
			end,
			allDay: dropInfo.allDay,
			businessHours: effectiveHours,
		})
		if (!withinHours) {
			return false
		}
	}

	return !options.eventAllow || options.eventAllow(dropInfo, event)
}
