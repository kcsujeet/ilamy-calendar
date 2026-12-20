import {
	type CalendarEvent,
	type CellInfo,
	type EventDropInfo,
	isSelectionAllowed,
	toOffsetIso,
} from '@ilamy/calendar'
import type { TimeAxis } from '@/utils/calendar-utils.types'
import { getCellBounds } from '../cell-hit-test.utils'
import type { SnappedCell } from '@/features/plugins/interaction/interaction.types'
import {
	canDragEvent,
	getPressedResizeEdge,
	resolveEventResizeEdges,
} from '../event-placement.utils'
import { NO_GRAB_OFFSET } from '@/features/plugins/interaction/interaction.constants'
import {
	commitEventMutation,
	commitSelectionRange,
	evaluateMoveDrop,
	evaluateResizeDrop,
	readSnappedAt,
	resolveSelectionCandidate,
} from '@/features/plugins/interaction/pointer/pointer-engine-evaluators.utils'
import type {
	ActivePayload,
	CalendarInteractionConfig,
	CalendarInteractionHandle,
	CalendarInteractionState,
} from '@/features/plugins/interaction/interaction.types'
import {
	buildGrabOffset,
	findResourceById,
	resolvePlacementResourceId,
} from '@/features/plugins/interaction/pointer/pointer-engine.utils'
import {
	MOVE_THRESHOLD_PX,
	RESIZE_THRESHOLD_PX,
	SELECT_THRESHOLD_PX,
} from '@/features/plugins/interaction/interaction.constants'
import { createPointerGesture } from './pointer-gesture'
import type { PointerGestureHandle } from '@/features/plugins/interaction/interaction.types'
import type { PointerPoint } from '@/features/plugins/interaction/interaction.types'

