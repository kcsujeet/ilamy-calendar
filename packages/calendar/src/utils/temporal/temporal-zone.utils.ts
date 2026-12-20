import {
	fromEpochMilliseconds as instantFromEpochMs,
	toZonedDateTimeISO as instantToZonedDateTime,
} from 'temporal-polyfill/fns/Instant'
import {
	offset as getOffset,
	offsetNanoseconds as getOffsetNanoseconds,
	getTimeZoneTransition,
	isRecord as isZonedDate,
	type Record as ZonedDateTimeRecord,
} from 'temporal-polyfill/fns/ZonedDateTime'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

const NANOSECONDS_PER_MINUTE = 60_000_000_000

const toZdtRecord = (date: ZonedDate): ZonedDateTimeRecord => {
	if (isZonedDate(date)) return date
	return instantToZonedDateTime(
		instantFromEpochMs(date.epochMilliseconds),
		date.timeZoneId
	)
}

export const offsetMinutes = (date: ZonedDate): number =>
	getOffsetNanoseconds(toZdtRecord(date)) / NANOSECONDS_PER_MINUTE

/** Formatted UTC offset string such as `'+09:00'` or `'-05:00'`. */
export const getOffsetString = (date: ZonedDate): string =>
	getOffset(toZdtRecord(date))

/** Returns the next or previous DST transition instant in `date`'s zone, or `null`. */
export const getTransition = (
	date: ZonedDate,
	direction: 'next' | 'previous'
): ZonedDate | null => getTimeZoneTransition(toZdtRecord(date), direction)

/** Whether `zone` is a valid IANA time zone identifier accepted by `Intl`. */
export const isValidTimeZone = (zone: string): boolean => {
	try {
		new Intl.DateTimeFormat(undefined, { timeZone: zone })
		return true
	} catch {
		return false
	}
}
