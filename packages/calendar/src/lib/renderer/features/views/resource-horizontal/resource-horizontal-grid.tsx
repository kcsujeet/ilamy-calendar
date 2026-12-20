/** @jsxImportSource preact */
import { useRef } from 'preact/hooks'
import {
	buildResourceTimelineViewModel,
	type HeadlessCalendarController,
	type InteractionPreview,
	isToday,
	now,
	parseDate,
	type Resource,
	resolveTimelineGranularity,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveDragPreviewEvent } from '@/lib/renderer/utils/drag-preview.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import type { ScrollRequest } from '@/utils/calendar-utils.types'
import { useScrollToTime } from '@/lib/renderer/hooks/use-scroll-to-time'
import { useStickyInsets } from '@/lib/renderer/hooks/use-sticky-insets'
import { buildPrecomputedHourSlots } from './resource-horizontal.utils'
import {
	DAILY_RESOURCE_WIDTH_PX,
	HOUR_COL_WIDTH_PX,
	RESOURCE_COL_WIDTH_PX,
} from '@/lib/renderer/constants/renderer.constants'
import { ResourceDailyGrid } from './resource-daily-grid'
import { ResourceHourlyHeader } from './resource-hourly-header'

import { ResourceHourlyRow } from './resource-hourly-row'

interface ResourceHorizontalGridProps {
	mode: 'day' | 'week' | 'month'
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
	dragPreview?: InteractionPreview | null
	scrollRequest?: ScrollRequest
}

const buildResourceTimelineConfig = ({
	mode,
	current,
	events,
	resources,
	state,
	options,
	dayMaxEvents,
	nowIndicator,
}: {
	mode: 'day' | 'week' | 'month'
	current: ZonedDate
	events: DomCalendarEvent[]
	resources: Resource[]
	state: ReturnType<HeadlessCalendarController['getState']>
	options: DomCalendarOptions
	dayMaxEvents?: number
	nowIndicator?: boolean
}) =>
	buildResourceTimelineViewModel({
		mode,
		currentDate: current,
		events,
		resources,
		firstDayOfWeek: state.firstDayOfWeek,
		timezone: state.timezone,
		hiddenDays: state.hiddenDays,
		dayMaxEvents,
		businessHours: options.businessHours,
		hideNonBusinessHours: options.hideNonBusinessHours,
		slotMinTime: options.slotMinTime,
		slotMaxTime: options.slotMaxTime,
		weekViewGranularity: options.weekViewGranularity,
		nowIndicator,
	})

