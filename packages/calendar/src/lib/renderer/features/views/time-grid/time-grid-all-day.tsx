/** @jsxImportSource preact */
import {
	add,
	type CellInfo,
	dayKey,
	type HeadlessCalendarController,
	layoutHorizontal,
	startOf,
	toOffsetIso,
	toUtcIso,
} from '@/'
import type { TimeGridColumnViewModel } from '@/lib/view-models/time-resource-views.types'
import { MoreEventsButton } from '@/lib/renderer/components/more-events-button'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import {
	handleCalendarCellClick,
	resolveEffectiveBusinessHours,
} from '@/lib/renderer/utils/constraints.utils'
import {
	appendCellContentLabels,
	formatAllDayCellAriaLabel,
} from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import type { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { HorizontalCellContent } from '../month/month-grid-cells'
import { AllDayOverlayBar } from './time-grid-all-day-bar'
import {
	ALL_DAY_BAR_GAP_PX,
	ALL_DAY_BAR_HEIGHT_PX,
	DEFAULT_ALL_DAY_MAX_EVENTS,
} from '@/lib/renderer/constants/renderer.constants'
import {
	groupAllDayColumns,
	matchesResourcePreview,
} from './time-grid-all-day.utils'
import { resolveDayGridCellSlotMeta } from './time-grid.utils'

export const TimeGridAllDayRow = ({
	columns,
	colTemplate,
	dragPreviewEvent,
	gridNav,
	controller,
	options,
	actions,
	formatters,
}: {
	columns: TimeGridColumnViewModel[]
	colTemplate: string
	dragPreviewEvent?: DomCalendarEvent | null
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const state = controller.getState()
	const allDaySlot = buildSlotProps(
		options.slotProps,
		'allDayRow',
		actions.ownerState
	)
	const rowBarHeight = options.eventHeight ?? ALL_DAY_BAR_HEIGHT_PX
	const rowBarGap = options.eventSpacing ?? ALL_DAY_BAR_GAP_PX
	const dayMaxEvents = options.dayMaxEvents ?? DEFAULT_ALL_DAY_MAX_EVENTS
	const groups = groupAllDayColumns(columns)
	const layouts = groups.map((group) =>
		layoutHorizontal({
			events: group.events,
			days: group.days,
			dayMaxEvents,
			gridType: 'day',
		})
	)
	const colLayouts = layouts.flatMap((layout) => layout.columnLayouts)

	return (
		<div
			className={allDaySlot.className}
			data-ilamy-part="all-day-row"
			data-ilamy-slot="all-day-row"
			data-testid="all-day-row"
			style={{ ...allDaySlot.style, gridTemplateColumns: colTemplate }}
		>
			<div
				data-ilamy-part="all-day-label"
				data-sticky-inset="left"
				style={{ gridRow: '1', gridColumn: '1' }}
			>
				<span>{actions.t('allDay')}</span>
			</div>
			{columns.map((col, idx) => {
				const dayStart = startOf(col.day, 'day')
				const dayEnd = add(dayStart, 1, 'day')
				const dayIso = toOffsetIso(dayStart)
				const cellInfo: CellInfo = {
					start: dayIso,
					end: toOffsetIso(dayEnd),
					allDay: true,
					resource: col.resource,
				}
				const effHours = resolveEffectiveBusinessHours(options, col.resource)
				const { isDisabled, isNonBusiness, cellSlot } =
					resolveDayGridCellSlotMeta({
						day: col.day,
						cellInfo,
						effHours,
						options,
						ownerState: actions.ownerState,
						extraStyle: { gridRow: '1', gridColumn: String(idx + 2) },
					})
				const cellLayout = colLayouts.at(idx)
				const moreLink = (
					<MoreEventsButton
						actions={actions}
						cellLayout={cellLayout}
						dateIso={dayIso}
						getTitle={() => formatters.formatDayHeader(col.day)}
						options={options}
					/>
				)
				const keyboardProps = gridNav.getCellKeyboardProps(0, idx, () =>
					handleCalendarCellClick(options, actions, cellInfo, state.timezone)
				)
				return (
					<div
						aria-label={appendCellContentLabels(
							formatAllDayCellAriaLabel(
								col.day,
								actions.t('allDay'),
								state.locale,
								col.resource?.title
							),
							{
								hiddenCount: cellLayout?.hiddenCount,
								moreLabel: actions.t('more'),
							}
						)}
						className={cellSlot.className}
						data-all-day="true"
						data-cell="true"
						data-date={dayKey(col.day)}
						data-disabled={isDisabled ? 'true' : 'false'}
						data-end={toUtcIso(dayEnd)}
						data-grid-col={keyboardProps['data-grid-col']}
						data-grid-row={keyboardProps['data-grid-row']}
						data-ilamy-part="all-day-cell"
						data-ilamy-slot="cell"
						data-last-col={idx === columns.length - 1 ? 'true' : undefined}
						data-non-business={isNonBusiness ? 'true' : undefined}
						data-resource-id={
							col.resource ? String(col.resource.id) : undefined
						}
						data-start={toUtcIso(dayStart)}
						data-testid={rendererKeys.testId.dayCell(dayKey(col.day))}
						key={rendererKeys.key.weekdayCol('all-day', idx)}
						onClick={(evt) => {
							const target = evt.target as HTMLElement | null
							const insideContent = Boolean(
								target?.closest('[data-ilamy-part="grid-cell-content"]')
							)
							if (target !== evt.currentTarget && !insideContent) return
							handleCalendarCellClick(
								options,
								actions,
								cellInfo,
								state.timezone
							)
						}}
						onFocus={keyboardProps.onFocus}
						onKeyDown={keyboardProps.onKeyDown}
						role="group"
						style={cellSlot.style}
						tabIndex={keyboardProps.tabIndex}
					>
						<HorizontalCellContent
							cellLayout={cellLayout}
							moreLink={moreLink}
							rowBarGap={rowBarGap}
							rowBarHeight={rowBarHeight}
						/>
					</div>
				)
			})}
			{groups.map((group, groupIdx) => {
				const layout = layouts.at(groupIdx)
				const hasPreview = matchesResourcePreview(
					dragPreviewEvent,
					group.resource
				)
				let previewPositions: ReturnType<
					typeof layoutHorizontal
				>['positionedEvents'] = []
				if (hasPreview && dragPreviewEvent) {
					previewPositions = layoutHorizontal({
						events: [dragPreviewEvent],
						days: group.days,
						dayMaxEvents: 100,
						gridType: 'day',
					}).positionedEvents
				}
				return (
					<div
						data-ilamy-part="all-day-events-overlay"
						data-resource-id={
							group.resource ? String(group.resource.id) : undefined
						}
						key={rendererKeys.key.weekdayCol('all-day-overlay', groupIdx)}
						style={{
							position: 'relative',
							gridRow: '1',
							gridColumn: `${group.startColIdx + 2} / span ${group.days.length}`,
							pointerEvents: 'none',
							zIndex: 10,
						}}
					>
						{layout?.positionedEvents.map((pos) => (
							<AllDayOverlayBar
								actions={actions}
								controller={controller}
								formatters={formatters}
								groupDays={group.days}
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
								zone={state.timezone}
							/>
						))}
						{previewPositions.map((pos) => (
							<AllDayOverlayBar
								actions={actions}
								controller={controller}
								formatters={formatters}
								groupDays={group.days}
								isPreview
								key={rendererKeys.key.previewEvent(
									pos.event.id,
									pos.left,
									pos.width
								)}
								options={options}
								pos={pos}
								rowBarGap={rowBarGap}
								rowBarHeight={rowBarHeight}
								zone={state.timezone}
							/>
						))}
					</div>
				)
			})}
		</div>
	)
}
