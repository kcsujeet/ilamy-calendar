import type {
	CalendarEvent,
	CellInfo,
	EventDelta,
	EventDropInfo,
	EventResizeMode,
	InteractionPreview,
	Resource,
	SelectionConstraintOptions,
	SnapDuration,
	ZonedDate,
} from '@ilamy/calendar'
import type { TimeAxis } from '@/utils/calendar-utils.types'

export interface RawCell {
	start: ZonedDate
	end: ZonedDate
	resourceId?: string
	allDay: boolean
	isAllDaySlot?: boolean
	snapMinutes?: number
	axis?: TimeAxis
	element: HTMLElement
}

export interface CellSlice {
	from: number
	to: number
}

export interface SnappedCell extends RawCell {
	slice?: CellSlice
}

export interface DragSelection {
	start: ZonedDate
	end: ZonedDate
	allDay: boolean
	resourceId?: string
}

export interface SlotRectEntry<T> {
	data: T
	element: Pick<HTMLElement, 'getBoundingClientRect'>
}

export type ResizeEdge = 'start' | 'end'

export type ResizeGranularity = 'slot' | 'day'

export interface PlacementCell {
	date?: ZonedDate
	hour?: number
	minute?: number
	slotDurationMinutes?: number
	snapMinutes?: number
	axis?: TimeAxis
	allDay?: boolean
	isAllDaySlot?: boolean
	resourceId?: string | number
}

export interface ConstraintCheckOptions extends SelectionConstraintOptions {
	disableNonBusinessHours?: boolean
	eventAllow?: (dropInfo: EventDropInfo, event: CalendarEvent) => boolean
}

export interface GrabOffset {
	minutes: number
	days: number
}

export interface DragSegment {
	start: ZonedDate
	end: ZonedDate
	axis: TimeAxis
	hiddenDays?: Set<number>
}

export interface GrabOffsetInput {
	activeEvent: CalendarEvent
	initialRect: Rect | null
	pointer: { x: number; y: number }
	segment: DragSegment
	slotDurationMinutes: number
}

export interface InteractionPluginOptions {
	/** Allow dragging events to a new time, day, or resource. @default true */
	draggableEvents?: boolean
	/** Which edges can resize an event: `'end'` (default), `'start'`, `'both'`, or `'none'`. @default 'end' */
	resizableEvents?: EventResizeMode
	/** Allow dragging across empty cells to select a range and create an event. @default false */
	dragToCreate?: boolean
	/** Finer snap interval in minutes for drags, resizes, and range selections. */
	snapDuration?: SnapDuration
}

export interface CalendarInteractionState extends ConstraintCheckOptions {
	events: CalendarEvent[]
	resources: Resource[]
	timezone: string
	hiddenDays?: Set<number>
	draggableEvents?: boolean
	resizableEvents?: EventResizeMode
	dragToCreate?: boolean
	slotDurationMinutes?: number
	snapDurationMinutes?: number
	scrollAxis?: 'x' | 'y' | 'both'
}

export interface CalendarInteractionConfig {
	root: HTMLElement
	getState: () => CalendarInteractionState
	resolveEvent?: (eventId: string) => CalendarEvent | undefined
	onEventClick?: (event: CalendarEvent) => void
	onPreviewChange?: (preview: InteractionPreview | null) => void
	onSelectionChange?: (
		selection: { startCell: SnappedCell; endCell: SnappedCell } | null
	) => void
	onMoveCommit?: (
		event: CalendarEvent,
		placement: EventDropInfo,
		info: { delta?: EventDelta; endDelta?: EventDelta }
	) => void
	onResizeCommit?: (
		event: CalendarEvent,
		placement: EventDropInfo,
		info: { delta?: EventDelta; endDelta?: EventDelta }
	) => void
	onRangeSelect?: (selection: CellInfo) => void
}

export interface CalendarInteractionHandle {
	destroy: () => void
}

export type ActivePayload =
	| {
			mode: 'resize'
			event: CalendarEvent
			edge: ResizeEdge
	  }
	| {
			mode: 'move'
			event: CalendarEvent
			barEl: HTMLElement
			grabOffset: GrabOffset
			fromResourceId: string | number | undefined
	  }
	| {
			mode: 'select'
			startCell: SnappedCell
	  }

export interface PointerGestureOptions<T> {
	/** Event target receiving initial pointerdown events (defaults to document). */
	target?: Document | HTMLElement
	/** Resolves payload for a press; return `null` to ignore the press. */
	resolvePress: (event: PointerEvent) => T | null
	/** Fired once a gesture transitions from pending to active drag. */
	onStart?: (payload: T) => void
	/** Fired whenever the pointer moves (or auto-scrolls) while active. */
	onMove: (point: PointerPoint, payload: T) => void
	/** Fired when an active drag finishes on pointerup. */
	onEnd: (payload: T) => void
	/** Fired when a press releases before activating a drag. */
	onTap?: (payload: T, event: PointerEvent, moved?: boolean) => void
	/** Fired when an active or pending gesture is aborted. */
	onCancel?: () => void
	/** Mouse/pen activation threshold in pixels (default 2; 0 activates immediately). */
	thresholdPx?: number
	/** Optional per-press threshold resolver overriding `thresholdPx`. */
	getThresholdPx?: (payload: T) => number
	/** Touch hold duration (ms) before drag activates so swipes still scroll. */
	longPressMs?: number
	/** Touch movement slop (px) before hold fires that aborts to scroll. */
	touchCancelSlopPx?: number
	/** Optional per-press edge auto-scroll axis lock. */
	getScrollAxis?: (payload: T) => 'x' | 'y' | 'both'
	/** Default edge auto-scroll axis lock when `getScrollAxis` is omitted. */
	scrollAxis?: 'x' | 'y' | 'both'
}

export interface PointerGestureHandle<T> {
	update: (next: PointerGestureOptions<T>) => void
	cancel: () => void
	destroy: () => void
}

export interface Rect {
	top: number
	left: number
	width: number
	height: number
}

export interface PointerPoint {
	clientX: number
	clientY: number
}

export interface EdgeScrollOptions {
	/** Distance (px) from a container edge that triggers auto-scroll. */
	edge: number
	/** Scroll step (px) applied per animation frame while in the edge zone. */
	speed: number
	/** Axis lock for auto-scroll ('y', 'x', or 'both'). Default 'both'. */
	axis?: 'x' | 'y' | 'both'
}
