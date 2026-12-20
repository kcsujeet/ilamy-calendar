/** @jsxImportSource preact */
import {
	add,
	getHorizontalBarStyle,
	type HeadlessCalendarController,
	startOf,
} from '@/'
import type { HorizontalPositionedEvent } from '@/lib/layout/layout.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { clipSegmentIsoRange } from '@/lib/renderer/utils/cell-slot.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { EventBar } from '../event-bar/event-bar'
import { ALL_DAY_PADDING_PX } from '@/lib/renderer/constants/renderer.constants'

export const AllDayOverlayBar = ({
	pos,
	groupDays,
	rowBarHeight,
	rowBarGap,
	isPreview,
	controller,
	options,
	actions,
	formatters,
	zone,
}: {
	pos: HorizontalPositionedEvent
	groupDays: ZonedDate[]
	rowBarHeight: number
	rowBarGap: number
	isPreview: boolean
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	zone: string
}) => {
	const rowTop = ALL_DAY_PADDING_PX + pos.row * (rowBarHeight + rowBarGap)
	const barStyle = getHorizontalBarStyle(pos, rowTop, rowBarHeight)
	const firstDay = groupDays.at(0)
	const lastDay = groupDays.at(-1)
	const rowStart = firstDay ? startOf(firstDay, 'day') : undefined
	const rowEnd = lastDay ? startOf(add(lastDay, 1, 'day'), 'day') : undefined
	const { segStart, segEnd } = clipSegmentIsoRange({
		eventStart: pos.event.start,
		eventEnd: pos.event.end,
		timezone: zone,
		rowStart,
		rowEnd,
	})
	let overlayStyle: Record<string, string | number | undefined> = {
		...barStyle,
		position: 'absolute',
		pointerEvents: 'auto',
	}
	if (isPreview) {
		overlayStyle = {
			...barStyle,
			position: 'absolute',
			zIndex: '25',
			pointerEvents: 'none',
		}
	}
	return (
		<EventBar
			actions={actions}
			axis="horizontal"
			compact
			controller={controller}
			dataLeft={pos.left}
			dataWidth={pos.width}
			event={pos.event as DomCalendarEvent}
			formatters={formatters}
			isPreview={isPreview}
			options={options}
			segEnd={segEnd}
			segStart={segStart}
			segment={{
				isStart: !pos.isTruncatedStart,
				isEnd: !pos.isTruncatedEnd,
			}}
			style={overlayStyle}
		/>
	)
}
