import type { WeekDays } from '@/types/calendar.types'

export const MINUTES_PER_HOUR = 60

export const DEFAULT_START_HOUR = 9

export const DEFAULT_END_HOUR = 17

/**
 * Standard Monday–Friday default for a single `BusinessHours` object omitting
 * Days of the week defaulted when a {@link BusinessHours} entry omits
 * `daysOfWeek` (all 7 days).
 */
export const DEFAULT_BUSINESS_DAYS: readonly WeekDays[] = [
	'sunday',
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
]

export const DAYS_IN_WEEK = 7

export const HOURS_IN_DAY = 24

export const MONTH_GRID_WEEKS = 6

export const WEEK_DAYS_NUMBER_MAP: Record<WeekDays, number> = {
	sunday: 0,
	monday: 1,
	tuesday: 2,
	wednesday: 3,
	thursday: 4,
	friday: 5,
	saturday: 6,
}
