/** @jsxImportSource preact */
import {
	add,
	buildMonthViewModel,
	dayKey,
	type HeadlessCalendarController,
	type InteractionPreview,
	startOf,
	toOffsetIso,
} from '@/'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveAnchorDate } from '@/lib/renderer/utils/cell-slot.utils'
import { handleCalendarCellClick } from '@/lib/renderer/utils/constraints.utils'
import { resolveDragPreviewEvent } from '@/lib/renderer/utils/drag-preview.utils'
import { formatDayCellAriaLabel } from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import { useMonthViewportSetup } from '@/lib/renderer/hooks/use-month-viewport-setup'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { MonthEventsOverlay } from './month-events-overlay'
import { MonthCell } from './month-grid-cells'
import { MonthHeaderRow } from './month-header-row'
import { ResourceHorizontalGrid } from '../resource-horizontal/resource-horizontal-grid'
import { TimeGridView } from '../time-grid/time-grid-view'

interface MonthViewProps {
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
	dragPreview?: InteractionPreview | null
}

const findInitialMonthCoord = (
	model: ReturnType<typeof buildMonthViewModel> | null,
	anchorKey: string
) => {
	if (!model) return { row: 0, col: 0 }
	for (let row = 0; row < model.weeks.length; row += 1) {
		const col =
			model.weeks[row]?.days.findIndex((day) => day.key === anchorKey) ?? -1
		if (col >= 0) return { row, col }
	}
	return { row: 0, col: 0 }
}

const MonthWeekRow = ({
	week,
	weekIdx,
	colCount,
	colTemplate,
	gridNav,
	dragPreviewEvent,
	controller,
	options,
	actions,
	formatters,
	locale,
	timezone,
}: {
	week: ReturnType<typeof buildMonthViewModel>['weeks'][number]
	weekIdx: number
	colCount: number
	colTemplate: string
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	dragPreviewEvent: DomCalendarEvent | null
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	locale: string
	timezone: string
}) => (
	<div
		data-ilamy-part="month-row"
		key={rendererKeys.key.weekRow(weekIdx)}
		role="row"
		style={{ gridTemplateColumns: colTemplate }}
		tabIndex={-1}
	>
		<div
			data-ilamy-grid-lines={!options.unstyled ? 'true' : undefined}
			data-ilamy-part="grid-row-grid"
			data-ilamy-slot="grid-row"
			role="presentation"
			style={{
				gridColumn: `1 / span ${colCount}`,
				gridTemplateColumns: colTemplate,
			}}
		>
			{week.days.map((dayModel, dayIdx) => {
				const cellStart = startOf(dayModel.date, 'day')
				const cellInfo = {
					...dayModel.cellInfo,
					start: toOffsetIso(cellStart),
					end: toOffsetIso(add(cellStart, 1, 'day')),
				}
				return (
					<MonthCell
						actions={actions}
						ariaLabel={formatDayCellAriaLabel(dayModel.date, locale)}
						cellLayout={week.layout.columnLayouts.at(dayIdx)}
						cellModel={dayModel}
						controller={controller}
						isLastCol={dayIdx === week.days.length - 1}
						key={rendererKeys.key.weekRow(dayIdx)}
						keyboardProps={gridNav.getCellKeyboardProps(
							weekIdx,
							dayIdx,
							() =>
								handleCalendarCellClick(options, actions, cellInfo, timezone),
							dayModel.date
						)}
						options={options}
						role="gridcell"
						weekNumber={dayIdx === 0 ? week.weekNumber : undefined}
					/>
				)
			})}
			<MonthEventsOverlay
				actions={actions}
				controller={controller}
				days={week.days.map((day) => day.date)}
				dragPreviewEvent={dragPreviewEvent}
				formatters={formatters}
				layout={week.layout}
				options={options}
				role="gridcell"
			/>
		</div>
	</div>
)

const RegularMonthGrid = ({
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
	dragPreview,
}: MonthViewProps) => {
	const { viewportRef, state, isSticky } = useMonthViewportSetup(
		controller,
		options,
		actions.ownerState,
		'month'
	)
	const current = resolveAnchorDate(controller)
	const dragPreviewEvent = resolveDragPreviewEvent(dragPreview, visibleEvents)
	let model: ReturnType<typeof buildMonthViewModel> | null = null
	if (current) {
		model = buildMonthViewModel({
			currentDate: current,
			events: visibleEvents,
			firstDayOfWeek: state.firstDayOfWeek,
			locale: state.locale,
			hiddenDays: state.hiddenDays,
			weekNumbers: Boolean(options.weekNumbers),
			weekNumberCalculation: options.weekNumberCalculation,
			dayMaxEvents: options.dayMaxEvents,
			businessHours: options.businessHours,
			isCellDisabled: options.isCellDisabled,
		})
	}
	const gridNav = useGridKeyboardNavigation({
		containerRef: viewportRef,
		mode: 'month',
		rowCount: model?.weeks.length ?? 0,
		colCount: model?.colCount ?? 0,
		initialCell: findInitialMonthCoord(model, current ? dayKey(current) : ''),
		currentPeriodKey: current ? `${current.year}-${current.month}` : '',
		onPrevPeriod: () => controller.prevPeriod(),
		onNextPeriod: () => controller.nextPeriod(),
	})

	if (!current || !model) return null
	const colTemplate = `repeat(${model.colCount}, minmax(0, 1fr))`

	return (
		<div
			data-ilamy-slot="grid-scroll"
			data-testid="dom-month-view"
			ref={viewportRef}
		>
			<div
				aria-label={actions.t('month')}
				data-ilamy-part="month-grid"
				role="grid"
			>
				<MonthHeaderRow
					actions={actions}
					colTemplate={colTemplate}
					formatters={formatters}
					isSticky={isSticky}
					model={model}
					options={options}
				/>

				{model.weeks.map((week, weekIdx) => (
					<MonthWeekRow
						actions={actions}
						colCount={model.colCount}
						colTemplate={colTemplate}
						controller={controller}
						dragPreviewEvent={dragPreviewEvent}
						formatters={formatters}
						gridNav={gridNav}
						key={rendererKeys.key.weekRow(weekIdx)}
						locale={state.locale}
						options={options}
						timezone={state.timezone}
						week={week}
						weekIdx={weekIdx}
					/>
				))}
			</div>
		</div>
	)
}

export const MonthView = (props: MonthViewProps) => {
	if (props.actions.ownerState.hasResourceAxis) {
		if (props.options.orientation === 'vertical') {
			return <TimeGridView {...props} mode="month" />
		}
		return <ResourceHorizontalGrid {...props} mode="month" />
	}
	return <RegularMonthGrid {...props} />
}
