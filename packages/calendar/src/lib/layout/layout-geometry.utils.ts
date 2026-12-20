import type {
	HorizontalPositionedEvent,
	VerticalPositionedEvent,
} from '@/lib/layout/layout.types'
import type { StyleRecord } from '@/types/calendar.types'

/** Structural inline positioning for a horizontal bar (CSS-library-agnostic). */
export const getHorizontalBarStyle = (
	positioned: HorizontalPositionedEvent,
	top: number,
	eventHeight: number
): StyleRecord => ({
	left: `calc(${positioned.left}% + var(--spacing, 0.25rem) * 0.5)`,
	width: `calc(${positioned.width}% - var(--spacing, 0.25rem) * 1)`,
	top: `${top}px`,
	height: `${eventHeight}px`,
})

/** Structural inline positioning for a vertical bar (CSS-library-agnostic). */
export const getVerticalBarStyle = (
	positioned: VerticalPositionedEvent
): StyleRecord => ({
	left: `${positioned.left}%`,
	width: `calc(${positioned.width}% - var(--spacing, 0.25rem) * 2)`,
	top: `${positioned.top}%`,
	height: `${positioned.height}%`,
})
