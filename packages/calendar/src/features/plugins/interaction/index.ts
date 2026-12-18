// Public entry for `@ilamy/calendar/plugins/interaction`.
export type { EventResizeMode } from '@ilamy/calendar'
export {
	attachCalendarInteractions,
	type CalendarInteractionConfig,
	type CalendarInteractionHandle,
	type CalendarInteractionState,
	type InteractionMode,
	type InteractionPreview,
} from './calendar-pointer-engine'
export {
	type CellSlice,
	cellElementAt,
	computeSelectionRange,
	type DragSelection,
	findSlotAtPointer,
	getCellBounds,
	isSameRegion,
	type RawCell,
	readCell,
	type SlotRectEntry,
	type SnappedCell,
	snapCellToPoint,
} from './cell-hit-test.utils'
export {
	type ConstraintCheckOptions,
	calculateMovePlacement,
	calculateResizePlacement,
	canDragEvent,
	computeGrabOffset,
	type DragSegment,
	type GrabOffset,
	getCellSpan,
	getDragSegment,
	getPressedResizeEdge,
	getResourceUpdates,
	isPlacementAllowed,
	isSelectionAllowed,
	isTimeSlotDrop,
	NO_GRAB_OFFSET,
	type PlacementCell,
	type ResizeEdge,
	type ResizeGranularity,
	resolveEventResizeEdges,
} from './event-placement.utils'
export {
	type InteractionPluginOptions,
	interactionPlugin,
} from './interaction-plugin'
export {
	createPointerGesture,
	type PointerGestureHandle,
	type PointerGestureOptions,
} from './pointer-gesture'
export {
	computeEdgeScroll,
	type EdgeScrollOptions,
	exceedsThreshold,
	intersectRect,
	type PointerPoint,
	type Rect,
	unionRect,
} from './rect.utils'
export { findScrollContainer } from './scroll.utils'
