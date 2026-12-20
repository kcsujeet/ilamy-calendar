import {
	type CellInfo,
	type EventDelta,
	type EventDropInfo,
	elapsedDiff,
	isSelectionAllowed,
	parseDate,
	toOffsetIso,
	wallClockDiff,
} from '@ilamy/calendar'
import { resolveSnapDuration } from '@/utils/helpers.utils'
import type { TimeAxis } from '@/utils/calendar-utils.types'
import {
	cellElementAt,
	computeSelectionRange,
	getCellBounds,
	isSameRegion,
	readCell,
	snapCellToPoint,
} from '../cell-hit-test.utils'
import type { SnappedCell } from '@/features/plugins/interaction/interaction.types'
import {
	calculateMovePlacement,
	calculateResizePlacement,
	getResourceUpdates,
	isPlacementAllowed,
	resolveEventResizeEdges,
} from '../event-placement.utils'
import type {
	ActivePayload,
	CalendarInteractionConfig,
	CalendarInteractionState,
} from '@/features/plugins/interaction/interaction.types'
import {
	computeEventDeltas,
	findResourceById,
	isDropChanged,
	resolvePlacementResourceId,
	snappedCellToPlacementCell,
} from '@/features/plugins/interaction/pointer/pointer-engine.utils'
import { ZERO_DELTA } from '@/features/plugins/interaction/interaction.constants'
import type { PointerPoint } from '@/features/plugins/interaction/interaction.types'

export const readSnappedAt = (
	el: Element | null,
	point: PointerPoint,
	state: CalendarInteractionState
): SnappedCell | null => {
	const raw = readCell(el, state.timezone)
	if (!raw) return null
	if (raw.axis && raw.snapMinutes === undefined && state.snapDurationMinutes) {
		const cellMinutes = Math.max(1, elapsedDiff(raw.end, raw.start, 'minute'))
		const effectiveSnap = resolveSnapDuration(
			state.snapDurationMinutes,
			cellMinutes
		)
		if (effectiveSnap < cellMinutes) {
			raw.snapMinutes = effectiveSnap
		}
	}
	return snapCellToPoint(raw, point)
}

export const evaluateMoveDrop = (
	payload: Extract<ActivePayload, { mode: 'move' }>,
	point: PointerPoint,
	state: CalendarInteractionState
) => {
	const cellEl = cellElementAt(point)
	const snapped = readSnappedAt(cellEl, point, state)
	if (!(cellEl instanceof HTMLElement && snapped)) return null
	const targetResourceId = resolvePlacementResourceId(
		snapped.resourceId,
		state.resources
	)
	const cell = snappedCellToPlacementCell(snapped, state)
	const { start, end, allDay } = calculateMovePlacement(
		payload.event,
		cell,
		payload.grabOffset
	)
	const resourceUpdates = getResourceUpdates(
		payload.event,
		payload.fromResourceId,
		targetResourceId
	)
	const dropInfo: EventDropInfo = {
		start: toOffsetIso(start),
		end: toOffsetIso(end),
		allDay,
		resourceId: targetResourceId ?? payload.event.resourceId,
	}
	if (resourceUpdates.resourceIds) {
		dropInfo.resourceIds = resourceUpdates.resourceIds
	}
	const targetResource = findResourceById(state.resources, dropInfo.resourceId)
	const allowed = isPlacementAllowed(
		payload.event,
		dropInfo,
		state,
		state.timezone,
		targetResource
	)
	const cursor = allowed ? ('grabbing' as const) : ('not-allowed' as const)
	return {
		dropInfo,
		allowed,
		cursor,
		preview: {
			mode: 'move' as const,
			eventId: payload.event.id,
			cellEl,
			allowed,
			cursor,
			bounds: getCellBounds(snapped),
			start,
			end,
			allDay,
			resourceId: dropInfo.resourceId,
		},
	}
}

