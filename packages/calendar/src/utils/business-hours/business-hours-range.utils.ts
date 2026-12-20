import type {
	BusinessHoursRange,
	SelectionConstraintOptions,
} from '@/utils/calendar-utils.types'
import type { BusinessHours, CellInfo } from '@/types/calendar.types'
import {
	DEFAULT_END_HOUR,
	DEFAULT_START_HOUR,
	MINUTES_PER_HOUR,
} from '@/utils/calendar-grid.constants'
import {
	isRangeWithinBusinessHours,
	processBusinessHours,
	toBoundaryMinutes,
	toEndBoundaryMinutes,
} from './business-hours.utils'
import { parseDate } from '../temporal/temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

/** Calculates the union of business hours ranges across dates and/or resources. */
export const calculateBusinessHoursRange = (options: {
	allDates: ZonedDate[]
	businessHours?: BusinessHours | BusinessHours[]
	resourceBusinessHours?: (BusinessHours | BusinessHours[])[]
	hideNonBusinessHours?: boolean
}): BusinessHoursRange => {
	const {
		allDates,
		businessHours,
		resourceBusinessHours = [],
		hideNonBusinessHours,
	} = options

	let minStart = 24
	let maxEnd = 0
	let hasBusinessHours = false

	const onMatch = (config: BusinessHours) => {
		hasBusinessHours = true
		minStart = Math.min(
			minStart,
			toBoundaryMinutes(config.startTime, DEFAULT_START_HOUR) / MINUTES_PER_HOUR
		)
		maxEnd = Math.max(
			maxEnd,
			toEndBoundaryMinutes(config.endTime, DEFAULT_END_HOUR) / MINUTES_PER_HOUR
		)
	}

	const processAll = (date?: ZonedDate) => {
		processBusinessHours(businessHours, { date, onMatch })
		for (const resourceHours of resourceBusinessHours) {
			processBusinessHours(resourceHours, { date, onMatch })
		}
	}

	for (const date of allDates) {
		processAll(date)
	}

	if (!hasBusinessHours && hideNonBusinessHours) {
		processAll()
		if (!hasBusinessHours) {
			minStart = DEFAULT_START_HOUR
			maxEnd = DEFAULT_END_HOUR
			hasBusinessHours = true
		}
	}

	return { minStart, maxEnd, hasBusinessHours }
}

/** Options evaluated when checking cell click / drag-to-create selection constraints. */
/** Evaluates `isCellDisabled` and `disableNonBusinessHours` for a cell range. */
export const isSelectionAllowed = (
	cell: CellInfo,
	options: SelectionConstraintOptions,
	timezone: string
): boolean => {
	if (options.isCellDisabled?.(cell)) return false
	if (!options.disableNonBusinessHours) return true

	const start = parseDate(cell.start, timezone)
	const end = parseDate(cell.end, timezone)
	if (!(start && end)) return false
	const effectiveHours = cell.resource?.businessHours ?? options.businessHours
	return isRangeWithinBusinessHours({
		start,
		end,
		allDay: Boolean(cell.allDay),
		businessHours: effectiveHours,
	})
}
