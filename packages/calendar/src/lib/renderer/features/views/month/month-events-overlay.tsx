/** @jsxImportSource preact */
import {
	add,
	getHorizontalBarStyle,
	type HeadlessCalendarController,
	isSameDay,
	layoutHorizontal,
	type Resource,
	startOf,
} from '@/'
import type { HorizontalLayoutResult } from '@/lib/layout/layout.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { clipSegmentIsoRange } from '@/lib/renderer/utils/cell-slot.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { EventBar } from '../event-bar/event-bar'

import {
	MONTH_HEADER_OFFSET_PX,
	ROW_BAR_GAP_PX,
	ROW_BAR_HEIGHT_PX,
} from '@/lib/renderer/constants/renderer.constants'

const MonthOverlayEvent = ({
	pos,
	rowStart,
	rowEnd,
	rowBarHeight,
	rowBarGap,
	isPreview,
	controller,
	options,
	actions,
	formatters,
}: {
	pos: HorizontalLayoutResult['positionedEvents'][number]
	rowStart?: ZonedDate
	rowEnd?: ZonedDate
	rowBarHeight: number
	rowBarGap: number
	isPreview: boolean
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const rowTop = pos.row * (rowBarHeight + rowBarGap)
	const barStyle = getHorizontalBarStyle(pos, rowTop, rowBarHeight)
	const segment = {
		isStart: !pos.isTruncatedStart,
		isEnd: !pos.isTruncatedEnd,
	}
	const { evStart, evEnd, segStart, segEnd } = clipSegmentIsoRange({
		eventStart: pos.event.start,
		eventEnd: pos.event.end,
		timezone: controller.getState().timezone,
		rowStart,
		rowEnd,
	})
	const isSingleDayTimed =
		!pos.event.allDay &&
		Boolean(
			evStart && evEnd && isSameDay(evStart, add(evEnd, -1, 'millisecond'))
		)
	return (
		<div
			data-ilamy-part="event-wrapper"
			style={{
				...barStyle,
				...(isPreview ? { zIndex: 25, pointerEvents: 'none' } : undefined),
			}}
		>
			<EventBar
				actions={actions}
				axis="horizontal"
				compact
				controller={controller}
				disableResize={isSingleDayTimed}
				event={pos.event as DomCalendarEvent}
				formatters={formatters}
				isPreview={isPreview}
				options={options}
				segEnd={segEnd}
				segStart={segStart}
				segment={segment}
			/>
		</div>
	)
}

const resolveOverlayDragPreviewPositions = (
	dragPreviewEvent: DomCalendarEvent | null | undefined,
	days: ZonedDate[],
	resource?: Resource
) => {
	if (!dragPreviewEvent) return []
	if (
		resource &&
		String(dragPreviewEvent.resourceId ?? '') !== String(resource.id)
	) {
		return []
	}
	return layoutHorizontal({
		events: [dragPreviewEvent],
		days,
		dayMaxEvents: 100,
	}).positionedEvents
}

export const MonthEventsOverlay = ({
	days,
	layout,
	controller,
	options,
	actions,
	formatters,
	resource,
	dragPreviewEvent,
	role,
	topOffsetPx = MONTH_HEADER_OFFSET_PX,
}: {
	days: ZonedDate[]
	layout: HorizontalLayoutResult
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	resource?: Resource
	dragPreviewEvent?: DomCalendarEvent | null
	role?: 'gridcell'
	topOffsetPx?: number
}) => {
	const rowBarHeight = options.eventHeight ?? ROW_BAR_HEIGHT_PX
	const rowBarGap = options.eventSpacing ?? ROW_BAR_GAP_PX
	const previewPositions = resolveOverlayDragPreviewPositions(
		dragPreviewEvent,
		days,
		resource
	)

	const rowFirstDay = days.at(0)
	const rowLastDay = days.at(-1)
	const rowStart = rowFirstDay ? startOf(rowFirstDay, 'day') : undefined
	let rowEnd: ReturnType<typeof startOf> | undefined
	if (rowLastDay) rowEnd = startOf(add(rowLastDay, 1, 'day'), 'day')

	return (
		<div
			data-ilamy-part="month-events-overlay"
			data-resource-id={resource ? String(resource.id) : undefined}
			role={role}
			style={{ top: `${topOffsetPx}px` }}
			tabIndex={role ? -1 : undefined}
		>
			{layout.positionedEvents.map((pos) => (
				<MonthOverlayEvent
					actions={actions}
					controller={controller}
					formatters={formatters}
					isPreview={false}
					key={rendererKeys.key.monthEvent(
						pos.event.id,
						pos.left,
						pos.width,
						pos.row
					)}
					options={options}
					pos={pos}
					rowBarGap={rowBarGap}
					rowBarHeight={rowBarHeight}
					rowEnd={rowEnd}
					rowStart={rowStart}
				/>
			))}
			{previewPositions.map((pos) => (
				<MonthOverlayEvent
					actions={actions}
					controller={controller}
					formatters={formatters}
					isPreview
					key={rendererKeys.key.previewEvent(pos.event.id, pos.left, pos.width)}
					options={options}
					pos={pos}
					rowBarGap={rowBarGap}
					rowBarHeight={rowBarHeight}
				/>
			))}
		</div>
	)
}
