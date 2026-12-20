/** @jsxImportSource preact */
import {
	add,
	formatDate,
	type HeadlessCalendarController,
	startOf,
	toOffsetIso,
} from '@/'
import type { HorizontalCellLayout } from '@/lib/layout/layout.types'
import type { MonthCellViewModel } from '@/lib/view-models/calendar-views.types'
import { MoreEventsButton } from '@/lib/renderer/components/more-events-button'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { handleCalendarCellClick } from '@/lib/renderer/utils/constraints.utils'
import type { GridCellKeyboardProps } from '@/lib/renderer/types/renderer-ui.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import {
	buildMonthCellAttrs,
	isDayCellClickTarget,
	resolveMonthCellLabels,
	resolveMonthCellSlotProps,
} from './month-grid.utils'
import {
	ROW_BAR_GAP_PX,
	ROW_BAR_HEIGHT_PX,
} from '@/lib/renderer/constants/renderer.constants'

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
				if (cellInfo.resource)
					return `${cellInfo.resource.title} · ${formatted}`
				return formatted
			}}
			options={options}
			testId={rendererKeys.testId.moreEvents(dateKey)}
		/>
	)

	const handleClick = (evt: MouseEvent) => {
		if (
			!isDayCellClickTarget(evt.target as HTMLElement | null, evt.currentTarget)
		) {
			return
		}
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
