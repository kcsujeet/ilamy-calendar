import {
	add,
	type CellInfo,
	dayKey,
	isBusinessDay,
	isToday,
	type Resource,
	startOf,
	toOffsetIso,
	toUtcIso,
} from '@/'
import type { MonthCellViewModel } from '@/lib/view-models/calendar-views.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveEffectiveBusinessHours } from '@/lib/renderer/utils/constraints.utils'
import { appendCellContentLabels } from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import type { GridCellKeyboardProps } from '@/lib/renderer/types/renderer-ui.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'

const MONTH_CELL_MIN_HEIGHT_PX = 60

const resolveCellSlotName = (cellModel: MonthCellViewModel) => {
	if (cellModel.isDisabled) return 'cellDisabled' as const
	if (cellModel.isToday) return 'cellToday' as const
	if (cellModel.isNonBusiness) return 'cellNonBusiness' as const
	return 'cell' as const
}

export const buildFallbackMonthCell = (
	day: ZonedDate,
	currentMonth: number,
	options: DomCalendarOptions,
	resource?: Resource
): MonthCellViewModel => {
	const cellStart = startOf(day, 'day')
	const isOutsideMonth = day.month !== currentMonth
	const cellInfo: CellInfo = {
		start: toOffsetIso(cellStart),
		end: toOffsetIso(add(cellStart, 1, 'day')),
		allDay: true,
		resource,
		isOutsideMonth,
	}
	const businessHours = resolveEffectiveBusinessHours(options, resource)
	return {
		date: day,
		key: dayKey(day),
		cellInfo,
		isToday: isToday(day),
		isOutsideMonth,
		isNonBusiness: Boolean(businessHours && !isBusinessDay(day, businessHours)),
		isDisabled: Boolean(options.isCellDisabled?.(cellInfo)),
	}
}

export const resolveMonthCellSlotProps = (
	cellModel: MonthCellViewModel,
	options: DomCalendarOptions,
	ownerState: RendererActions['ownerState']
) =>
	buildSlotProps(
		options.slotProps,
		resolveCellSlotName(cellModel),
		ownerState,
		options.getCellClassName?.(cellModel.cellInfo) || undefined,
		{ minHeight: `${MONTH_CELL_MIN_HEIGHT_PX}px` }
	)

export const isDayCellClickTarget = (
	target: HTMLElement | null,
	currentTarget: EventTarget | null
): boolean =>
	target === currentTarget ||
	target?.dataset.ilamyPart === 'cell-day-num' ||
	target?.dataset.ilamyPart === 'cell-header' ||
	target?.dataset.ilamyPart === 'week-num-inline' ||
	target?.dataset.ilamyPart === 'grid-cell-content'

const boolAttr = (cond: boolean | undefined) => (cond ? 'true' : undefined)

export const buildMonthCellAttrs = ({
	cellModel,
	dateKey,
	cellStart,
	cellEnd,
	role,
	isLastCol,
	ariaLabel,
	keyboardProps,
}: {
	cellModel: MonthCellViewModel
	dateKey: string
	cellStart: ZonedDate
	cellEnd: ZonedDate
	role?: 'gridcell' | 'group'
	isLastCol?: boolean
	ariaLabel?: string
	keyboardProps?: GridCellKeyboardProps
}) => {
	const { cellInfo, isToday: isTodayCell } = cellModel
	const resolvedTabIndex = role ? -1 : undefined
	let resourceId: string | undefined
	if (cellInfo.resource) resourceId = String(cellInfo.resource.id)
	return {
		'aria-current': isTodayCell ? ('date' as const) : undefined,
		'aria-label': ariaLabel,
		'data-all-day': 'true',
		'data-cell': 'true',
		'data-date': dateKey,
		'data-disabled': cellModel.isDisabled ? 'true' : 'false',
		'data-end': toUtcIso(cellEnd),
		'data-ilamy-slot': 'cell',
		'data-last-col': boolAttr(isLastCol),
		'data-non-business': boolAttr(cellModel.isNonBusiness),
		'data-outside-month': boolAttr(cellModel.isOutsideMonth),
		'data-resource-id': resourceId,
		'data-start': toUtcIso(cellStart),
		'data-testid': rendererKeys.testId.dayCell(dateKey),
		'data-today': boolAttr(isTodayCell),
		role,
		tabIndex: resolvedTabIndex,
		...keyboardProps,
	}
}

export const resolveMonthCellLabels = ({
	role,
	ariaLabel,
	hideDayNumber,
	weekNumber,
	hiddenCount,
	actions,
}: {
	role?: 'gridcell' | 'group'
	ariaLabel?: string
	hideDayNumber: boolean
	weekNumber?: number
	hiddenCount?: number
	actions: RendererActions
}) => {
	if (role === 'gridcell') {
		const effectiveWeek = hideDayNumber ? undefined : weekNumber
		let srDateLabel: string | undefined
		if (ariaLabel) {
			srDateLabel = appendCellContentLabels(ariaLabel, {
				weekNumber: effectiveWeek,
				weekLabel: actions.t('week'),
			})
		}
		return { ariaLabel: undefined, srDateLabel }
	}
	return {
		ariaLabel: appendCellContentLabels(ariaLabel, {
			hiddenCount,
			moreLabel: actions.t('more'),
		}),
		srDateLabel: undefined,
	}
}
