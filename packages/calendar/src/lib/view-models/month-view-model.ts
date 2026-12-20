import type {
	MonthCellViewModel,
	BuildMonthViewModelInput,
	MonthViewModel,
	MonthWeekViewModel,
} from '@/lib/view-models/calendar-views.types'
import type { BusinessHours, CellInfo, Resource } from '@/types/calendar.types'
import { isBusinessDay } from '@/utils/business-hours/business-hours.utils'
import {
	getMonthWeeks,
	isToday,
	withoutHiddenDays,
} from '@/utils/date-grid.utils'
import {
	add,
	dayKey,
	startOf,
	toOffsetIso,
} from '@/utils/temporal/temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import {
	formatDate,
	getWeekNumber,
} from '@/utils/temporal/temporal-format.utils'
import { layoutHorizontal } from '../layout/layout-horizontal.utils'

const DEFAULT_DAY_MAX_EVENTS = 4

const buildMonthCell = (
	day: ZonedDate,
	currentDate: ZonedDate,
	effectiveBusinessHours: BusinessHours | BusinessHours[] | undefined,
	resource: Resource | undefined,
	isCellDisabled: ((info: CellInfo) => boolean) | undefined
): MonthCellViewModel => {
	const cellStart = startOf(day, 'day')
	const isOutsideMonth =
		day.month !== currentDate.month || day.year !== currentDate.year
	const cellInfo: CellInfo = {
		start: toOffsetIso(cellStart),
		end: toOffsetIso(add(cellStart, 1, 'day')),
		allDay: true,
		resource,
		isOutsideMonth,
	}
	const isNonBusiness = Boolean(
		effectiveBusinessHours && !isBusinessDay(day, effectiveBusinessHours)
	)
	const isDisabled = Boolean(isCellDisabled?.(cellInfo))

	return {
		date: day,
		key: dayKey(day),
		cellInfo,
		isToday: isToday(day),
		isOutsideMonth,
		isNonBusiness,
		isDisabled,
	}
}

/** Builds a framework-agnostic view model for a 6-week month grid. */
export const buildMonthViewModel = ({
	currentDate,
	events,
	firstDayOfWeek,
	locale,
	hiddenDays,
	weekNumbers = false,
	weekNumberCalculation = 'local',
	dayMaxEvents = DEFAULT_DAY_MAX_EVENTS,
	businessHours,
	resource,
	isCellDisabled,
}: BuildMonthViewModelInput): MonthViewModel => {
	const visibleWeeks = getMonthWeeks(currentDate, firstDayOfWeek)
		.map((week) => withoutHiddenDays(week, hiddenDays))
		.filter((week) => week.length > 0)

	const firstWeek = visibleWeeks.at(0) ?? []
	const colCount = Math.max(1, firstWeek.length)
	const weekdayHeaders = firstWeek.map((day) =>
		formatDate(day, { weekday: 'short' }, locale)
	)
	const effectiveBusinessHours = resource?.businessHours ?? businessHours

	const weeks = visibleWeeks.map((week): MonthWeekViewModel => {
		const firstDay = week.at(0)
		let weekNumber: number | undefined
		if (weekNumbers && firstDay) {
			weekNumber = getWeekNumber(firstDay, weekNumberCalculation, locale)
		}

		const days = week.map((day) =>
			buildMonthCell(
				day,
				currentDate,
				effectiveBusinessHours,
				resource,
				isCellDisabled
			)
		)
		const layout = layoutHorizontal({
			events,
			days: week,
			dayMaxEvents,
		})

		return { weekNumber, days, layout }
	})

	return { weeks, colCount, weekdayHeaders }
}
