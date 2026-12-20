/** @jsxImportSource preact */
import {
	add,
	type CellInfo,
	formatDate,
	type HeadlessCalendarController,
	isToday,
	startOf,
	toOffsetIso,
} from '@/'
import type { ResourceTimelineRowViewModel } from '@/lib/view-models/time-resource-views.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { handleCalendarCellClick } from '@/lib/renderer/utils/constraints.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { formatDayCellAriaLabel } from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import { MonthEventsOverlay } from '../month/month-events-overlay'
import { MonthCell } from '../month/month-grid-cells'
import { buildFallbackMonthCell } from '../month/month-grid.utils'
import {
	HorizontalGridCorner,
	ResourceLabelCell,
} from './resource-horizontal-cells'
import { resolveHorizontalHeaderMeta } from './resource-horizontal.utils'

export const ResourceDailyGrid = ({
	mode,
	days,
	rows,
	currentMonth,
	colTemplate,
	minDayWidth,
	viewportRef,
	gridNav,
	dragPreviewEvent,
	controller,
	options,
	actions,
	formatters,
}: {
	mode: 'day' | 'week' | 'month'
	days: ZonedDate[]
	rows: ResourceTimelineRowViewModel[]
	currentMonth: number
	colTemplate: string
	minDayWidth: string
	viewportRef: { current: HTMLDivElement | null }
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	dragPreviewEvent: DomCalendarEvent | null
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const state = controller.getState()
	const { isSticky, resHeaderSlot, dayHeaderSlot, viewHeaderSlot } =
		resolveHorizontalHeaderMeta(options, actions, colTemplate)

	return (
		<div
			data-ilamy-slot="grid-scroll"
			data-testid={rendererKeys.testId.modeView(mode)}
			ref={viewportRef}
		>
			<div data-ilamy-part="res-h-frame">
				<div
					className={viewHeaderSlot.className}
					data-ilamy-part="res-h-header"
					data-ilamy-slot="grid-header"
					data-sticky={isSticky ? 'true' : undefined}
					data-sticky-inset={isSticky ? 'top' : undefined}
					style={viewHeaderSlot.style}
				>
					<HorizontalGridCorner
						label={actions.t('resources')}
						slot={resHeaderSlot}
					/>
					{days.map((day, dIdx) => {
						const todayDay = isToday(day)
						const hasCustomFormat = Boolean(options.dayHeaderFormat)
						const formattedDay = formatters.formatDayHeader(day)
						const weekdayLabel = formatDate(
							day,
							{ weekday: 'short' },
							state.locale
						)
						let dayHeaderLabel = (
							<>
								<span
									data-ilamy-today-badge={todayDay ? '' : undefined}
									data-testid={todayDay ? 'day-number-today' : undefined}
								>
									{day.day}
								</span>
								<span data-ilamy-part="col-header-label" title={weekdayLabel}>
									{weekdayLabel}
								</span>
							</>
						)
						if (hasCustomFormat) {
							dayHeaderLabel = (
								<span
									data-ilamy-part="col-header-label"
									data-ilamy-today-badge={todayDay ? '' : undefined}
									title={formattedDay}
								>
									{formattedDay}
								</span>
							)
						}
						return (
							<div
								className={dayHeaderSlot.className}
								data-ilamy-part="res-h-day-group"
								data-ilamy-slot="day-header"
								data-last-col={dIdx === days.length - 1 ? 'true' : undefined}
								data-today={todayDay ? 'true' : undefined}
								key={rendererKeys.key.weekdayCol('day-hdr', dIdx)}
								style={dayHeaderSlot.style}
							>
								{dayHeaderLabel}
							</div>
						)
					})}
				</div>

				{rows.map(({ resource, dailyLayout }, rowIdx) => (
					<div
						data-ilamy-part="res-h-row"
						data-resource-id={String(resource.id)}
						key={resource.id}
						style={{ gridTemplateColumns: colTemplate }}
					>
						<ResourceLabelCell
							actions={actions}
							controller={controller}
							options={options}
							resource={resource}
						/>
						<div
							data-ilamy-part="grid-row-grid"
							data-ilamy-slot="grid-row"
							style={{
								gridColumn: `2 / span ${days.length}`,
								gridTemplateColumns: `repeat(${days.length}, minmax(${minDayWidth}, 1fr))`,
							}}
						>
							{days.map((day, idx) => {
								const cellModel = buildFallbackMonthCell(
									day,
									currentMonth,
									options,
									resource
								)
								const cellStart = startOf(day, 'day')
								const cellInfo: CellInfo = {
									start: toOffsetIso(cellStart),
									end: toOffsetIso(add(cellStart, 1, 'day')),
									allDay: true,
									resource,
								}
								return (
									<MonthCell
										actions={actions}
										ariaLabel={formatDayCellAriaLabel(
											day,
											state.locale,
											resource.title
										)}
										cellLayout={dailyLayout?.columnLayouts.at(idx)}
										cellModel={cellModel}
										controller={controller}
										hideDayNumber
										isLastCol={idx === days.length - 1}
										key={rendererKeys.key.weekdayCol('res-day', idx)}
										keyboardProps={gridNav.getCellKeyboardProps(
											rowIdx,
											idx,
											() =>
												handleCalendarCellClick(
													options,
													actions,
													cellInfo,
													state.timezone
												)
										)}
										options={options}
										role="group"
									/>
								)
							})}
							{dailyLayout && (
								<MonthEventsOverlay
									actions={actions}
									controller={controller}
									days={days}
									dragPreviewEvent={dragPreviewEvent}
									formatters={formatters}
									layout={dailyLayout}
									options={options}
									resource={resource}
									topOffsetPx={4}
								/>
							)}
						</div>
					</div>
				))}
			</div>
		</div>
	)
}
