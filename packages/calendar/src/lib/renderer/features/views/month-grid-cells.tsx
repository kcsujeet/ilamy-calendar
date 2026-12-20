/** @jsxImportSource preact */
import {
	add,
	type CellInfo,
	dayKey,
	formatDate,
	getHorizontalBarStyle,
	type HeadlessCalendarController,
	type HorizontalCellLayout,
	type HorizontalLayoutResult,
	isBusinessDay,
	isSameDay,
	isToday,
	layoutHorizontal,
	type MonthCellViewModel,
	type Resource,
	startOf,
	toOffsetIso,
	toUtcIso,
	type ZonedDate,
} from '@/index'
import { MoreEventsButton } from '@/lib/renderer/components/more-events-button'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { clipSegmentIsoRange } from '@/lib/renderer/utils/cell-slot.utils'
import {
	handleCalendarCellClick,
	resolveEffectiveBusinessHours,
} from '@/lib/renderer/utils/constraints.utils'
import type { CalendarFormatters } from '@/utils/date-time-formatters.utils'
import {
	appendCellContentLabels,
	type GridCellKeyboardProps,
} from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import { rendererKeys } from '@/lib/renderer/utils/keys.utils'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { EventBar } from './event-bar'

const ROW_BAR_HEIGHT_PX = 24
const ROW_BAR_GAP_PX = 1
const MONTH_HEADER_OFFSET_PX = 28
const MONTH_CELL_MIN_HEIGHT_PX = 60

const resolveCellSlotName = (cellModel: MonthCellViewModel) => {
	if (cellModel.isDisabled) return 'cellDisabled' as const
	if (cellModel.isToday) return 'cellToday' as const
	if (cellModel.isNonBusiness) return 'cellNonBusiness' as const
	return 'cell' as const
}

export const buildFallbackMonthCell = (
	day: ZonedDate,
	currentMonth: number,
	options: DomCalendarOptions,
	resource?: Resource
): MonthCellViewModel => {
	const cellStart = startOf(day, 'day')
	const isOutsideMonth = day.month !== currentMonth
	const cellInfo: CellInfo = {
		start: toOffsetIso(cellStart),
		end: toOffsetIso(add(cellStart, 1, 'day')),
		allDay: true,
		resource,
		isOutsideMonth,
	}
	const businessHours = resolveEffectiveBusinessHours(options, resource)
	return {
		date: day,
		key: dayKey(day),
		cellInfo,
		isToday: isToday(day),
		isOutsideMonth,
		isNonBusiness: Boolean(businessHours && !isBusinessDay(day, businessHours)),
		isDisabled: Boolean(options.isCellDisabled?.(cellInfo)),
	}
}

const resolveMonthCellSlotProps = (
	cellModel: MonthCellViewModel,
	options: DomCalendarOptions,
	ownerState: RendererActions['ownerState']
) =>
	buildSlotProps(
		options.slotProps,
		resolveCellSlotName(cellModel),
		ownerState,
		options.getCellClassName?.(cellModel.cellInfo) || undefined,
		{
			minHeight: `${MONTH_CELL_MIN_HEIGHT_PX}px`,
		}
	)

const isDayCellClickTarget = (
	target: HTMLElement | null,
	currentTarget: EventTarget | null
): boolean =>
	target === currentTarget ||
	target?.dataset.ilamyPart === 'cell-day-num' ||
	target?.dataset.ilamyPart === 'cell-header' ||
	target?.dataset.ilamyPart === 'week-num-inline' ||
	target?.dataset.ilamyPart === 'grid-cell-content'

export const HorizontalCellContent = ({
	cellLayout,
	rowBarHeight,
	rowBarGap,
	moreLink,
}: {
	cellLayout?: HorizontalCellLayout
	rowBarHeight: number
	rowBarGap: number
	moreLink?: preact.JSX.Element | null
}) => {
	if (!cellLayout || (cellLayout.rowCount === 0 && !moreLink)) return null
	return (
		<div
			data-ilamy-part="grid-cell-content"
			data-testid="grid-cell-content"
			style={{
				display: 'flex',
				flexDirection: 'column',
				gap: `${rowBarGap}px`,
				width: '100%',
			}}
		>
			{Array.from({ length: cellLayout.rowCount }, (_, rowIdx) => (
				<div
					data-ilamy-part="cell-placeholder"
					data-testid={cellLayout.events.at(rowIdx)?.title}
					key={rendererKeys.key.weekdayCol('ph', rowIdx)}
					style={{
						width: '100%',
						flexShrink: 0,
						height: `${rowBarHeight}px`,
						pointerEvents: 'none',
					}}
				/>
			))}
			{moreLink}
		</div>
	)
}

const MonthCellHeader = ({
	weekNumber,
	isTodayCell,
	day,
	ariaHidden,
}: {
	weekNumber?: number
	isTodayCell: boolean
	day: number
	ariaHidden?: boolean
}) => (
	<div
		aria-hidden={ariaHidden ? 'true' : undefined}
		data-ilamy-part="cell-header"
	>
		{weekNumber !== undefined && (
			<span data-ilamy-part="week-num-inline" data-testid="week-number">
				{weekNumber}
			</span>
		)}
		<span
			data-ilamy-part="cell-day-num"
			data-ilamy-today-badge={isTodayCell ? '' : undefined}
			data-testid={isTodayCell ? 'day-number-today' : undefined}
		>
			{day}
		</span>
	</div>
)

