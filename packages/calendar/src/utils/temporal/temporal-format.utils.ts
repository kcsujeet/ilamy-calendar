import { startOf } from './temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { wallClockDiff } from './temporal-compare.utils'
const MILLISECONDS_PER_DAY = 86_400_000
const DAYS_PER_WEEK = 7
const SUNDAY_ISO_DAY = 7

const formatterCache = new Map<string, Intl.DateTimeFormat>()

const getFormatter = (
	timeZone: string,
	options: Intl.DateTimeFormatOptions,
	locale?: string
): Intl.DateTimeFormat => {
	const resolvedOptions: Intl.DateTimeFormatOptions = {
		...options,
		timeZone,
	}
	const key = `${locale ?? ''}|${JSON.stringify(resolvedOptions)}`
	let formatter = formatterCache.get(key)
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(locale, resolvedOptions)
		formatterCache.set(key, formatter)
	}
	return formatter
}

/**
 * Formats `date` using `Intl.DateTimeFormat`, always passing `date.timeZoneId`
 * explicitly so output never depends on the machine's timezone.
 */
export const formatDate = (
	date: ZonedDate,
	options: Intl.DateTimeFormatOptions,
	locale?: string
): string =>
	getFormatter(date.timeZoneId, options, locale).format(date.epochMilliseconds)

/**
 * Formats a start–end date range using `Intl.DateTimeFormat.prototype.formatRange`,
 * always passing `start.timeZoneId` explicitly.
 */
export const formatDateRange = (
	start: ZonedDate,
	end: ZonedDate,
	options: Intl.DateTimeFormatOptions,
	locale?: string
): string =>
	getFormatter(start.timeZoneId, options, locale).formatRange(
		start.epochMilliseconds,
		end.epochMilliseconds
	)

/**
 * Wall-clock difference as whole calendar days plus wall-clock time-of-day
 * delta in milliseconds (FullCalendar `diffDayAndTime`, `marker.ts:48-58`, v7.1.1).
 */
export const diffDayAndTime = (
	before: ZonedDate,
	after: ZonedDate
): { days: number; milliseconds: number } => {
	const beforeDay = startOf(before, 'day')
	const afterDay = startOf(after, 'day')
	const days = Math.round(wallClockDiff(afterDay, beforeDay, 'day'))
	const beforeTimeMs =
		((before.hour * 60 + before.minute) * 60 + before.second) * 1000 +
		before.millisecond
	const afterTimeMs =
		((after.hour * 60 + after.minute) * 60 + after.second) * 1000 +
		after.millisecond
	return { days, milliseconds: afterTimeMs - beforeTimeMs }
}

const THURSDAY_INDEX = 4
const ISO_WEEK_FIRST_DAY = 1
const ISO_WEEK_MINIMAL_DAYS = 4

const dayNumberFromYmd = (year: number, month: number, day: number): number =>
	Math.floor(Date.UTC(year, month - 1, day) / MILLISECONDS_PER_DAY)

const weekdayOfDayNumber = (dayNumber: number): number =>
	(((dayNumber + THURSDAY_INDEX) % DAYS_PER_WEEK) + DAYS_PER_WEEK) %
	DAYS_PER_WEEK

const countCalendarWeeks = (
	date: ZonedDate,
	firstDayOfWeek: number,
	firstDayOfYear: number
): number => {
	const day = dayNumberFromYmd(date.year, date.month, date.day)

	const firstWeekStart = (ofYear: number): number => {
		const anchor = dayNumberFromYmd(ofYear, 1, firstDayOfYear)
		const daysIntoWeek =
			(weekdayOfDayNumber(anchor) - firstDayOfWeek + DAYS_PER_WEEK) %
			DAYS_PER_WEEK
		return anchor - daysIntoWeek
	}

	const weeksSince = (startDayNumber: number): number =>
		Math.floor((day - startDayNumber) / DAYS_PER_WEEK) + 1

	if (day >= firstWeekStart(date.year + 1)) {
		return 1
	}
	if (day < firstWeekStart(date.year)) {
		return weeksSince(firstWeekStart(date.year - 1))
	}
	return weeksSince(firstWeekStart(date.year))
}

const readMinimalDays = (info: object, firstDay: number): number => {
	if ('minimalDays' in info && typeof info.minimalDays === 'number') {
		return info.minimalDays
	}
	return firstDay === ISO_WEEK_FIRST_DAY ? 4 : 1
}

const getLocaleWeekParams = (
	locale?: string
): { firstDayOfWeek: number; firstDayOfYear: number } => {
	try {
		const intlLocale = new Intl.Locale(locale ?? 'en-US')
		const info = intlLocale.getWeekInfo()
		const firstDayOfWeek = info.firstDay % SUNDAY_ISO_DAY
		const firstDayOfYear = readMinimalDays(info, info.firstDay)
		return { firstDayOfWeek, firstDayOfYear }
	} catch {
		// Fall back to Sunday / Jan 1 for unrecognized locale tags
	}
	return { firstDayOfWeek: 0, firstDayOfYear: 1 }
}

/**
 * Computes the calendar week number for `date`:
 * - `'ISO'`: ISO 8601 (Monday-first, week 1 contains Jan 4).
 * - `'local'`: locale's week rules via `Intl.Locale.prototype.getWeekInfo()`.
 */
export const getWeekNumber = (
	date: ZonedDate,
	calculation: 'local' | 'ISO',
	locale?: string
): number => {
	if (calculation === 'ISO') {
		return countCalendarWeeks(date, ISO_WEEK_FIRST_DAY, ISO_WEEK_MINIMAL_DAYS)
	}
	const { firstDayOfWeek, firstDayOfYear } = getLocaleWeekParams(locale)
	return countCalendarWeeks(date, firstDayOfWeek, firstDayOfYear)
}
