/** @jsxImportSource preact */
import {
	type HeadlessCalendarController,
	type InteractionPreview,
	now,
	parseDate,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveDragPreviewEvent } from '@/lib/renderer/utils/drag-preview.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import type { ScrollRequest } from '@/utils/calendar-utils.types'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { ResourceHorizontalGrid } from '../resource-horizontal/resource-horizontal-grid'
import { TimeGridAllDayRow } from './time-grid-all-day'
import { TimeAxisColumn } from './time-grid-axis'
import { TimeGridColumn } from './time-grid-columns'
import type { TimeGridColumnLayout } from '@/lib/renderer/types/renderer-ui.types'
import { TimeGridHeaderRow } from './time-grid-headers'
import { useVerticalTimeGridSetup } from './use-vertical-time-grid-setup'
import { VerticalResourceDayGrid } from './vertical-resource-day-grid'

const VerticalTimeGrid = ({
	mode,
	current,
	dragPreviewEvent,
	scrollRequest,
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
}: {
	mode: 'day' | 'week'
	current: ZonedDate
	dragPreviewEvent: DomCalendarEvent | null
	scrollRequest?: ScrollRequest
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
}) => {
	const {
		viewportRef,
		gridFrameRef,
		state,
		grid,
		isSticky,
		showAllDayRow,
		firstTodayColIdx,
		timeGridNav,
		hasResourceAxis,
	} = useVerticalTimeGridSetup({
		mode,
		current,
		scrollRequest,
		controller,
		options,
		actions,
		visibleEvents,
	})
	const {
		model,
		colTemplate,
		frameMinWidth,
		slotMinutes,
		slotsPerHour,
		slotHeightPx,
		hourRowHeightPx,
		minEventDurationHours,
		firstHourNum,
		lastHourNum,
	} = grid
	const hasToday = model.columns.some((col) => col.isToday)
	const currentHour = now(state.timezone).hour

	const viewHeaderSlot = buildSlotProps(
		options.slotProps,
		'viewHeader',
		actions.ownerState
	)

	const gridHeader = (
		<div
			className={viewHeaderSlot.className}
			data-ilamy-slot="grid-header"
			data-sticky={isSticky ? 'true' : undefined}
			data-sticky-inset={isSticky ? 'top' : undefined}
			style={viewHeaderSlot.style}
		>
			<TimeGridHeaderRow
				actions={actions}
				colTemplate={colTemplate}
				controller={controller}
				formatters={formatters}
				mode={mode}
				model={model}
				options={options}
			/>
			{showAllDayRow && (
				<TimeGridAllDayRow
					actions={actions}
					colTemplate={colTemplate}
					columns={model.columns}
					controller={controller}
					dragPreviewEvent={dragPreviewEvent}
					formatters={formatters}
					gridNav={timeGridNav}
					options={options}
				/>
			)}
		</div>
	)

	const colLayout: TimeGridColumnLayout = {
		firstHourNum,
		lastHourNum,
		slotMinutes,
		slotsPerHour,
		slotHeightPx,
		hourRowHeightPx,
		minEventDurationHours,
		showAllDayRow,
	}

	const gridBody = (
		<div
			data-ilamy-part="time-grid-body"
			style={{ gridTemplateColumns: colTemplate }}
		>
			<TimeAxisColumn
				actions={actions}
				currentHour={currentHour}
				formatters={formatters}
				hasToday={hasToday}
				hourRowHeightPx={hourRowHeightPx}
				hours={model.hours}
				options={options}
			/>

			{model.columns.map((col, colIdx) => (
				<TimeGridColumn
					actions={actions}
					col={col}
					colIdx={colIdx}
					controller={controller}
					dragPreviewEvent={dragPreviewEvent}
					formatters={formatters}
					gridNav={timeGridNav}
					hours={model.hours}
					key={rendererKeys.key.weekdayCol('col', colIdx)}
					layout={colLayout}
					mode={mode}
					options={options}
					showNowDot={colIdx === firstTodayColIdx}
				/>
			))}
		</div>
	)

	if (hasResourceAxis) {
		return (
			<div
				data-ilamy-slot="grid-scroll"
				data-testid={rendererKeys.testId.modeView(mode)}
				ref={viewportRef}
			>
				<div
					data-ilamy-part="time-grid-scroll-frame"
					style={{ minWidth: frameMinWidth }}
				>
					{gridHeader}
					{gridBody}
				</div>
			</div>
		)
	}

	return (
		<div data-ilamy-part="time-grid-regular-frame" ref={gridFrameRef}>
			{gridHeader}
			<div
				data-ilamy-slot="grid-scroll"
				data-testid={rendererKeys.testId.modeView(mode)}
				ref={viewportRef}
			>
				{gridBody}
			</div>
		</div>
	)
}

interface TimeGridViewProps {
	mode: 'day' | 'week' | 'month'
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
	dragPreview?: InteractionPreview | null
	scrollRequest?: ScrollRequest
}

const shouldDelegateHorizontal = (
	mode: TimeGridViewProps['mode'],
	hasResourceAxis: boolean,
	orientation: DomCalendarOptions['orientation']
): boolean => mode !== 'month' && hasResourceAxis && orientation !== 'vertical'

const shouldRenderVerticalDailyResourceWeek = (
	mode: TimeGridViewProps['mode'],
	hasResourceAxis: boolean,
	options: DomCalendarOptions
): boolean =>
	mode === 'week' &&
	hasResourceAxis &&
	options.orientation === 'vertical' &&
	options.weekViewGranularity === 'daily'

export const TimeGridView = ({
	mode,
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
	dragPreview,
	scrollRequest,
}: TimeGridViewProps) => {
	const state = controller.getState()
	const current =
		parseDate(state.currentDate, state.timezone) ?? now(state.timezone)
	const { hasResourceAxis } = actions.ownerState
	const delegatesHorizontal = shouldDelegateHorizontal(
		mode,
		hasResourceAxis,
		options.orientation
	)
	const dragPreviewEvent = resolveDragPreviewEvent(dragPreview, visibleEvents)
	const isVerticalDailyResourceWeek = shouldRenderVerticalDailyResourceWeek(
		mode,
		hasResourceAxis,
		options
	)

	if (mode === 'month' || isVerticalDailyResourceWeek) {
		return (
			<VerticalResourceDayGrid
				actions={actions}
				controller={controller}
				dragPreviewEvent={dragPreviewEvent}
				formatters={formatters}
				mode={mode === 'month' ? 'month' : 'week'}
				options={options}
				visibleEvents={visibleEvents}
			/>
		)
	}

	if (delegatesHorizontal) {
		return (
			<ResourceHorizontalGrid
				actions={actions}
				controller={controller}
				dragPreview={dragPreview}
				formatters={formatters}
				mode={mode}
				options={options}
				scrollRequest={scrollRequest}
				visibleEvents={visibleEvents}
			/>
		)
	}

	if (actions.ownerState.hasResourceAxis && state.resources.length === 0) {
		return (
			<div
				data-ilamy-part="time-grid-scroll-x"
				data-testid={rendererKeys.testId.modeView(mode)}
			/>
		)
	}

	return (
		<VerticalTimeGrid
			actions={actions}
			controller={controller}
			current={current}
			dragPreviewEvent={dragPreviewEvent}
			formatters={formatters}
			mode={mode}
			options={options}
			scrollRequest={scrollRequest}
			visibleEvents={visibleEvents}
		/>
	)
}
