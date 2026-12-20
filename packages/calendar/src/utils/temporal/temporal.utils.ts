import type {
	ZonedDate,
	DateInput,
	DateFieldsInput,
	DateUnit,
	TimeFieldsInput,
	BoundaryUnit,
	DateFields,
} from '@/utils/temporal/temporal.types'
import { getISO } from 'temporal-polyfill/fns/Calendar'
import {
	fromEpochMilliseconds as instantFromEpochMs,
	fromString as instantFromString,
	toZonedDateTimeISO as instantToZonedDateTime,
} from 'temporal-polyfill/fns/Instant'
import { timeZoneId as getSystemTimeZoneId } from 'temporal-polyfill/fns/Now'
import { toString as plainDateToString } from 'temporal-polyfill/fns/PlainDate'
import {
	fromString as plainDateTimeFromString,
	toZonedDateTime as plainDateTimeToZonedDateTime,
} from 'temporal-polyfill/fns/PlainDateTime'
import {
	addDays,
	addHours,
	addMilliseconds,
	addMinutes,
	addMonths,
	addSeconds,
	addWeeks,
	addYears,
	daysInMonth as getDaysInMonth,
	dayOfWeek as getIsoDayOfWeek,
	isRecord as isZonedDate,
	roundToHour,
	roundToMinute,
	startOfDay,
	toPlainDate,
	withTimeZone,
	type Record as ZonedDateTimeRecord,
	fromFields as zdtFromFields,
	toString as zdtToString,
	withFields as zdtWithFields,
} from 'temporal-polyfill/fns/ZonedDateTime'

/** Immutable, timezone-aware instant in the ISO 8601 calendar. */
const isZonedDateValue = (value: unknown): value is ZonedDate =>
	isZonedDate(value)

const toZdtRecord = (date: ZonedDate): ZonedDateTimeRecord => {
	if (isZonedDate(date)) {
		return date
	}
	return instantToZonedDateTime(
		instantFromEpochMs(date.epochMilliseconds),
		date.timeZoneId
	)
}

const DAYS_PER_WEEK = 7
const SUNDAY_ISO_DAY = 7
const EXPLICIT_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i
const DISAMBIGUATION_COMPATIBLE = { disambiguation: 'compatible' as const }

const hasExplicitOffset = (value: string): boolean => {
	const timePart = value.split(/[Tt\s]/).at(1)
	if (!timePart) {
		return false
	}
	return EXPLICIT_OFFSET.test(timePart)
}

/** Returns `timezone` when provided, otherwise the runtime's IANA time zone. */
export const resolveZone = (timezone?: string): string =>
	timezone ?? getSystemTimeZoneId()

/**
 * Current instant in `timezone` (or the runtime's time zone).
 * Reads `Date.now()` rather than `Temporal.Now` so fake clocks in Playwright
 * (`page.clock.install`), Vitest, Jest, and Bun control the calendar's clock.
 */
export const now = (timezone?: string): ZonedDate =>
	instantToZonedDateTime(instantFromEpochMs(Date.now()), resolveZone(timezone))

/**
 * Parses an ISO string, `Date`, epoch ms, or `ZonedDate` into `timezone`.
 *
 * Follows RFC 5545 §3.3.5 and FullCalendar's `timeZone` rule:
 * - Offset-carrying strings, `Date`, numbers, and `ZonedDate` keep their
 *   instant and display in `zone`.
 * - Offset-less strings (`'2026-03-02'`, `'2026-03-02T09:00'`) are anchored in
 *   `zone` with `disambiguation: 'compatible'` (repeated autumn time → first
 *   occurrence; skipped spring time → shifted forward by the gap).
 * - Missing or unparseable inputs return `undefined` without throwing.
 */
export const parseDate = (
	input: DateInput | undefined,
	timezone?: string
): ZonedDate | undefined => {
	if (input === undefined) {
		return undefined
	}
	const zone = resolveZone(timezone)

	if (isZonedDateValue(input)) {
		if (input.timeZoneId === zone) {
			return input
		}
		return withTimeZone(toZdtRecord(input), zone)
	}

	if (input instanceof Date) {
		const ms = input.getTime()
		if (!Number.isFinite(ms)) {
			return undefined
		}
		return instantToZonedDateTime(instantFromEpochMs(ms), zone)
	}

	if (typeof input === 'number') {
		if (!Number.isFinite(input)) {
			return undefined
		}
		return instantToZonedDateTime(instantFromEpochMs(input), zone)
	}

	const trimmed = input.trim()
	if (trimmed.length === 0) {
		return undefined
	}

	try {
		if (hasExplicitOffset(trimmed)) {
			const instant = instantFromString(trimmed)
			return instantToZonedDateTime(instant, zone)
		}
		const plain = plainDateTimeFromString(trimmed, getISO)
		return plainDateTimeToZonedDateTime(plain, zone, DISAMBIGUATION_COMPATIBLE)
	} catch {
		return undefined
	}
}

