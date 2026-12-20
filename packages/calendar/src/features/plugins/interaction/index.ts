// Public entry for `@ilamy/calendar/plugins/interaction`.
export type { EventResizeMode } from '@ilamy/calendar'
export type { InteractionMode, InteractionPreview } from '@ilamy/calendar'
export { attachCalendarInteractions } from './pointer/calendar-pointer-engine'
export type {
	CalendarInteractionConfig,
	CalendarInteractionHandle,
	CalendarInteractionState,
} from '@/features/plugins/interaction/interaction.types'
export type {
	CellSlice,
	DragSelection,
	RawCell,
	SlotRectEntry,
	SnappedCell,
} from '@/features/plugins/interaction/interaction.types'
export {
	cellElementAt,
	computeSelectionRange,
	findSlotAtPointer,
	getCellBounds,
	isSameRegion,
	readCell,
	snapCellToPoint,
} from './cell-hit-test.utils'
export { isSelectionAllowed } from '@ilamy/calendar'
export type {
	ConstraintCheckOptions,
	PlacementCell,
	ResizeEdge,
	ResizeGranularity,
} from '@/features/plugins/interaction/interaction.types'
export {
	calculateMovePlacement,
	calculateResizePlacement,
	canDragEvent,
	getCellSpan,
	getPressedResizeEdge,
	getResourceUpdates,
	isPlacementAllowed,
	isTimeSlotDrop,
	resolveEventResizeEdges,
} from './event-placement.utils'
export { computeGrabOffset, getDragSegment } from './grab-offset.utils'
export type {
	DragSegment,
	GrabOffset,
	GrabOffsetInput,
} from '@/features/plugins/interaction/interaction.types'
export { NO_GRAB_OFFSET } from '@/features/plugins/interaction/interaction.constants'
export type { InteractionPluginOptions } from '@/features/plugins/interaction/interaction.types'
export { interactionPlugin } from './interaction-plugin'
export { createPointerGesture } from './pointer/pointer-gesture'
export type {
	PointerGestureHandle,
	PointerGestureOptions,
} from '@/features/plugins/interaction/interaction.types'
export {
	computeEdgeScroll,
	exceedsThreshold,
	intersectRect,
	unionRect,
} from './rect.utils'
export type {
	EdgeScrollOptions,
	PointerPoint,
	Rect,
} from '@/features/plugins/interaction/interaction.types'
export { findScrollContainer } from './scroll.utils'
