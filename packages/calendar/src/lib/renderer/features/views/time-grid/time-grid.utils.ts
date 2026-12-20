import { HOUR_ROW_HEIGHT_PX } from '@/lib/renderer/constants/renderer.constants'
import {
	add,
	type BusinessHours,
	type CellInfo,
	isBusinessDay,
	type Resource,
	startOf,
	toOffsetIso,
	withTime,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveSlotMetaFromFlags } from '@/lib/renderer/utils/cell-slot.utils'
import { buildCurrentTimeIndicatorContext } from '@/lib/renderer/utils/slot-props.utils'
import { resolveSlotDuration } from '@/utils/helpers.utils'

const MIN_SLOT_ROW_HEIGHT_PX = 15
const DEFAULT_VERTICAL_EVENT_MIN_HEIGHT_PX = 15

export const resolveVerticalTimeGridRowMetrics = (
	slotDuration: number | undefined
) => {
	const slotMinutes = resolveSlotDuration(slotDuration)
	const slotsPerHour = 60 / slotMinutes
	const slotHeightPx = Math.max(
		MIN_SLOT_ROW_HEIGHT_PX,
		HOUR_ROW_HEIGHT_PX / slotsPerHour
	)
	return {
		slotMinutes,
		slotsPerHour,
		slotHeightPx,
		hourRowHeightPx: slotHeightPx * slotsPerHour,
	}
}

export const resolveVerticalMinEventHours = (
	verticalEventMinHeight: number | undefined,
	hourRowHeightPx: number
): number => {
	const hasValidMinHeight =
		verticalEventMinHeight !== undefined &&
		Number.isFinite(verticalEventMinHeight) &&
		verticalEventMinHeight >= 0
	let minHeightPx = DEFAULT_VERTICAL_EVENT_MIN_HEIGHT_PX
	if (hasValidMinHeight) minHeightPx = verticalEventMinHeight
	return minHeightPx / hourRowHeightPx
}

export const buildVerticalNowSlotContext = ({
	day,
	hours,
	timezone,
	percent,
	view,
	resource,
}: {
	day: ZonedDate
	hours: ZonedDate[]
	timezone: string
	percent: number
	view: 'day' | 'week' | 'month'
	resource?: Resource
}) => {
	const firstHour = hours.at(0)
	const lastHour = hours.at(-1)
	const rangeStart = toOffsetIso(
		withTime(day, { hour: firstHour?.hour ?? 0, minute: 0, second: 0 })
	)
	const rangeEnd = toOffsetIso(
		add(
			withTime(day, { hour: lastHour?.hour ?? 23, minute: 0, second: 0 }),
			1,
			'hour'
		)
	)
	return buildCurrentTimeIndicatorContext({
		timezone,
		rangeStart,
		rangeEnd,
		progress: percent,
		axis: 'vertical',
		resource,
		view,
	})
}

export const resolveDayGridCellSlotMeta = ({
	day,
	cellInfo,
	effHours,
	options,
	ownerState,
	extraStyle,
}: {
	day: ZonedDate
	cellInfo: CellInfo
	effHours: BusinessHours | BusinessHours[] | undefined
	options: DomCalendarOptions
	ownerState: RendererActions['ownerState']
	extraStyle: Record<string, string | number | undefined>
}) =>
	resolveSlotMetaFromFlags({
		isDisabled: Boolean(options.isCellDisabled?.(cellInfo)),
		isNonBusiness: Boolean(effHours && !isBusinessDay(day, effHours)),
		cellInfo,
		options,
		ownerState,
		extraStyle,
	})

export const resolveDailyResourceCellMeta = ({
	day,
	resource,
	effHours,
	options,
	actions,
}: {
	day: ZonedDate
	resource: Resource
	effHours: BusinessHours | BusinessHours[] | undefined
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	const cellStart = startOf(day, 'day')
	const cellEnd = add(cellStart, 1, 'day')
	const cellInfo: CellInfo = {
		start: toOffsetIso(cellStart),
		end: toOffsetIso(cellEnd),
		allDay: true,
		resource,
	}
	const { isDisabled, isNonBusiness, cellSlot } = resolveDayGridCellSlotMeta({
		day,
		cellInfo,
		effHours,
		options,
		ownerState: actions.ownerState,
		extraStyle: { height: `${HOUR_ROW_HEIGHT_PX}px` },
	})
	return { cellStart, cellEnd, cellInfo, isDisabled, isNonBusiness, cellSlot }
}