/** Builds a `ZonedDate` from calendar/clock fields in `timezone`. */
export const fromFields = (
	fields: DateFieldsInput,
	timezone?: string
): ZonedDate =>
	zdtFromFields(
		{
			year: fields.year,
			month: fields.month,
			day: fields.day,
			hour: fields.hour ?? 0,
			minute: fields.minute ?? 0,
			second: fields.second ?? 0,
			millisecond: fields.millisecond ?? 0,
			timeZone: resolveZone(timezone),
		},
		DISAMBIGUATION_COMPATIBLE
	)

/** Converts `date` to display in `timezone` without moving its instant. */
export const withZone = (date: ZonedDate, timezone: string): ZonedDate => {
	if (date.timeZoneId === timezone) {
		return date
	}
	return withTimeZone(toZdtRecord(date), timezone)
}

const ADD_BY_UNIT: Record<
	DateUnit,
	(d: ZonedDateTimeRecord, n: number) => ZonedDateTimeRecord
> = {
	year: addYears,
	month: addMonths,
	week: addWeeks,
	day: addDays,
	hour: addHours,
	minute: addMinutes,
	second: addSeconds,
	millisecond: addMilliseconds,
}

export const add = (
	date: ZonedDate,
	amount: number,
	unit: DateUnit
): ZonedDate => ADD_BY_UNIT[unit](toZdtRecord(date), amount)

export const subtract = (
	date: ZonedDate,
	amount: number,
	unit: DateUnit
): ZonedDate => ADD_BY_UNIT[unit](toZdtRecord(date), -amount)

/** Replaces clock fields on `date`'s calendar day in its own timezone. */
export const withTime = (date: ZonedDate, time: TimeFieldsInput): ZonedDate =>
	zdtWithFields(
		toZdtRecord(date),
		{
			hour: time.hour ?? date.hour,
			minute: time.minute ?? date.minute,
			second: time.second ?? date.second,
			millisecond: time.millisecond ?? date.millisecond,
		},
		DISAMBIGUATION_COMPATIBLE
	)

/** Converts ISO day-of-week (1=Mon..7=Sun) to JS day-of-week (0=Sun..6=Sat). */
const toJsDayOfWeek = (date: ZonedDate): number =>
	getIsoDayOfWeek(toZdtRecord(date)) % SUNDAY_ISO_DAY

/** Start of `unit` in `date`'s timezone (`weekStart`: 0 = Sun .. 6 = Sat). */
export const startOf = (
	date: ZonedDate,
	unit: BoundaryUnit,
	weekStart = 0
): ZonedDate => {
	const rec = toZdtRecord(date)
	if (unit === 'day') {
		return startOfDay(rec)
	}
	if (unit === 'hour') {
		return roundToHour(rec, 'floor')
	}
	if (unit === 'minute') {
		return roundToMinute(rec, 'floor')
	}
	if (unit === 'week') {
		const normalizedWeekStart =
			((weekStart % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK
		const offsetFromWeekStart =
			(toJsDayOfWeek(date) - normalizedWeekStart + DAYS_PER_WEEK) %
			DAYS_PER_WEEK
		return startOfDay(addDays(rec, -offsetFromWeekStart))
	}
	if (unit === 'month') {
		return startOfDay(
			toZdtRecord(
				fromFields(
					{ year: date.year, month: date.month, day: 1 },
					date.timeZoneId
				)
			)
		)
	}
	return startOfDay(
		toZdtRecord(
			fromFields({ year: date.year, month: 1, day: 1 }, date.timeZoneId)
		)
	)
}

/** Last millisecond of `unit` in `date`'s timezone. */
export const endOf = (
	date: ZonedDate,
	unit: BoundaryUnit,
	weekStart = 0
): ZonedDate => {
	const unitStart = startOf(date, unit, weekStart)
	const nextUnitStart = add(unitStart, 1, unit)
	return addMilliseconds(toZdtRecord(nextUnitStart), -1)
}

export const getFields = (date: ZonedDate): DateFields => ({
	year: date.year,
	month: date.month,
	day: date.day,
	hour: date.hour,
	minute: date.minute,
	second: date.second,
	millisecond: date.millisecond,
	dayOfWeek: toJsDayOfWeek(date),
	daysInMonth: getDaysInMonth(toZdtRecord(date)),
})

export const toEpochMs = (date: ZonedDate): number => date.epochMilliseconds

export const toDate = (date: ZonedDate): Date =>
	new Date(date.epochMilliseconds)

export const toUtcIso = (date: ZonedDate): string =>
	new Date(date.epochMilliseconds).toISOString()

export const toOffsetIso = (date: ZonedDate): string =>
	zdtToString(toZdtRecord(date), { timeZoneName: 'never' })

/** `YYYY-MM-DD` in `date`'s own timezone: the stable per-day key. */
export const dayKey = (date: ZonedDate): string =>
	plainDateToString(toPlainDate(toZdtRecord(date)))