export const evaluateResizeDrop = (
	payload: Extract<ActivePayload, { mode: 'resize' }>,
	point: PointerPoint,
	state: CalendarInteractionState
):
	| { status: 'ignore' }
	| { status: 'clear' }
	| {
			status: 'preview'
			dropInfo: EventDropInfo
			allowed: boolean
			axis: TimeAxis | undefined
			cellEl: HTMLElement
			snapped: SnappedCell
			start: NonNullable<ReturnType<typeof calculateResizePlacement>>['start']
			end: NonNullable<ReturnType<typeof calculateResizePlacement>>['end']
	  } => {
	const cellEl = cellElementAt(point)
	const snapped = readSnappedAt(cellEl, point, state)
	if (!(cellEl instanceof HTMLElement && snapped)) return { status: 'ignore' }
	let inSameComponent = !snapped.isAllDaySlot
	if (payload.event.allDay) inSameComponent = snapped.allDay
	if (!inSameComponent) return { status: 'clear' }
	const cell = snappedCellToPlacementCell(snapped, state)
	const edges = resolveEventResizeEdges(payload.event, state.resizableEvents)
	const next = calculateResizePlacement(payload.event, cell, payload.edge, {
		resizableFromStart: edges.start,
	})
	if (!next) return { status: 'clear' }
	const dropInfo: EventDropInfo = {
		start: toOffsetIso(next.start),
		end: toOffsetIso(next.end),
		allDay: Boolean(payload.event.allDay),
		resourceId: payload.event.resourceId,
	}
	const ownResource = findResourceById(
		state.resources,
		payload.event.resourceId
	)
	const allowed = isPlacementAllowed(
		payload.event,
		dropInfo,
		state,
		state.timezone,
		ownResource
	)
	return {
		status: 'preview',
		dropInfo,
		allowed,
		axis: cell.axis,
		cellEl,
		snapped,
		start: next.start,
		end: next.end,
	}
}

export const resolveSelectionCandidate = (
	payload: Extract<ActivePayload, { mode: 'select' }>,
	point: PointerPoint,
	state: CalendarInteractionState
): SnappedCell | null => {
	const cellEl = cellElementAt(point)
	const candidate = readSnappedAt(cellEl, point, state)
	if (!candidate || !isSameRegion(payload.startCell, candidate)) return null
	const range = computeSelectionRange(payload.startCell, candidate)
	const resource = findResourceById(state.resources, range.resourceId)
	const selectionInfo: CellInfo = {
		start: toOffsetIso(range.start),
		end: toOffsetIso(range.end),
		allDay: range.allDay,
		resource,
	}
	if (!isSelectionAllowed(selectionInfo, state, state.timezone)) return null
	return candidate
}

const pickResizeDeltas = (
	edge: 'start' | 'end',
	delta?: EventDelta,
	endDelta?: EventDelta
) => ({
	delta: edge === 'start' ? (delta ?? ZERO_DELTA) : ZERO_DELTA,
	endDelta: edge === 'end' ? (endDelta ?? ZERO_DELTA) : ZERO_DELTA,
})

export const commitSelectionRange = (
	config: CalendarInteractionConfig,
	payload: Extract<ActivePayload, { mode: 'select' }>,
	endCell: SnappedCell | null,
	state: CalendarInteractionState
) => {
	const selectionEnd = endCell ?? payload.startCell
	const range = computeSelectionRange(payload.startCell, selectionEnd)
	const selection: CellInfo = {
		start: toOffsetIso(range.start),
		end: toOffsetIso(range.end),
		allDay: range.allDay,
		resource: findResourceById(state.resources, range.resourceId),
	}
	const nonEmpty = wallClockDiff(range.end, range.start, 'minute') > 0
	if (nonEmpty && isSelectionAllowed(selection, state, state.timezone)) {
		config.onRangeSelect?.(selection)
	}
}

export const commitEventMutation = (
	config: CalendarInteractionConfig,
	payload: Exclude<ActivePayload, { mode: 'select' }>,
	drop: EventDropInfo,
	state: CalendarInteractionState
) => {
	if (!isDropChanged(payload.event, drop, state.timezone)) return
	const nextStart = parseDate(drop.start, state.timezone)
	const nextEnd = parseDate(drop.end, state.timezone)
	if (!(nextStart && nextEnd)) return
	const { delta, endDelta } = computeEventDeltas(
		payload.event,
		nextStart,
		nextEnd,
		drop.allDay,
		state.timezone
	)
	if (payload.mode === 'move') {
		config.onMoveCommit?.(payload.event, drop, { delta, endDelta })
		return
	}
	config.onResizeCommit?.(
		payload.event,
		drop,
		pickResizeDeltas(payload.edge, delta, endDelta)
	)
}
