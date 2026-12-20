/** @jsxImportSource preact */
import {
	dayKey,
	formatDate,
	getFields,
	type HeadlessCalendarController,
} from '@/'
import type {
	TimeGridColumnViewModel,
	TimeGridViewModel,
} from '@/lib/view-models/time-resource-views.types'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { ResourceHeaderContent } from '../resource-header-content'
import {
	HeaderDayLabel,
	ResourceWeekHeaderRows,
	WeekNumberCorner,
} from './time-grid-resource-headers'

const JS_WEEKDAY_LONG = [
	'sunday',
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
] as const

const buildColumnHeaderDivProps = (
	col: TimeGridColumnViewModel,
	dayHeaderSlot: ReturnType<typeof buildSlotProps>,
	resHeaderSlot: ReturnType<typeof buildSlotProps>
) => {
	const isRes = Boolean(col.resource)
	const headerSlot = isRes ? resHeaderSlot : dayHeaderSlot
	const resourceId = col.resource ? String(col.resource.id) : undefined
	let style = headerSlot.style
	if (col.resource) {
		style = {
			...headerSlot.style,
			backgroundColor: col.resource.backgroundColor,
			color: col.resource.color,
		}
	}
	let testId = rendererKeys.testId.weekWeekday(
		JS_WEEKDAY_LONG[getFields(col.day).dayOfWeek]
	)
	if (col.resource) {
		testId = rendererKeys.testId.resourceHeader(col.resource.id)
	}
	return {
		className: headerSlot.className,
		'data-date': dayKey(col.day),
		'data-ilamy-part': 'time-col-header',
		'data-ilamy-slot': isRes ? 'resource-header' : 'day-header',
		'data-resource-id': resourceId,
		'data-testid': testId,
		'data-today': col.isToday ? 'true' : undefined,
		style,
	}
}

const TimeGridColumnHeader = ({
	col,
	controller,
	options,
	formatters,
	dayHeaderSlot,
	resHeaderSlot,
}: {
	col: TimeGridColumnViewModel
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	formatters: CalendarFormatters
	dayHeaderSlot: ReturnType<typeof buildSlotProps>
	resHeaderSlot: ReturnType<typeof buildSlotProps>
}) => {
	const hasCustomFormat = Boolean(options.dayHeaderFormat)
	const formattedDay = formatters.formatDayHeader(col.day)
	const sublabel = hasCustomFormat ? formattedDay : col.sublabel
	let headerContent = (
		<HeaderDayLabel
			isTodayCol={col.isToday}
			label={formattedDay}
			useBadge={hasCustomFormat}
		/>
	)
	if (col.resource) {
		headerContent = (
			<ResourceHeaderContent
				controller={controller}
				options={options}
				resource={col.resource}
				truncate
			/>
		)
	}
	return (
		<div {...buildColumnHeaderDivProps(col, dayHeaderSlot, resHeaderSlot)}>
			{headerContent}
			{!col.resource && !hasCustomFormat && sublabel && (
				<HeaderDayLabel
					isTodayCol={col.isToday}
					label={sublabel}
					marginTop="0.125rem"
					useBadge
				/>
			)}
		</div>
	)
}

const TimeGridSingleDayBanner = ({
	firstCol,
	dayHeaderSlot,
	formatters,
	options,
	actions,
	locale,
}: {
	firstCol: TimeGridColumnViewModel
	dayHeaderSlot: ReturnType<typeof buildSlotProps>
	formatters: CalendarFormatters
	options: DomCalendarOptions
	actions: RendererActions
	locale: string
}) => {
	let label = formatDate(
		firstCol.day,
		{
			weekday: 'long',
			month: 'long',
			day: 'numeric',
			year: 'numeric',
		},
		locale
	)
	if (options.dayHeaderFormat) label = formatters.formatDayHeader(firstCol.day)
	return (
		<div
			className={dayHeaderSlot.className}
			data-ilamy-part="day-banner"
			data-ilamy-slot="day-header"
			data-last-col="true"
			data-testid="day-view-header"
			data-today={firstCol.isToday ? 'true' : undefined}
			style={dayHeaderSlot.style}
		>
			<span>{label}</span>
			{firstCol.isToday && (
				<span
					data-ilamy-today-badge=""
					data-testid="day-number-today"
					style={{ marginInlineStart: '0.5rem' }}
				>
					{actions.t('today')}
				</span>
			)}
		</div>
	)
}

const TimeGridHeaderCorner = ({
	mode,
	firstCol,
	dayHeaderSlot,
	locale,
	options,
	weekLabel,
}: {
	mode: 'day' | 'week' | 'month'
	firstCol: TimeGridColumnViewModel | undefined
	dayHeaderSlot: ReturnType<typeof buildSlotProps>
	locale: string
	options: DomCalendarOptions
	weekLabel: string
}) => (
	<div
		className={dayHeaderSlot.className}
		data-ilamy-part="header-corner"
		data-sticky="true"
		data-sticky-inset="left"
		style={dayHeaderSlot.style}
	>
		{mode === 'week' && options.weekNumbers !== false && (
			<WeekNumberCorner
				day={firstCol?.day}
				locale={locale}
				options={options}
				weekLabel={weekLabel}
			/>
		)}
	</div>
)

export const TimeGridHeaderRow = ({
	mode,
	model,
	colTemplate,
	controller,
	options,
	actions,
	formatters,
}: {
	mode: 'day' | 'week' | 'month'
	model: TimeGridViewModel
	colTemplate: string
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const state = controller.getState()
	const firstCol = model.columns.at(0)
	const dayHeaderSlot = buildSlotProps(
		options.slotProps,
		'dayHeader',
		actions.ownerState
	)
	const resHeaderSlot = buildSlotProps(
		options.slotProps,
		'resourceHeader',
		actions.ownerState
	)

	if (mode === 'day' && state.resources.length === 0 && firstCol) {
		return (
			<TimeGridSingleDayBanner
				actions={actions}
				dayHeaderSlot={dayHeaderSlot}
				firstCol={firstCol}
				formatters={formatters}
				locale={state.locale}
				options={options}
			/>
		)
	}

	if (mode === 'week' && state.resources.length > 0) {
		return (
			<ResourceWeekHeaderRows
				actions={actions}
				colTemplate={colTemplate}
				controller={controller}
				dayHeaderSlot={dayHeaderSlot}
				formatters={formatters}
				model={model}
				options={options}
			/>
		)
	}

	let headerTestId: string | undefined
	if (mode === 'week' && !actions.ownerState.hasResourceAxis) {
		headerTestId = 'week-view-header'
	}

	return (
		<div
			data-ilamy-part="time-grid-header-row"
			data-testid={headerTestId}
			style={{ gridTemplateColumns: colTemplate }}
		>
			<TimeGridHeaderCorner
				dayHeaderSlot={dayHeaderSlot}
				firstCol={firstCol}
				locale={state.locale}
				mode={mode}
				options={options}
				weekLabel={actions.t('week')}
			/>
			{model.columns.map((col, colIdx) => (
				<TimeGridColumnHeader
					col={col}
					controller={controller}
					dayHeaderSlot={dayHeaderSlot}
					formatters={formatters}
					key={rendererKeys.key.weekdayCol('hdr', colIdx)}
					options={options}
					resHeaderSlot={resHeaderSlot}
				/>
			))}
		</div>
	)
}
