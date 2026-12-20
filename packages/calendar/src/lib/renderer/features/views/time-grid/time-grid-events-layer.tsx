/** @jsxImportSource preact */
import {
	add,
	getVerticalBarStyle,
	type HeadlessCalendarController,
	isSameDay,
	type layoutVertical,
	startOf,
} from '@/'
import type { TimeGridColumnViewModel } from '@/lib/view-models/time-resource-views.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { clipSegmentIsoRange } from '@/lib/renderer/utils/cell-slot.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { EventBar } from '../event-bar/event-bar'

export const TimeGridEventsLayer = ({
	col,
	hoursCount,
	hourRowHeightPx,
	previewItems,
	timezone,
	controller,
	options,
	actions,
	formatters,
}: {
	col: TimeGridColumnViewModel
	hoursCount: number
	hourRowHeightPx: number
	previewItems: ReturnType<typeof layoutVertical>
	timezone: string
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => (
	<div data-ilamy-part="events-layer">
		{col.positionedEvents.map((item) => {
			const barHeightPx = (item.height / 100) * hoursCount * hourRowHeightPx
			const colStart = startOf(col.day, 'day')
			const colEnd = add(colStart, 1, 'day')
			const { evStart, evEnd, segStart, segEnd } = clipSegmentIsoRange({
				eventStart: item.event.start,
				eventEnd: item.event.end,
				timezone,
				rowStart: colStart,
				rowEnd: colEnd,
			})
			const zIndex = item.zIndex !== undefined ? String(item.zIndex) : undefined
			return (
				<EventBar
					actions={actions}
					axis="vertical"
					compact={barHeightPx <= 40}
					controller={controller}
					event={item.event as DomCalendarEvent}
					formatters={formatters}
					key={item.event.id}
					options={options}
					segEnd={segEnd}
					segStart={segStart}
					segment={{
						isStart:
							!item.isTruncatedStart &&
							(!evStart || isSameDay(col.day, evStart)),
						isEnd:
							!item.isTruncatedEnd &&
							(!evEnd || isSameDay(col.day, add(evEnd, -1, 'millisecond'))),
					}}
					style={{
						...getVerticalBarStyle(item),
						position: 'absolute',
						pointerEvents: 'auto',
						paddingInline: '1px',
						zIndex,
					}}
				/>
			)
		})}
		{previewItems.map((item) => (
			<EventBar
				actions={actions}
				axis="vertical"
				controller={controller}
				event={item.event as DomCalendarEvent}
				formatters={formatters}
				isPreview
				key={rendererKeys.key.previewEvent(
					item.event.id,
					item.top,
					item.height
				)}
				options={options}
				style={{
					...getVerticalBarStyle(item),
					position: 'absolute',
					padding: '1px',
					zIndex: '25',
					pointerEvents: 'none',
				}}
			/>
		))}
	</div>
)
