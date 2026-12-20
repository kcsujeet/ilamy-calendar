/** @jsxImportSource preact */
import {
	add,
	type BusinessHours,
	type CellInfo,
	dayKey,
	toOffsetIso,
	toUtcIso,
	withTime,
} from '@/'
import type { TimeGridColumnViewModel } from '@/lib/view-models/time-resource-views.types'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { buildTimedCellProps } from '@/lib/renderer/utils/cell-slot.utils'
import { handleCalendarCellClick } from '@/lib/renderer/utils/constraints.utils'
import { formatTimeSlotAriaLabel } from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import type { GridCellKeyboardProps } from '@/lib/renderer/types/renderer-ui.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { formatSubCellSnapMinutes } from '@/utils/helpers.utils'

const flagAttr = (on: boolean): 'true' | undefined => (on ? 'true' : undefined)

const resolveTimeSlotMeta = ({
	col,
	hourNum,
	minute,
	slotMinutes,
	slotHeightPx,
	isHourEnd,
	isLastRow,
	effHours,
	options,
	actions,
}: {
	col: TimeGridColumnViewModel
	hourNum: number
	minute: number
	slotMinutes: number
	slotHeightPx: number
	isHourEnd: boolean
	isLastRow: boolean
	effHours: BusinessHours | BusinessHours[] | undefined
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	const slotStart = withTime(col.day, { hour: hourNum, minute, second: 0 })
	const slotEnd = add(slotStart, slotMinutes, 'minute')
	const cellInfo: CellInfo = {
		start: toOffsetIso(slotStart),
		end: toOffsetIso(slotEnd),
		allDay: false,
		resource: col.resource,
	}
	const { isDisabled, isNonBusiness, cellSlot } = buildTimedCellProps({
		options,
		ownerState: actions.ownerState,
		effHours,
		cellInfo,
		businessDate: col.day,
		hour: hourNum,
		minute,
		extraStyle: { height: `${slotHeightPx}px` },
	})
	const snapDuration = actions.pluginRuntime.getInteraction()?.snapDuration
	const snapMinutes = formatSubCellSnapMinutes(snapDuration, slotMinutes)
	return {
		cellInfo,
		dataStart: toUtcIso(slotStart),
		dataEnd: toUtcIso(slotEnd),
		isDisabled: String(isDisabled),
		nonBusiness: flagAttr(isNonBusiness),
		hourEnd: flagAttr(isHourEnd),
		lastRow: flagAttr(isLastRow),
		slotDivider: flagAttr(slotMinutes < 60 && !isHourEnd),
		resourceId: col.resource ? String(col.resource.id) : undefined,
		snapMinutes,
		timeAxis: snapMinutes !== undefined ? 'vertical' : undefined,
		cellSlot,
	}
}

export const TimeGridSlotCell = ({
	col,
	hourNum,
	minute,
	slotMinutes,
	slotHeightPx,
	isHourEnd,
	isLastRow,
	effHours,
	timezone,
	locale,
	timeFormat,
	keyboardProps,
	options,
	actions,
}: {
	col: TimeGridColumnViewModel
	hourNum: number
	minute: number
	slotMinutes: number
	slotHeightPx: number
	isHourEnd: boolean
	isLastRow: boolean
	effHours: BusinessHours | BusinessHours[] | undefined
	timezone: string
	locale: string
	timeFormat: '12-hour' | '24-hour'
	keyboardProps: GridCellKeyboardProps
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	const meta = resolveTimeSlotMeta({
		col,
		hourNum,
		minute,
		slotMinutes,
		slotHeightPx,
		isHourEnd,
		isLastRow,
		effHours,
		options,
		actions,
	})
	const slotStart = withTime(col.day, { hour: hourNum, minute, second: 0 })

	return (
		<div
			aria-label={formatTimeSlotAriaLabel(
				slotStart,
				timeFormat,
				locale,
				col.resource?.title
			)}
			className={meta.cellSlot.className}
			data-all-day="false"
			data-cell="true"
			data-date={dayKey(col.day)}
			data-disabled={meta.isDisabled}
			data-end={meta.dataEnd}
			data-grid-col={keyboardProps['data-grid-col']}
			data-grid-row={keyboardProps['data-grid-row']}
			data-hour={String(hourNum).padStart(2, '0')}
			data-hour-end={meta.hourEnd}
			data-ilamy-part="time-slot"
			data-ilamy-slot="cell"
			data-last-row={meta.lastRow}
			data-minute={String(minute)}
			data-non-business={meta.nonBusiness}
			data-resource-id={meta.resourceId}
			data-slot-divider={meta.slotDivider}
			data-snap-minutes={meta.snapMinutes}
			data-start={meta.dataStart}
			data-testid={rendererKeys.testId.timeSlot(
				dayKey(col.day),
				hourNum,
				minute
			)}
			data-time-axis={meta.timeAxis}
			onClick={() => {
				handleCalendarCellClick(options, actions, meta.cellInfo, timezone)
			}}
			onFocus={keyboardProps.onFocus}
			onKeyDown={keyboardProps.onKeyDown}
			role="group"
			style={meta.cellSlot.style}
			tabIndex={keyboardProps.tabIndex}
		/>
	)
}