export const attachCalendarInteractions = (
	config: CalendarInteractionConfig
): CalendarInteractionHandle => {
	let lastDrop: EventDropInfo | null = null
	let lastAllowed = false
	let lastEndCell: SnappedCell | null = null
	let previousBodyCursor = ''
	let hasLockedCursor = false

	const setCursor = (cursor: string) => {
		if (!hasLockedCursor) {
			previousBodyCursor = document.body.style.cursor
			hasLockedCursor = true
		}
		document.body.style.cursor = cursor
	}

	const restoreCursor = () => {
		if (hasLockedCursor) {
			document.body.style.cursor = previousBodyCursor
			hasLockedCursor = false
		}
	}

	const clearPreview = () => {
		lastDrop = null
		lastAllowed = false
		restoreCursor()
		config.onPreviewChange?.(null)
	}

	const clearSessionState = () => {
		clearPreview()
		lastEndCell = null
		config.onSelectionChange?.(null)
	}

	const resolveEventById = (
		eventId: string | undefined,
		state: CalendarInteractionState
	): CalendarEvent | undefined => {
		if (!eventId) return undefined
		return (
			config.resolveEvent?.(eventId) ??
			state.events.find((entry) => String(entry.id) === eventId)
		)
	}

	const applyResizeCursor = (
		allowed: boolean,
		axis: TimeAxis | undefined
	): 'ew-resize' | 'ns-resize' | 'not-allowed' => {
		const resizeCursor = axis === 'horizontal' ? 'ew-resize' : 'ns-resize'
		if (!allowed) {
			setCursor('not-allowed')
			return 'not-allowed'
		}
		restoreCursor()
		return resizeCursor
	}

	const evaluateMove = (
		payload: Extract<ActivePayload, { mode: 'move' }>,
		point: PointerPoint,
		state: CalendarInteractionState
	) => {
		const outcome = evaluateMoveDrop(payload, point, state)
		if (!outcome) {
			lastDrop = null
			lastAllowed = false
			config.onPreviewChange?.(null)
			return
		}
		lastDrop = outcome.dropInfo
		lastAllowed = outcome.allowed
		setCursor(outcome.cursor)
		config.onPreviewChange?.(outcome.preview)
	}

	const evaluateResize = (
		payload: Extract<ActivePayload, { mode: 'resize' }>,
		point: PointerPoint,
		state: CalendarInteractionState
	) => {
		const outcome = evaluateResizeDrop(payload, point, state)
		if (outcome.status === 'ignore') return
		if (outcome.status === 'clear') {
			clearPreview()
			return
		}
		lastDrop = outcome.dropInfo
		lastAllowed = outcome.allowed
		const cursor = applyResizeCursor(outcome.allowed, outcome.axis)
		config.onPreviewChange?.({
			mode: 'resize',
			eventId: payload.event.id,
			cellEl: outcome.cellEl,
			allowed: outcome.allowed,
			cursor,
			bounds: getCellBounds(outcome.snapped),
			start: outcome.start,
			end: outcome.end,
			allDay: outcome.dropInfo.allDay,
			resourceId: outcome.dropInfo.resourceId,
		})
	}

	const resolveResizePress = (
		downEvent: PointerEvent,
		barEl: HTMLElement,
		state: CalendarInteractionState
	): ActivePayload | null => {
		const edge = getPressedResizeEdge(downEvent)
		const event = resolveEventById(barEl.dataset.eventId, state)
		if (!(edge && event)) return null
		const edges = resolveEventResizeEdges(event, state.resizableEvents)
		if (!edges[edge]) return null
		downEvent.stopPropagation()
		return { mode: 'resize', event, edge }
	}

	const resolveBarPress = (
		downEvent: PointerEvent,
		barEl: HTMLElement,
		state: CalendarInteractionState
	): ActivePayload | null => {
		const event = resolveEventById(barEl.dataset.eventId, state)
		if (!event) return null
		const rawFromResourceId =
			barEl.closest<HTMLElement>('[data-resource-id]')?.dataset.resourceId
		const fromResourceId =
			resolvePlacementResourceId(rawFromResourceId, state.resources) ??
			event.resourceId
		let grabOffset = NO_GRAB_OFFSET
		if (canDragEvent(event, state.draggableEvents)) {
			grabOffset = buildGrabOffset(event, barEl, downEvent, state)
		}
		return { mode: 'move', event, barEl, grabOffset, fromResourceId }
	}

	const resolveCellPress = (
		target: Element,
		downEvent: PointerEvent,
		state: CalendarInteractionState
	): ActivePayload | null => {
		if (!state.dragToCreate) return null
		const startCell = readSnappedAt(
			target,
			{ clientX: downEvent.clientX, clientY: downEvent.clientY },
			state
		)
		if (!startCell) return null
		const cellInfo: CellInfo = {
			start: toOffsetIso(startCell.start),
			end: toOffsetIso(startCell.end),
			allDay: startCell.allDay,
			resource: findResourceById(state.resources, startCell.resourceId),
		}
		if (!isSelectionAllowed(cellInfo, state, state.timezone)) return null
		return { mode: 'select', startCell }
	}

	const gesture: PointerGestureHandle<ActivePayload> =
		createPointerGesture<ActivePayload>({
			target: config.root,
			getThresholdPx: (payload) => {
				if (payload.mode === 'resize') return RESIZE_THRESHOLD_PX
				if (payload.mode === 'move') return MOVE_THRESHOLD_PX
				return SELECT_THRESHOLD_PX
			},
			getScrollAxis: () => config.getState().scrollAxis ?? 'both',
			resolvePress: (downEvent) => {
				const target = downEvent.target
				if (!(target instanceof Element)) return null
				const state = config.getState()
				let handleEl: HTMLElement | null = null
				if (downEvent.pointerType !== 'touch') {
					handleEl = target.closest<HTMLElement>('[data-resize-handle]')
				}
				const barEl = target.closest<HTMLElement>('[data-event-id]')
				if (handleEl && barEl) {
					return resolveResizePress(downEvent, barEl, state)
				}
				if (barEl) return resolveBarPress(downEvent, barEl, state)
				return resolveCellPress(target, downEvent, state)
			},
			onStart: (payload) => {
				lastDrop = null
				lastAllowed = false
				if (payload.mode === 'select') {
					lastEndCell = payload.startCell
					config.onSelectionChange?.({
						startCell: payload.startCell,
						endCell: payload.startCell,
					})
					return
				}
				const curState = config.getState()
				let allowed = canDragEvent(payload.event, curState.draggableEvents)
				if (payload.mode === 'resize') {
					const edges = resolveEventResizeEdges(
						payload.event,
						curState.resizableEvents
					)
					allowed = edges[payload.edge]
				}
				if (!allowed) gesture.cancel()
			},
			onMove: (point, payload) => {
				const state = config.getState()
				if (payload.mode === 'move') {
					if (canDragEvent(payload.event, state.draggableEvents)) {
						evaluateMove(payload, point, state)
					}
					return
				}
				if (payload.mode === 'resize') {
					evaluateResize(payload, point, state)
					return
				}
				const candidate = resolveSelectionCandidate(payload, point, state)
				if (candidate) lastEndCell = candidate
				config.onSelectionChange?.({
					startCell: payload.startCell,
					endCell: lastEndCell ?? payload.startCell,
				})
			},
			onTap: (payload, _event, moved) => {
				if (payload.mode === 'move') {
					config.onEventClick?.(payload.event)
				} else if (payload.mode === 'resize' && !moved) {
					config.onEventClick?.(payload.event)
				}
			},
			onEnd: (payload) => {
				const state = config.getState()
				const drop = lastDrop
				const allowed = lastAllowed
				const endCell = lastEndCell
				clearSessionState()
				if (payload.mode === 'select') {
					commitSelectionRange(config, payload, endCell, state)
					return
				}
				if (drop && allowed) commitEventMutation(config, payload, drop, state)
			},
			onCancel: clearSessionState,
		})

	return {
		destroy: () => {
			gesture.destroy()
			clearSessionState()
		},
	}
}
