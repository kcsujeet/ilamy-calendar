/** @jsxImportSource preact */
import {
	dayKey,
	formatDate,
	getMonthDays,
	getWeekDays,
	type HeadlessCalendarController,
	isToday,
	now,
	type Resource,
	withoutHiddenDays,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveAnchorDate } from '@/lib/renderer/utils/cell-slot.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { useScrollToTime } from '@/lib/renderer/hooks/use-scroll-to-time'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import { useMonthViewportSetup } from '@/lib/renderer/hooks/use-month-viewport-setup'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { ResourceHeaderContent } from '../resource-header-content'
import { WeekNumberCorner } from './time-grid-resource-headers'
import { HOUR_ROW_HEIGHT_PX } from '@/lib/renderer/constants/renderer.constants'
import { VerticalResourceDayColumn } from './vertical-resource-day-column'

const DailyResourceHeaderRow = ({
	mode,
	firstDay,
	colTemplate,
	dayHeaderSlot,
	resources,
	locale,
	controller,
	options,
	actions,
}: {
	mode: 'week' | 'month'
	firstDay: ZonedDate | undefined
	colTemplate: string
	dayHeaderSlot: ReturnType<typeof buildSlotProps>
	resources: Resource[]
	locale: string
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
}) => (
	<div
		data-ilamy-part="time-grid-header-row"
		style={{ gridTemplateColumns: colTemplate }}
	>
		<div
			className={dayHeaderSlot.className}
			data-ilamy-part="header-corner"
			data-sticky="true"
			data-sticky-inset="left"
			style={dayHeaderSlot.style}
		>
			{mode === 'week' && options.weekNumbers !== false && (
				<WeekNumberCorner
					day={firstDay}
					locale={locale}
					options={options}
					weekLabel={actions.t('week')}
				/>
			)}
		</div>
		{resources.map((resource) => {
			const slotProps = buildSlotProps(
				options.slotProps,
				'resourceHeader',
				actions.ownerState,
				undefined,
				{
					backgroundColor: resource.backgroundColor,
					color: resource.color,
				}
			)
			return (
				<div
					className={slotProps.className}
					data-ilamy-slot="resource-header"
					data-resource-id={String(resource.id)}
					data-testid={rendererKeys.testId.resourceHeader(resource.id)}
					key={resource.id}
					style={slotProps.style}
				>
					<ResourceHeaderContent
						controller={controller}
						options={options}
						resource={resource}
					/>
				</div>
			)
		})}
	</div>
)

export const VerticalResourceDayGrid = ({
	mode,
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
	dragPreviewEvent,
}: {
	mode: 'month' | 'week'
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
	dragPreviewEvent: DomCalendarEvent | null
}) => {
	const { viewportRef, state, isSticky, dayHeaderSlot } = useMonthViewportSetup(
		controller,
		options,
		actions.ownerState,
		`v-res-${mode}`
	)
	const current = resolveAnchorDate(controller) ?? now(state.timezone)
	useScrollToTime({
		viewportRef,
		scrollToNow: options.scrollToNow,
		enabled: Boolean(options.scrollToNow) && state.resources.length > 0,
		scrollKey: `v-res-${mode}:${state.currentDate}`,
		axis: 'vertical',
	})
	const testId = rendererKeys.testId.modeView(mode)
	let rawDays = getMonthDays(current)
	if (mode === 'week') rawDays = getWeekDays(current, state.firstDayOfWeek)
	const days = withoutHiddenDays(rawDays, state.hiddenDays)
	const firstDay = days.at(0)
	const todayDayIdx = days.findIndex((day) => isToday(day))
	const dailyNav = useGridKeyboardNavigation({
		containerRef: viewportRef,
		mode: 'vertical-daily-resource',
		rowCount: days.length,
		colCount: state.resources.length,
		initialCell: { row: Math.max(0, todayDayIdx), col: 0 },
		currentPeriodKey: `${mode}:${firstDay ? dayKey(firstDay) : state.currentDate}`,
		onPrevPeriod: () => controller.prevPeriod(),
		onNextPeriod: () => controller.nextPeriod(),
	})
	if (state.resources.length === 0) {
		return (
			<div
				data-ilamy-slot="grid-scroll"
				data-testid={testId}
				ref={viewportRef}
			/>
		)
	}
	const colTemplate = `64px repeat(${state.resources.length}, minmax(80px, 1fr))`
	const viewHeaderSlot = buildSlotProps(
		options.slotProps,
		'viewHeader',
		actions.ownerState
	)

	return (
		<div data-ilamy-slot="grid-scroll" data-testid={testId} ref={viewportRef}>
			<div
				className={viewHeaderSlot.className}
				data-ilamy-slot="grid-header"
				data-sticky={isSticky ? 'true' : undefined}
				data-sticky-inset={isSticky ? 'top' : undefined}
				style={viewHeaderSlot.style}
			>
				<DailyResourceHeaderRow
					actions={actions}
					colTemplate={colTemplate}
					controller={controller}
					dayHeaderSlot={dayHeaderSlot}
					firstDay={firstDay}
					locale={state.locale}
					mode={mode}
					options={options}
					resources={state.resources}
				/>
			</div>

			<div
				data-ilamy-part="time-grid-body"
				style={{ gridTemplateColumns: colTemplate }}
			>
				<div
					data-ilamy-part="time-axis"
					data-sticky-inset="left"
					data-testid="dom-time-axis"
				>
					{days.map((day) => {
						const todayDay = isToday(day)
						const hasCustomFormat = Boolean(options.dayHeaderFormat)
						const formattedDay = formatters.formatDayHeader(day)
						let axisLabel = (
							<>
								<span
									data-ilamy-today-badge={todayDay ? '' : undefined}
									data-testid={todayDay ? 'day-number-today' : undefined}
								>
									{day.day}
								</span>
								<span
									data-ilamy-part="col-header-label"
									style={{
										lineHeight: '1.1',
										marginTop: '0.125rem',
										color: todayDay ? 'var(--ilamy-primary)' : undefined,
									}}
								>
									{formatDate(day, { weekday: 'short' }, state.locale)}
								</span>
							</>
						)
						if (hasCustomFormat) {
							axisLabel = (
								<span
									data-ilamy-part="col-header-label"
									data-ilamy-today-badge={todayDay ? '' : undefined}
									data-testid={todayDay ? 'day-number-today' : undefined}
								>
									{formattedDay}
								</span>
							)
						}
						return (
							<div
								data-ilamy-part="time-axis-hour"
								data-today={todayDay ? 'true' : undefined}
								key={dayKey(day)}
								style={{
									height: `${HOUR_ROW_HEIGHT_PX}px`,
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									justifyContent: 'center',
									padding: '0 0.25rem',
									textAlign: 'center',
								}}
							>
								{axisLabel}
							</div>
						)
					})}
				</div>

				{state.resources.map((resource, colIdx) => (
					<VerticalResourceDayColumn
						actions={actions}
						colIdx={colIdx}
						controller={controller}
						days={days}
						dragPreviewEvent={dragPreviewEvent}
						formatters={formatters}
						gridNav={dailyNav}
						key={resource.id}
						options={options}
						resource={resource}
						visibleEvents={visibleEvents}
					/>
				))}
			</div>
		</div>
	)
}
