import type {
	CalendarEvent,
	CalendarPlugin,
	EventResizeMode,
	PluginInteractionAttachConfig,
	PluginInteractionOptionsState,
	SnapDuration,
} from '@ilamy/calendar'
import { attachCalendarInteractions } from './calendar-pointer-engine'
import { canDragEvent, resolveEventResizeEdges } from './event-placement.utils'
import {
	applyPreviewHighlight,
	applySelectionHighlight,
	clearHighlights,
} from './preview-highlights.utils'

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

/**
 * Opt-in pointer interaction plugin enabling event drag-and-drop, edge resizing,
 * and optional drag-to-create range selection across all 5 framework adapters.
 * Without this plugin, calendars stay read-only to pointer drags (plain click
 * callbacks remain active in core).
 */
export const interactionPlugin = (
	options: InteractionPluginOptions = {}
): CalendarPlugin => {
	const resolvedOptions: PluginInteractionOptionsState = {
		draggableEvents: options.draggableEvents ?? true,
		resizableEvents: options.resizableEvents ?? 'end',
		dragToCreate: options.dragToCreate ?? false,
		snapDuration: options.snapDuration,
	}

	return {
		name: 'interaction',
		interaction: {
			snapDuration: resolvedOptions.snapDuration,
			canDragEvent: (event: CalendarEvent) =>
				canDragEvent(event, resolvedOptions.draggableEvents),
			getResizeEdges: (event: CalendarEvent) =>
				resolveEventResizeEdges(event, resolvedOptions.resizableEvents),
			getOptions: () => resolvedOptions,
			attach: (config: PluginInteractionAttachConfig) => {
				const handle = attachCalendarInteractions({
					root: config.root,
					resolveEvent: config.resolveEvent,
					getState: () => {
						const hostState = config.getHostState()
						const liveOpts =
							config.getInteraction()?.getOptions() ?? resolvedOptions
						return {
							...hostState,
							draggableEvents: liveOpts.draggableEvents,
							resizableEvents: liveOpts.resizableEvents,
							dragToCreate: liveOpts.dragToCreate,
							snapDurationMinutes: liveOpts.snapDuration,
						}
					},
					onEventClick: config.onEventClick,
					onPreviewChange: (preview) => {
						config.onPreviewChange(preview)
						if (preview) {
							applyPreviewHighlight(config.root, preview)
						} else {
							clearHighlights(config.root)
						}
					},
					onSelectionChange: (selection) => {
						if (selection) {
							applySelectionHighlight(
								config.root,
								selection.startCell,
								selection.endCell
							)
						} else {
							clearHighlights(config.root)
						}
					},
					onMoveCommit: config.onMoveCommit,
					onResizeCommit: config.onResizeCommit,
					onRangeSelect: config.onRangeSelect,
				})

				return {
					destroy: () => {
						handle.destroy()
						clearHighlights(config.root)
					},
				}
			},
		},
	}
}