const buildMonthCellAttrs = ({
	cellModel,
	dateKey,
	cellStart,
	cellEnd,
	role,
	isLastCol,
	ariaLabel,
	keyboardProps,
}: {
	cellModel: MonthCellViewModel
	dateKey: string
	cellStart: ZonedDate
	cellEnd: ZonedDate
	role?: 'gridcell' | 'group'
	isLastCol?: boolean
	ariaLabel?: string
	keyboardProps?: GridCellKeyboardProps
}) => {
	const { cellInfo, isToday: isTodayCell } = cellModel
	const attr = (cond: boolean | undefined) => (cond ? 'true' : undefined)
	const resolvedTabIndex = role ? -1 : undefined
	return {
		'aria-current': isTodayCell ? ('date' as const) : undefined,
		'aria-label': ariaLabel,
		'data-all-day': 'true',
		'data-cell': 'true',
		'data-date': dateKey,
		'data-disabled': cellModel.isDisabled ? 'true' : 'false',
		'data-end': toUtcIso(cellEnd),
		'data-ilamy-slot': 'cell',
		'data-last-col': attr(isLastCol),
		'data-non-business': attr(cellModel.isNonBusiness),
		'data-outside-month': attr(cellModel.isOutsideMonth),
		'data-resource-id': cellInfo.resource
			? String(cellInfo.resource.id)
			: undefined,
		'data-start': toUtcIso(cellStart),
		'data-testid': rendererKeys.testId.dayCell(dateKey),
		'data-today': attr(isTodayCell),
		role,
		tabIndex: resolvedTabIndex,
		...keyboardProps,
	}
}

const resolveMonthCellLabels = ({
	role,
	ariaLabel,
	hideDayNumber,
	weekNumber,
	hiddenCount,
	actions,
}: {
	role?: 'gridcell' | 'group'
	ariaLabel?: string
	hideDayNumber: boolean
	weekNumber?: number
	hiddenCount?: number
	actions: RendererActions
}) => {
	if (role === 'gridcell') {
		return {
			ariaLabel: undefined,
			srDateLabel: ariaLabel
				? appendCellContentLabels(ariaLabel, {
						weekNumber: hideDayNumber ? undefined : weekNumber,
						weekLabel: actions.t('week'),
					})
				: undefined,
		}
	}
	return {
		ariaLabel: appendCellContentLabels(ariaLabel, {
			hiddenCount,
			moreLabel: actions.t('more'),
		}),
		srDateLabel: undefined,
	}
}

export const MonthCell = ({
	cellModel,
	cellLayout,
	controller,
	options,
	actions,
	role,
	isLastCol,
	weekNumber,
	hideDayNumber = false,
	ariaLabel,
	keyboardProps,
}: {
	cellModel: MonthCellViewModel
	cellLayout?: HorizontalCellLayout
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	role?: 'gridcell' | 'group'
	isLastCol?: boolean
	weekNumber?: number
	hideDayNumber?: boolean
	ariaLabel?: string
	keyboardProps?: GridCellKeyboardProps
}) => {
	const state = controller.getState()
	const { cellInfo, date, key: dateKey, isToday: isTodayCell } = cellModel
	const cellStart = startOf(date, 'day')
	const cellEnd = add(cellStart, 1, 'day')
	const slotPropsResolved = resolveMonthCellSlotProps(
		cellModel,
		options,
		actions.ownerState
	)
	const moreLink = (
		<MoreEventsButton
			actions={actions}
			cellLayout={cellLayout}
			dateIso={toOffsetIso(date)}
			extraStyle={{ alignSelf: 'flex-start' }}
			getTitle={() => {
				const formatted = formatDate(
					date,
					{ month: 'long', day: 'numeric', year: 'numeric' },
					state.locale
				)
				return cellInfo.resource
					? `${cellInfo.resource.title} · ${formatted}`
					: formatted
			}}
			options={options}
			testId={rendererKeys.testId.moreEvents(dateKey)}
		/>
	)

	const handleClick = (evt: MouseEvent) => {
		if (
			!isDayCellClickTarget(evt.target as HTMLElement | null, evt.currentTarget)
		)
			return
		handleCalendarCellClick(options, actions, cellInfo, state.timezone)
	}

	const { ariaLabel: resolvedAriaLabel, srDateLabel } = resolveMonthCellLabels({
		role,
		ariaLabel,
		hideDayNumber,
		weekNumber,
		hiddenCount: cellLayout?.hiddenCount,
		actions,
	})

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: keyboard creation via New button; grid navigation preserves cell semantics
		<div
			{...buildMonthCellAttrs({
				cellModel,
				dateKey,
				cellStart,
				cellEnd,
				role,
				isLastCol,
				ariaLabel: resolvedAriaLabel,
				keyboardProps,
			})}
			className={slotPropsResolved.className}
			onClick={handleClick}
			style={slotPropsResolved.style}
		>
			{srDateLabel && <span data-ilamy-sr-only="">{srDateLabel}</span>}
			{!hideDayNumber && (
				<MonthCellHeader
					ariaHidden={Boolean(srDateLabel)}
					day={date.day}
					isTodayCell={isTodayCell}
					weekNumber={weekNumber}
				/>
			)}
			<HorizontalCellContent
				cellLayout={cellLayout}
				moreLink={moreLink}
				rowBarGap={options.eventSpacing ?? ROW_BAR_GAP_PX}
				rowBarHeight={options.eventHeight ?? ROW_BAR_HEIGHT_PX}
			/>
		</div>
	)
}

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
	const rowEnd = rowLastDay
		? startOf(add(rowLastDay, 1, 'day'), 'day')
		: undefined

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
