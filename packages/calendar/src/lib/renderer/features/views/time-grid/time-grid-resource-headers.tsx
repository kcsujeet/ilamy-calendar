/** @jsxImportSource preact */
import {
	dayKey,
	formatDate,
	getWeekNumber,
	type HeadlessCalendarController,
} from '@/'
import type { TimeGridViewModel } from '@/lib/view-models/time-resource-views.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { ResourceHeaderContent } from '../resource-header-content'

export const HeaderDayLabel = ({
	label,
	isTodayCol,
	useBadge,
	marginTop,
}: {
	label: string
	isTodayCol: boolean
	useBadge: boolean
	marginTop?: string
}) => (
	<span
		data-day-num={useBadge ? 'true' : undefined}
		data-ilamy-part="col-header-label"
		data-ilamy-today-badge={isTodayCol && useBadge ? '' : undefined}
		data-testid={isTodayCol && useBadge ? 'day-number-today' : undefined}
		style={marginTop ? { marginTop } : undefined}
		title={label}
	>
		{label}
	</span>
)

export const WeekNumberCorner = ({
	day,
	options,
	locale,
	weekLabel,
}: {
	day: ZonedDate | undefined
	options: DomCalendarOptions
	locale: string
	weekLabel: string
}) => {
	if (!day) return null
	const weekNum = getWeekNumber(
		day,
		options.weekNumberCalculation ?? 'local',
		locale
	)
	return (
		<>
			<span>{weekLabel}</span>
			<strong className="animate-in" data-testid="week-number" key={weekNum}>
				{weekNum}
			</strong>
		</>
	)
}

export const ResourceWeekHeaderRows = ({
	model,
	colTemplate,
	controller,
	options,
	actions,
	formatters,
	dayHeaderSlot,
}: {
	model: TimeGridViewModel
	colTemplate: string
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	dayHeaderSlot: ReturnType<typeof buildSlotProps>
}) => {
	const state = controller.getState()
	const firstCol = model.columns.at(0)
	const dayCount = Math.max(1, model.days.length)

	return (
		<>
			<div
				data-ilamy-part="time-grid-header-row"
				style={{ gridTemplateColumns: colTemplate }}
			>
				<div
					className={dayHeaderSlot.className}
					data-ilamy-part="header-corner"
					data-sticky="true"
					data-sticky-inset="left"
					style={{
						...dayHeaderSlot.style,
						borderBottom: '1px solid var(--ilamy-border)',
					}}
				>
					{options.weekNumbers !== false && (
						<WeekNumberCorner
							day={firstCol?.day}
							locale={state.locale}
							options={options}
							weekLabel={actions.t('week')}
						/>
					)}
				</div>
				{state.resources.map((resource, rIdx) => {
					const startCol = 2 + rIdx * dayCount
					const resourceSlot = buildSlotProps(
						options.slotProps,
						'resourceHeader',
						actions.ownerState,
						undefined,
						{
							backgroundColor: resource.backgroundColor,
							color: resource.color,
							gridColumn: `${startCol} / span ${dayCount}`,
							borderBottom: '1px solid var(--ilamy-border)',
						}
					)
					return (
						<div
							className={resourceSlot.className}
							data-ilamy-part="time-col-header"
							data-ilamy-slot="resource-header"
							data-resource-id={String(resource.id)}
							data-testid={rendererKeys.testId.resourceHeader(resource.id)}
							key={rendererKeys.key.slot('res-hdr', resource.id)}
							style={resourceSlot.style}
						>
							<ResourceHeaderContent
								controller={controller}
								options={options}
								resource={resource}
								truncate
							/>
						</div>
					)
				})}
			</div>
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
				/>
				{model.columns.map((col, colIdx) => {
					const hasCustomFormat = Boolean(options.dayHeaderFormat)
					const formattedDay = formatters.formatDayHeader(col.day)
					const weekdayLabel = formatDate(
						col.day,
						{ weekday: 'short' },
						state.locale
					)
					let dayLabel = (
						<>
							<HeaderDayLabel
								isTodayCol={col.isToday}
								label={weekdayLabel}
								useBadge={false}
							/>
							<HeaderDayLabel
								isTodayCol={col.isToday}
								label={String(col.day.day)}
								marginTop="0.125rem"
								useBadge
							/>
						</>
					)
					if (hasCustomFormat) {
						dayLabel = (
							<HeaderDayLabel
								isTodayCol={col.isToday}
								label={formattedDay}
								useBadge
							/>
						)
					}
					return (
						<div
							className={dayHeaderSlot.className}
							data-date={dayKey(col.day)}
							data-ilamy-part="time-col-header"
							data-ilamy-slot="day-header"
							data-resource-id={
								col.resource ? String(col.resource.id) : undefined
							}
							data-today={col.isToday ? 'true' : undefined}
							key={rendererKeys.key.timeHeader(
								dayKey(col.day),
								col.resource?.id,
								colIdx
							)}
							style={dayHeaderSlot.style}
						>
							{dayLabel}
						</div>
					)
				})}
			</div>
		</>
	)
}
