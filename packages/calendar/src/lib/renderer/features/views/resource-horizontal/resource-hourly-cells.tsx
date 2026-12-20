/** @jsxImportSource preact */
import {
	type CellInfo,
	formatDate,
	getHorizontalBarStyle,
	type HeadlessCalendarController,
	type Resource,
} from '@/'
import type { HorizontalCellLayout } from '@/lib/layout/layout.types'
import { MoreEventsButton } from '@/lib/renderer/components/more-events-button'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { buildTimedCellProps } from '@/lib/renderer/utils/cell-slot.utils'
import {
	handleCalendarCellClick,
	type resolveEffectiveBusinessHours,
} from '@/lib/renderer/utils/constraints.utils'
import {
	appendCellContentLabels,
	formatTimeSlotAriaLabel,
} from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import type { GridCellKeyboardProps } from '@/lib/renderer/types/renderer-ui.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { EventBar } from '../event-bar/event-bar'
import { HorizontalCellContent } from '../month/month-grid-cells'
import type { buildHourlyDayGroups } from './resource-horizontal.utils'
import type { PrecomputedHourSlot } from '@/lib/renderer/types/renderer-ui.types'
import { HorizontalNowLine } from './resource-hourly-header'

export const ResourceHourSlotCell = ({
	slot,
	slotIdx,
	totalSlots,
	resource,
	effHours,
	cellLayout,
	rowBarHeight,
	rowBarGap,
	locale,
	timezone,
	timeFormat,
	keyboardProps,
	options,
	actions,
	gridStyle,
}: {
	slot: PrecomputedHourSlot
	slotIdx: number
	totalSlots: number
	resource: Resource
	effHours: ReturnType<typeof resolveEffectiveBusinessHours>
	cellLayout?: HorizontalCellLayout
	rowBarHeight: number
	rowBarGap: number
	locale: string
	timezone: string
	timeFormat: '12-hour' | '24-hour'
	keyboardProps: GridCellKeyboardProps
	options: DomCalendarOptions
	actions: RendererActions
	gridStyle?: Record<string, string | number | undefined>
}) => {
	const {
		slotStart,
		slotIso,
		slotEndIso,
		startUtcIso,
		endUtcIso,
		dateKey,
		hour,
		snapMinutes,
	} = slot
	const cellInfo: CellInfo = {
		start: slotIso,
		end: slotEndIso,
		allDay: false,
		resource,
	}
	const { isDisabled, isNonBusiness, cellSlot } = buildTimedCellProps({
		options,
		ownerState: actions.ownerState,
		effHours,
		cellInfo,
		businessDate: slotStart,
		hour,
		minute: 0,
		extraStyle: { padding: '3px 4px 4px', ...gridStyle },
	})
	const moreLink = (
		<MoreEventsButton
			actions={actions}
			cellLayout={cellLayout}
			dateIso={slotIso}
			getTitle={() => {
				const formatted = formatDate(
					slotStart,
					{
						month: 'long',
						day: 'numeric',
						hour: 'numeric',
						minute: '2-digit',
					},
					locale
				)
				return `${resource.title} · ${formatted}`
			}}
			options={options}
		/>
	)

	return (
		<div
			aria-label={appendCellContentLabels(
				formatTimeSlotAriaLabel(slotStart, timeFormat, locale, resource.title),
				{
					hiddenCount: cellLayout?.hiddenCount,
					moreLabel: actions.t('more'),
				}
			)}
			className={cellSlot.className}
			data-all-day="false"
			data-cell="true"
			data-disabled={isDisabled ? 'true' : 'false'}
			data-end={endUtcIso}
			data-grid-col={keyboardProps['data-grid-col']}
			data-grid-row={keyboardProps['data-grid-row']}
			data-ilamy-part="res-h-hour-slot"
			data-ilamy-slot="cell"
			data-last-col={slotIdx === totalSlots - 1 ? 'true' : undefined}
			data-non-business={isNonBusiness ? 'true' : undefined}
			data-resource-id={String(resource.id)}
			data-snap-minutes={snapMinutes}
			data-start={startUtcIso}
			data-testid={rendererKeys.testId.resourceHourSlot(
				resource.id,
				dateKey,
				hour
			)}
			data-time-axis={snapMinutes !== undefined ? 'horizontal' : undefined}
			onClick={(evt) => {
				const target = evt.target as HTMLElement | null
				const insideContent = Boolean(
					target?.closest('[data-ilamy-part="grid-cell-content"]')
				)
				if (target !== evt.currentTarget && !insideContent) return
				if (isDisabled) return
				handleCalendarCellClick(options, actions, cellInfo, timezone)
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
}

export const ResourceHourlyEventsLayer = ({
	group,
	dayIndex,
	hoursPerDay,
	barHeight,
	barGap,
	resource,
	showNowDot,
	mode,
	timezone,
	controller,
	options,
	actions,
	formatters,
}: {
	group: ReturnType<typeof buildHourlyDayGroups>[number]
	dayIndex: number
	hoursPerDay: number
	barHeight: number
	barGap: number
	resource: Resource
	showNowDot: boolean
	mode: 'day' | 'week' | 'month'
	timezone: string
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const showNowInDay =
		group.dayNowPercent !== null &&
		group.dayNowPercent >= 0 &&
		group.dayNowPercent < 100
	return (
		<div
			data-ilamy-part="events-layer"
			style={{
				position: 'relative',
				inset: 'auto',
				gridRow: '1',
				gridColumn: `${1 + dayIndex * hoursPerDay} / span ${hoursPerDay}`,
				pointerEvents: 'none',
				zIndex: 10,
			}}
		>
			{group.layout.positionedEvents.map((pos) => {
				const rowTop = barGap + pos.row * (barHeight + barGap)
				return (
					<EventBar
						actions={actions}
						axis="horizontal"
						compact
						controller={controller}
						dataLeft={pos.left}
						dataWidth={pos.width}
						event={pos.event as DomCalendarEvent}
						formatters={formatters}
						key={rendererKeys.key.monthEvent(
							pos.event.id,
							pos.left,
							pos.width,
							pos.row
						)}
						options={options}
						segment={{
							isStart: !pos.isTruncatedStart,
							isEnd: !pos.isTruncatedEnd,
						}}
						style={{
							...getHorizontalBarStyle(pos, rowTop, barHeight),
							position: 'absolute',
							pointerEvents: 'auto',
						}}
					/>
				)
			})}
			{group.previews.map((pos) => {
				const rowTop = barGap + pos.row * (barHeight + barGap)
				return (
					<EventBar
						actions={actions}
						axis="horizontal"
						compact
						controller={controller}
						dataLeft={pos.left}
						dataWidth={pos.width}
						event={pos.event as DomCalendarEvent}
						formatters={formatters}
						isPreview
						key={rendererKeys.key.previewEvent(
							pos.event.id,
							pos.left,
							pos.width
						)}
						options={options}
						style={{
							...getHorizontalBarStyle(pos, rowTop, barHeight),
							position: 'absolute',
							zIndex: '25',
							pointerEvents: 'none',
						}}
					/>
				)
			})}
			{showNowInDay && (
				<HorizontalNowLine
					actions={actions}
					hourSlots={group.slots}
					nowIndicatorPercent={group.dayNowPercent}
					options={options}
					resource={resource}
					showDot={showNowDot}
					timezone={timezone}
					view={mode}
				/>
			)}
		</div>
	)
}
