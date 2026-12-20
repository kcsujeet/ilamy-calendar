/** @jsxImportSource preact */
import { type buildMonthViewModel, getFields } from '@/'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import {
	buildSlotProps,
	joinClassNames,
	mergeStyles,
} from '@/lib/renderer/utils/slot-props.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'

const JS_WEEKDAY_SHORT = [
	'sun',
	'mon',
	'tue',
	'wed',
	'thu',
	'fri',
	'sat',
] as const

export const MonthHeaderRow = ({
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
				let weekdayKey = label.toLowerCase().slice(0, 3)
				let formatted = label
				if (headerDay) {
					weekdayKey = JS_WEEKDAY_SHORT[getFields(headerDay).dayOfWeek]
					formatted = formatters.formatDayHeader(headerDay)
				}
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
