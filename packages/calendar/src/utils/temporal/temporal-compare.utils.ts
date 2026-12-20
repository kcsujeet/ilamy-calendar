import type {
	BoundaryUnit,
	ZonedDate,
	ZonedInterval,
} from '@/utils/temporal/temporal.types'
import { dayKey, startOf } from './temporal.utils'

const MILLISECONDS_PER_MINUTE = 60_000
const MILLISECONDS_PER_HOUR = 3_600_000
const MILLISECONDS_PER_DAY = 86_400_000

export const isBefore = (
	a: ZonedDate,
	b: ZonedDate,
	unit?: BoundaryUnit
): boolean => {
	if (unit) {
		return startOf(a, unit).epochNanoseconds < startOf(b, unit).epochNanoseconds
	}
	return a.epochNanoseconds < b.epochNanoseconds
}

export const isAfter = (
	a: ZonedDate,
	b: ZonedDate,
	unit?: BoundaryUnit
): boolean => {
	if (unit) {
		return startOf(a, unit).epochNanoseconds > startOf(b, unit).epochNanoseconds
	}
	return a.epochNanoseconds > b.epochNanoseconds
}

export const isSameInstant = (a: ZonedDate, b: ZonedDate): boolean =>
	a.epochNanoseconds === b.epochNanoseconds

export const isSameOrBefore = (
	a: ZonedDate,
	b: ZonedDate,
	unit?: BoundaryUnit
): boolean => {
	if (unit) {
		return (
			startOf(a, unit).epochNanoseconds <= startOf(b, unit).epochNanoseconds
		)
	}
	return a.epochNanoseconds <= b.epochNanoseconds
}

export const isSameOrAfter = (
	a: ZonedDate,
	b: ZonedDate,
	unit?: BoundaryUnit
): boolean => {
	if (unit) {
		return (
			startOf(a, unit).epochNanoseconds >= startOf(b, unit).epochNanoseconds
		)
	}
	return a.epochNanoseconds >= b.epochNanoseconds
}

export const isSameDay = (a: ZonedDate, b: ZonedDate): boolean =>
	dayKey(a) === dayKey(b)

/**
 * Whether `interval` overlaps `[start, end]`, with `start` inclusive and `end`
 * exclusive (RFC 5545 DTEND). Zero-duration intervals are placed by `start`.
 */
export const overlapsRange = (
	interval: ZonedInterval,
	start: ZonedDate,
	end: ZonedDate
): boolean => {
	const startsInRange =
		isSameOrAfter(interval.start, start) && isSameOrBefore(interval.start, end)
	const endsInRange =
		isAfter(interval.end, start) && isSameOrBefore(interval.end, end)
	const spansRange =
		isBefore(interval.start, start) && isAfter(interval.end, end)
	return startsInRange || endsInRange || spansRange
}

const MS_PER_DIFF_UNIT: Record<
	'day' | 'hour' | 'minute' | 'millisecond',
	number
> = {
	day: MILLISECONDS_PER_DAY,
	hour: MILLISECONDS_PER_HOUR,
	minute: MILLISECONDS_PER_MINUTE,
	millisecond: 1,
}

/** Elapsed time difference (`end - start`) in `unit`. */
export const elapsedDiff = (
	end: ZonedDate,
	start: ZonedDate,
	unit: 'day' | 'hour' | 'minute' | 'millisecond'
): number =>
	(end.epochMilliseconds - start.epochMilliseconds) / MS_PER_DIFF_UNIT[unit]

/**
 * Wall-clock difference (`end - start`) as a clock face reads it, for placing
 * events on a grid labelled by clock hour across DST transitions.
 */
export const wallClockDiff = (
	end: ZonedDate,
	start: ZonedDate,
	unit: 'day' | 'hour' | 'minute'
): number => {
	const endWallMs = Date.UTC(
		end.year,
		end.month - 1,
		end.day,
		end.hour,
		end.minute,
		end.second,
		end.millisecond
	)
	const startWallMs = Date.UTC(
		start.year,
		start.month - 1,
		start.day,
		start.hour,
		start.minute,
		start.second,
		start.millisecond
	)
	return (endWallMs - startWallMs) / MS_PER_DIFF_UNIT[unit]
}

export const minDate = (a: ZonedDate, b: ZonedDate): ZonedDate =>
	isBefore(a, b) ? a : b

export const maxDate = (a: ZonedDate, b: ZonedDate): ZonedDate =>
	isAfter(a, b) ? a : b
