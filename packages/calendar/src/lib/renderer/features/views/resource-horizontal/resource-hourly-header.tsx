/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { add, dayKey, isToday, type Resource, toOffsetIso, withTime } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import {
	buildCurrentTimeIndicatorContext,
	buildSlotProps,
} from '@/lib/renderer/utils/slot-props.utils'
import { HorizontalGridCorner } from './resource-horizontal-cells'
import { resolveHorizontalHeaderMeta } from './resource-horizontal.utils'

export const ResourceHourlyHeader = ({
	days,
	hours,
	colTemplate,
	currentNow,
	options,
	actions,
	formatters,
}: {
	days: ZonedDate[]
	hours: ZonedDate[]
	colTemplate: string
	currentNow: ZonedDate
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const { isSticky, resHeaderSlot, dayHeaderSlot, viewHeaderSlot } =
		resolveHorizontalHeaderMeta(options, actions, colTemplate)

	return (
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
				spanTwoRows
			/>

			{days.map((day, dIdx) => {
				const startCol = 2 + dIdx * hours.length
				const todayDay = isToday(day)
				const isLastDay = dIdx === days.length - 1
				const formattedDay = formatters.formatDayHeader(day)
				const hasCustomFormat = Boolean(options.dayHeaderFormat)
				return [
					<div
						className={dayHeaderSlot.className}
						data-hourly="true"
						data-ilamy-part="res-h-day-group"
						data-ilamy-slot="day-header"
						data-last-col={isLastDay ? 'true' : undefined}
						data-today={todayDay ? 'true' : undefined}
						key={rendererKeys.key.weekdayCol('grp-day', dIdx)}
						style={{
							...dayHeaderSlot.style,
							gridRow: '1',
							gridColumn: `${startCol} / span ${hours.length}`,
						}}
					>
						<div data-ilamy-part="res-h-day-label">
							<span
								data-ilamy-part="col-header-label"
								data-ilamy-today-badge={
									hasCustomFormat && todayDay ? '' : undefined
								}
								title={formattedDay}
							>
								{formattedDay}
							</span>
							{!hasCustomFormat && (
								<span
									data-ilamy-today-badge={todayDay ? '' : undefined}
									data-testid={todayDay ? 'day-number-today' : undefined}
								>
									{day.day}
								</span>
							)}
						</div>
					</div>,
					...hours.map((hour, hIdx) => {
						const hourDate = withTime(day, {
							hour: hour.hour,
							minute: 0,
							second: 0,
						})
						const isCurrentHour = todayDay && hourDate.hour === currentNow.hour
						const isLastHour = isLastDay && hIdx === hours.length - 1
						const hourStr = String(hour.hour).padStart(2, '0')
						let hourLabel: ComponentChildren =
							formatters.formatSlotHeader(hourDate)
						if (options.slots?.hour) {
							hourLabel = (
								<SlotHost
									context={{
										date: toOffsetIso(hourDate),
										view: actions.ownerState.view,
										orientation: 'horizontal',
									}}
									slot={options.slots.hour}
									slotKey={rendererKeys.key.groupHour(dayKey(day), hour.hour)}
								/>
							)
						}
						return (
							<div
								aria-current={isCurrentHour ? 'time' : undefined}
								data-current-hour={isCurrentHour ? 'true' : undefined}
								data-date={dayKey(day)}
								data-hour={hourStr}
								data-ilamy-part="res-h-hour-cell"
								data-last-col={isLastHour ? 'true' : undefined}
								data-testid={rendererKeys.testId.resourceWeekTimeLabel(hourStr)}
								key={rendererKeys.key.weekdayCol(`grp-hr-${dIdx}`, hIdx)}
								style={{
									gridRow: '2',
									gridColumn: String(startCol + hIdx),
								}}
							>
								{hourLabel}
							</div>
						)
					}),
				]
			})}
		</div>
	)
}

export const HorizontalNowLine = ({
	nowIndicatorPercent,
	hourSlots,
	resource,
	timezone,
	view,
	showDot = true,
	options,
	actions,
}: {
	nowIndicatorPercent: number | null
	hourSlots: ZonedDate[]
	resource: Resource
	timezone: string
	view: 'day' | 'week' | 'month'
	showDot?: boolean
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	if (nowIndicatorPercent === null) return null
	const lineStyle = {
		top: '0',
		bottom: '0',
		left: `${nowIndicatorPercent}%`,
		transform: 'translateX(-50%)',
		flexDirection: 'column' as const,
	}
	const nowSlot = buildSlotProps(
		options.slotProps,
		'nowIndicator',
		actions.ownerState,
		undefined,
		lineStyle
	)
	const customSlot = options.slots?.currentTimeIndicator
	if (customSlot && hourSlots.length > 0) {
		const firstSlot = hourSlots.at(0)
		const lastSlot = hourSlots.at(-1)
		const slotContext = buildCurrentTimeIndicatorContext({
			timezone,
			rangeStart: firstSlot ? toOffsetIso(firstSlot) : '',
			rangeEnd: lastSlot ? toOffsetIso(add(lastSlot, 1, 'hour')) : '',
			progress: nowIndicatorPercent,
			axis: 'horizontal',
			resource,
			view,
		})
		return (
			<div
				className={nowSlot.className}
				data-ilamy-slot="now-indicator"
				data-testid="current-time-indicator"
				style={nowSlot.style}
			>
				<SlotHost
					context={slotContext}
					slot={customSlot}
					slotKey="now-indicator-h"
				/>
			</div>
		)
	}
	return (
		<div
			className={nowSlot.className}
			data-ilamy-slot="now-indicator"
			data-testid="current-time-indicator"
			style={nowSlot.style}
		>
			{showDot && (
				<span data-ilamy-part="now-line-dot" data-testid="current-time-dot" />
			)}
			<span data-ilamy-part="now-line-bar-v" />
		</div>
	)
}
