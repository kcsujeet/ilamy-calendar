/** @jsxImportSource preact */
import {
	buildMonthViewModel,
	dayKey,
	getFields,
	type HeadlessCalendarController,
	type InteractionPreview,
	startOf,
	toOffsetIso,
	add,
} from '@/index'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import {
	resolveAnchorDate,
	useMonthViewportSetup,
} from '@/lib/renderer/utils/cell-slot.utils'
import { handleCalendarCellClick } from '@/lib/renderer/utils/constraints.utils'
import { resolveDragPreviewEvent } from '@/lib/renderer/utils/drag-preview.utils'
import type { CalendarFormatters } from '@/utils/date-time-formatters.utils'
import {
	formatDayCellAriaLabel,
	useGridKeyboardNavigation,
} from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import { rendererKeys } from '@/lib/renderer/utils/keys.utils'
import {
	buildSlotProps,
	joinClassNames,
	mergeStyles,
} from '@/lib/renderer/utils/slot-props.utils'
import { MonthCell, MonthEventsOverlay } from './month-grid-cells'
import { ResourceHorizontalGrid } from './resource-horizontal-grid'
import { TimeGridView } from './time-grid-view'

const JS_WEEKDAY_SHORT = [
	'sun',
	'mon',
	'tue',
	'wed',
	'thu',
	'fri',
	'sat',
] as const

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
	for (let r = 0; r < model.weeks.length; r += 1) {
		const c = model.weeks[r]?.days.findIndex((d) => d.key === anchorKey) ?? -1
		if (c >= 0) return { row: r, col: c }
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
				days={week.days.map((d) => d.date)}
				dragPreviewEvent={dragPreviewEvent}
				formatters={formatters}
				layout={week.layout}
				options={options}
				role="gridcell"
			/>
		</div>
	</div>
)

const MonthHeaderRow = ({
	model,
	colTemplate,
	isSticky,
	options,
	actions,
	formatters,
}: {
	model: ReturnType<typeof buildMonthViewModel>
	colTemplate: string
	isSticky: boolean
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const firstWeekDays = model.weeks[0]?.days ?? []
	const viewHeaderSlot = buildSlotProps(
		options.slotProps,
		'viewHeader',
		actions.ownerState
	)
	const dayHeaderSlot = buildSlotProps(
		options.slotProps,
		'dayHeader',
		actions.ownerState
	)
	return (
		<div
			className={viewHeaderSlot.className}
			data-ilamy-grid-lines={!options.unstyled ? 'true' : undefined}
			data-ilamy-part="month-header-grid"
			data-ilamy-slot="month-header"
			data-sticky={isSticky ? 'true' : undefined}
			data-sticky-inset={isSticky ? 'top' : undefined}
			data-testid="month-header"
			role="row"
			style={mergeStyles(
				{ gridTemplateColumns: colTemplate },
				viewHeaderSlot.style
			)}
			tabIndex={-1}
		>
			{model.weekdayHeaders.map((label, idx) => {
				const headerDay = firstWeekDays[idx]?.date
				const weekdayKey = headerDay
					? JS_WEEKDAY_SHORT[getFields(headerDay).dayOfWeek]
					: label.toLowerCase().slice(0, 3)
				const formatted = headerDay
					? formatters.formatDayHeader(headerDay)
					: label
				return (
					<div
						className={joinClassNames(dayHeaderSlot.className)}
						data-ilamy-slot="day-header"
						data-testid={rendererKeys.testId.monthWeekday(weekdayKey)}
						key={rendererKeys.key.weekdayCol(label, idx)}
						role="columnheader"
						style={dayHeaderSlot.style}
						tabIndex={-1}
					>
						{formatted}
					</div>
				)
			})}
		</div>
	)
}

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
	const model = current
		? buildMonthViewModel({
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
		: null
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
