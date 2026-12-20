/** @jsxImportSource preact */
import type { TimeGridColumnLayout } from '@/lib/renderer/types/renderer-ui.types'
import {
	add,
	type BusinessHours,
	type CellInfo,
	dayKey,
	type HeadlessCalendarController,
	layoutVertical,
	toOffsetIso,
	withTime,
} from '@/'
import type { TimeGridColumnViewModel } from '@/lib/view-models/time-resource-views.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import {
	handleCalendarCellClick,
	resolveEffectiveBusinessHours,
} from '@/lib/renderer/utils/constraints.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import type { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { NowLine } from './now-line'
import { TimeGridEventsLayer } from './time-grid-events-layer'
import { TimeGridSlotCell } from './time-grid-slot-cell'

const resolveColumnPreviewItems = (
	dragPreviewEvent: DomCalendarEvent | null,
	col: TimeGridColumnViewModel,
	hours: ZonedDate[],
	minEventDurationHours: number
) => {
	if (!dragPreviewEvent || dragPreviewEvent.allDay) return []
	const matchesColResource =
		!col.resource ||
		String(dragPreviewEvent.resourceId ?? '') === String(col.resource.id)
	if (!matchesColResource) return []
	const colHours = hours.map((hour) =>
		withTime(col.day, { hour: hour.hour, minute: 0, second: 0 })
	)
	return layoutVertical({
		events: [dragPreviewEvent],
		days: colHours,
		gridType: 'hour',
		minEventDurationUnits: minEventDurationHours,
	})
}

const renderColumnSlotCells = ({
	col,
	colIdx,
	hours,
	slotsPerHour,
	slotMinutes,
	slotHeightPx,
	showAllDayRow,
	effHours,
	gridNav,
	timezone,
	locale,
	options,
	actions,
}: {
	col: TimeGridColumnViewModel
	colIdx: number
	hours: ZonedDate[]
	slotsPerHour: number
	slotMinutes: number
	slotHeightPx: number
	showAllDayRow: boolean
	effHours: BusinessHours | BusinessHours[] | undefined
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	timezone: string
	locale: string
	options: DomCalendarOptions
	actions: RendererActions
}) =>
	hours.flatMap((hour, hourIdx) =>
		Array.from({ length: slotsPerHour }, (_, sub) => {
			const minute = sub * slotMinutes
			const rowIdx = (showAllDayRow ? 1 : 0) + hourIdx * slotsPerHour + sub
			const slotStart = withTime(col.day, {
				hour: hour.hour,
				minute,
				second: 0,
			})
			const cellInfo: CellInfo = {
				start: toOffsetIso(slotStart),
				end: toOffsetIso(add(slotStart, slotMinutes, 'minute')),
				allDay: false,
				resource: col.resource,
			}
			return (
				<TimeGridSlotCell
					actions={actions}
					col={col}
					effHours={effHours}
					hourNum={hour.hour}
					isHourEnd={sub === slotsPerHour - 1}
					isLastRow={hourIdx === hours.length - 1 && sub === slotsPerHour - 1}
					key={rendererKeys.key.hourMinute(hour.hour, minute)}
					keyboardProps={gridNav.getCellKeyboardProps(rowIdx, colIdx, () =>
						handleCalendarCellClick(options, actions, cellInfo, timezone)
					)}
					locale={locale}
					minute={minute}
					options={options}
					slotHeightPx={slotHeightPx}
					slotMinutes={slotMinutes}
					timeFormat={options.timeFormat ?? '12-hour'}
					timezone={timezone}
				/>
			)
		})
	)

export const TimeGridColumn = ({
	col,
	colIdx,
	hours,
	layout,
	gridNav,
	dragPreviewEvent,
	mode,
	showNowDot,
	controller,
	options,
	actions,
	formatters,
}: {
	col: TimeGridColumnViewModel
	colIdx: number
	hours: ZonedDate[]
	layout: TimeGridColumnLayout
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	dragPreviewEvent: DomCalendarEvent | null
	mode: 'day' | 'week' | 'month'
	showNowDot: boolean
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const state = controller.getState()
	const effHours = resolveEffectiveBusinessHours(options, col.resource)
	const previewItems = resolveColumnPreviewItems(
		dragPreviewEvent,
		col,
		hours,
		layout.minEventDurationHours
	)

	return (
		<div
			data-date={dayKey(col.day)}
			data-first-hour={String(layout.firstHourNum)}
			data-ilamy-part="time-col"
			data-last-hour={String(layout.lastHourNum)}
			data-resource-id={col.resource ? String(col.resource.id) : undefined}
			data-time-column="true"
			style={{ height: `${hours.length * layout.hourRowHeightPx}px` }}
		>
			{renderColumnSlotCells({
				col,
				colIdx,
				hours,
				slotsPerHour: layout.slotsPerHour,
				slotMinutes: layout.slotMinutes,
				slotHeightPx: layout.slotHeightPx,
				showAllDayRow: layout.showAllDayRow,
				effHours,
				gridNav,
				timezone: state.timezone,
				locale: state.locale,
				options,
				actions,
			})}

			<TimeGridEventsLayer
				actions={actions}
				col={col}
				controller={controller}
				formatters={formatters}
				hourRowHeightPx={layout.hourRowHeightPx}
				hoursCount={hours.length}
				options={options}
				previewItems={previewItems}
				timezone={state.timezone}
			/>

			<NowLine
				actions={actions}
				day={col.day}
				hours={hours}
				options={options}
				percent={col.nowIndicatorPercent}
				resource={col.resource}
				showDot={showNowDot}
				timezone={state.timezone}
				view={mode}
			/>
		</div>
	)
}