const renderHourlyTimelineView = ({
	viewportRef,
	gridNav,
	mode,
	currentNow,
	model,
	dragPreviewEvent,
	controller,
	options,
	actions,
	formatters,
}: {
	viewportRef: { current: HTMLDivElement | null }
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	mode: 'day' | 'week' | 'month'
	currentNow: ZonedDate
	model: ReturnType<typeof buildResourceTimelineViewModel>
	dragPreviewEvent: DomCalendarEvent | null
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const totalCols = model.days.length * model.hours.length
	const colTemplate = `var(--ilamy-resource-col-width, ${RESOURCE_COL_WIDTH_PX}px) repeat(${totalCols}, minmax(${HOUR_COL_WIDTH_PX}px, 1fr))`
	const precomputedHourSlots = buildPrecomputedHourSlots(
		model.hourSlots,
		actions.pluginRuntime.getInteraction()?.snapDuration
	)
	return (
		<div
			data-ilamy-slot="grid-scroll"
			data-testid="dom-resource-hourly-grid"
			ref={viewportRef}
		>
			<div data-ilamy-part="res-h-frame">
				<ResourceHourlyHeader
					actions={actions}
					colTemplate={colTemplate}
					currentNow={currentNow}
					days={model.days}
					formatters={formatters}
					hours={model.hours}
					options={options}
				/>
				{model.rows.map((rowModel, rowIdx) => (
					<ResourceHourlyRow
						actions={actions}
						controller={controller}
						dragPreviewEvent={dragPreviewEvent}
						formatters={formatters}
						gridNav={gridNav}
						key={rowModel.resource.id}
						options={options}
						rowIdx={rowIdx}
						rowModel={rowModel}
						schedule={{
							mode,
							days: model.days,
							hoursCount: model.hours.length,
							hourSlots: model.hourSlots,
							precomputedHourSlots,
							nowIndicatorPercent: model.nowIndicatorPercent,
							colTemplate,
						}}
						showNowDot={rowIdx === 0}
					/>
				))}
			</div>
		</div>
	)
}

const renderDailyTimelineView = ({
	viewportRef,
	gridNav,
	mode,
	currentMonth,
	model,
	dragPreviewEvent,
	controller,
	options,
	actions,
	formatters,
}: {
	viewportRef: { current: HTMLDivElement | null }
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	mode: 'week' | 'month' | 'day'
	currentMonth: number
	model: ReturnType<typeof buildResourceTimelineConfig>
	dragPreviewEvent: DomCalendarEvent | null
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const days = model.days
	const minDayWidth = days.length <= 7 ? '0px' : '81px'
	const colTemplate = `var(--ilamy-resource-daily-col-width, ${DAILY_RESOURCE_WIDTH_PX}px) repeat(${days.length}, minmax(${minDayWidth}, 1fr))`
	return (
		<ResourceDailyGrid
			actions={actions}
			colTemplate={colTemplate}
			controller={controller}
			currentMonth={currentMonth}
			days={days}
			dragPreviewEvent={dragPreviewEvent}
			formatters={formatters}
			gridNav={gridNav}
			minDayWidth={minDayWidth}
			mode={mode}
			options={options}
			rows={model.rows}
			viewportRef={viewportRef}
		/>
	)
}

export const ResourceHorizontalGrid = ({
	mode,
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
	dragPreview,
	scrollRequest,
}: ResourceHorizontalGridProps) => {
	const viewportRef = useRef<HTMLDivElement>(null)
	const state = controller.getState()
	const current =
		parseDate(state.currentDate, state.timezone) ?? now(state.timezone)
	const model = buildResourceTimelineConfig({
		mode,
		current,
		events: visibleEvents,
		resources: state.resources,
		state,
		options,
		dayMaxEvents: options.dayMaxEvents,
		nowIndicator: options.nowIndicator,
	})
	const dragPreviewEvent = resolveDragPreviewEvent(dragPreview, visibleEvents)

	const isHourly =
		mode !== 'month' &&
		resolveTimelineGranularity(mode, options.weekViewGranularity) === 'hourly'
	const firstHourNum = model.hours.at(0)?.hour ?? 0
	const lastHourNum = (model.hours.at(-1)?.hour ?? 23) + 1
	const colCount = isHourly ? model.hourSlots.length : model.days.length
	const initialDayCol = Math.max(
		0,
		model.days.findIndex((day) => isToday(day))
	)
	const gridNav = useGridKeyboardNavigation({
		containerRef: viewportRef,
		mode: 'horizontal-resource',
		rowCount: model.rows.length,
		colCount,
		initialCell: { row: 0, col: isHourly ? 0 : initialDayCol },
		currentPeriodKey: `res-h:${mode}:${isHourly}:${state.currentDate}`,
		onPrevPeriod: () => controller.prevPeriod(),
		onNextPeriod: () => controller.nextPeriod(),
	})

	useStickyInsets(
		viewportRef,
		`res-h:${mode}:${isHourly}:${state.currentDate}:${options.stickyViewHeader !== false}:${state.resources.length}`
	)

	let scrollEnabled = Boolean(options.scrollToNow)
	if (isHourly) scrollEnabled = model.hourSlots.length > 0
	useScrollToTime({
		viewportRef,
		scrollTime: options.scrollTime,
		scrollToNow: options.scrollToNow,
		scrollRequest,
		enabled: scrollEnabled,
		scrollKey: `res-h:${mode}:${state.currentDate}:${firstHourNum}-${lastHourNum}:${model.days.length}`,
		axis: 'horizontal',
	})

	if (!isHourly) {
		return renderDailyTimelineView({
			viewportRef,
			gridNav,
			mode,
			currentMonth: current.month,
			model,
			dragPreviewEvent,
			controller,
			options,
			actions,
			formatters,
		})
	}

	return renderHourlyTimelineView({
		viewportRef,
		gridNav,
		mode,
		currentNow: now(state.timezone),
		model,
		dragPreviewEvent,
		controller,
		options,
		actions,
		formatters,
	})
}
