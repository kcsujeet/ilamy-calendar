/** @jsxImportSource preact */
import type { CellInfo, HeadlessCalendarController } from '@/'
import type { ResourceTimelineRowViewModel } from '@/lib/view-models/time-resource-views.types'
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
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { ResourceLabelCell } from './resource-horizontal-cells'
import { buildHourlyDayGroups } from './resource-horizontal.utils'
import {
	DEFAULT_HOURLY_MAX_EVENTS,
	HOUR_COL_WIDTH_PX,
	HOURLY_BAR_GAP_PX,
	HOURLY_BAR_HEIGHT_PX,
	ROW_MIN_HEIGHT_PX,
} from '@/lib/renderer/constants/renderer.constants'
import type { PrecomputedHourSlot } from '@/lib/renderer/types/renderer-ui.types'
import {
	ResourceHourlyEventsLayer,
	ResourceHourSlotCell,
} from './resource-hourly-cells'

interface HourlyRowSchedule {
	mode: 'day' | 'week' | 'month'
	days: ZonedDate[]
	hoursCount: number
	hourSlots: ZonedDate[]
	precomputedHourSlots: PrecomputedHourSlot[]
	nowIndicatorPercent: number | null
	colTemplate: string
}

export const ResourceHourlyRow = ({
	rowModel,
	rowIdx,
	gridNav,
	schedule,
	showNowDot,
	dragPreviewEvent,
	controller,
	options,
	actions,
	formatters,
}: {
	rowModel: ResourceTimelineRowViewModel
	rowIdx: number
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	schedule: HourlyRowSchedule
	showNowDot: boolean
	dragPreviewEvent: DomCalendarEvent | null
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const {
		mode,
		days,
		hoursCount,
		hourSlots,
		precomputedHourSlots,
		nowIndicatorPercent,
		colTemplate,
	} = schedule
	const state = controller.getState()
	const { resource } = rowModel
	const effHours = resolveEffectiveBusinessHours(options, resource)
	const barHeight = options.eventHeight ?? HOURLY_BAR_HEIGHT_PX
	const barGap = options.eventSpacing ?? HOURLY_BAR_GAP_PX
	const dayMaxEvents = options.dayMaxEvents ?? DEFAULT_HOURLY_MAX_EVENTS
	const dayCount = Math.max(1, days.length)
	const hoursPerDay = Math.max(1, hoursCount)

	const dayGroups = buildHourlyDayGroups({
		days,
		hourSlots,
		hoursPerDay,
		dayCount,
		rowModel,
		dayMaxEvents,
		dragPreviewEvent,
		nowIndicatorPercent,
	})

	const columnLayouts = dayGroups.flatMap((group) => group.layout.columnLayouts)
	const maxLane = dayGroups.reduce(
		(acc, group) =>
			group.layout.positionedEvents.reduce(
				(rowMax, item) => Math.max(rowMax, item.row + 1),
				acc
			),
		0
	)
	const hasOverflow = columnLayouts.some((col) => col.hiddenCount > 0)
	const minHeight = Math.max(
		ROW_MIN_HEIGHT_PX,
		7 +
			maxLane * barHeight +
			Math.max(0, maxLane - 1) * barGap +
			(hasOverflow ? 24 : 0)
	)

	return (
		<div
			data-ilamy-part="res-h-row"
			data-resource-id={String(resource.id)}
			key={resource.id}
			style={{
				gridTemplateColumns: colTemplate,
				minHeight: `${minHeight}px`,
			}}
		>
			<ResourceLabelCell
				actions={actions}
				controller={controller}
				options={options}
				resource={resource}
			/>
			<div
				data-ilamy-part="res-h-track"
				data-ilamy-slot="grid-row"
				style={{
					position: 'relative',
					display: 'grid',
					gridColumn: `2 / span ${hourSlots.length}`,
					gridTemplateColumns: `repeat(${hourSlots.length}, minmax(${HOUR_COL_WIDTH_PX}px, 1fr))`,
				}}
			>
				{precomputedHourSlots.map((slot, slotIdx) => {
					const cellInfo: CellInfo = {
						start: slot.slotIso,
						end: slot.slotEndIso,
						allDay: false,
						resource,
					}
					return (
						<ResourceHourSlotCell
							actions={actions}
							cellLayout={columnLayouts.at(slotIdx)}
							effHours={effHours}
							gridStyle={{ gridRow: '1', gridColumn: String(slotIdx + 1) }}
							key={rendererKeys.key.weekdayCol('slot', slotIdx)}
							keyboardProps={gridNav.getCellKeyboardProps(rowIdx, slotIdx, () =>
								handleCalendarCellClick(
									options,
									actions,
									cellInfo,
									state.timezone
								)
							)}
							locale={state.locale}
							options={options}
							resource={resource}
							rowBarGap={barGap}
							rowBarHeight={barHeight}
							slot={slot}
							slotIdx={slotIdx}
							timeFormat={options.timeFormat ?? '12-hour'}
							timezone={state.timezone}
							totalSlots={precomputedHourSlots.length}
						/>
					)
				})}

				{dayGroups.map((group, dIdx) => (
					<ResourceHourlyEventsLayer
						actions={actions}
						barGap={barGap}
						barHeight={barHeight}
						controller={controller}
						dayIndex={dIdx}
						formatters={formatters}
						group={group}
						hoursPerDay={hoursPerDay}
						key={rendererKeys.key.weekdayCol('events-layer', dIdx)}
						mode={mode}
						options={options}
						resource={resource}
						showNowDot={showNowDot}
						timezone={state.timezone}
					/>
				))}
			</div>
		</div>
	)
}
