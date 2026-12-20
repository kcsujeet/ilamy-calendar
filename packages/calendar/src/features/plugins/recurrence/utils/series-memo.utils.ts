import type { SeriesMemo } from '@/features/plugins/recurrence/recurrence.types'
import type { CalendarEvent, IsoDateString } from '@ilamy/calendar'
import { RRule } from 'rrule'
import { parseDate, toEpochMs } from '@/utils/temporal/temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type { RRuleOptions } from '../recurrence.types'
import { fromFloatingDate } from './floating-time.utils'
import { getEventParentUID } from './series-helpers.utils'

const WINDOW_MARGIN_DAYS = 42
const MS_PER_DAY = 86_400_000
const MAX_MEMOIZED_OCCURRENCES = 4096

const seriesMemos = new WeakMap<CalendarEvent, SeriesMemo>()

interface SeriesMemoInput {
	event: CalendarEvent
	rrule: RRuleOptions
	ruleOptions: RRuleOptions
	zone: string
	floatingUntil: Date | undefined
}

const isMatchingMemo = (
	memo: SeriesMemo | undefined,
	event: CalendarEvent,
	rrule: RRuleOptions,
	zone: string,
	floatingUntilMs: number | undefined
): memo is SeriesMemo =>
	Boolean(memo) &&
	memo?.rruleOptions === rrule &&
	memo?.start === event.start &&
	memo?.zone === zone &&
	memo?.floatingUntilMs === floatingUntilMs

export const readSeriesMemo = ({
	event,
	rrule,
	ruleOptions,
	zone,
	floatingUntil,
}: SeriesMemoInput): SeriesMemo => {
	const floatingUntilMs = floatingUntil?.getTime()
	const memo = seriesMemos.get(event)
	if (isMatchingMemo(memo, event, rrule, zone, floatingUntilMs)) {
		return memo
	}

	const freshMemo: SeriesMemo = {
		rruleOptions: rrule,
		start: event.start,
		zone,
		floatingUntilMs,
		rule: new RRule(ruleOptions),
		windowStartMs: Number.POSITIVE_INFINITY,
		windowEndMs: Number.NEGATIVE_INFINITY,
		windowOccurrences: [],
		instants: new Map(),
	}
	seriesMemos.set(event, freshMemo)
	return freshMemo
}

export const getOccurrencesBetween = (
	memo: SeriesMemo,
	after: Date,
	before: Date
): number[] => {
	const afterMs = after.getTime()
	const beforeMs = before.getTime()
	const hasInvalidBound = Number.isNaN(afterMs) || Number.isNaN(beforeMs)
	if (hasInvalidBound) {
		return memo.rule.between(after, before, true).map((date) => date.getTime())
	}

	const startsInsideWindow = afterMs >= memo.windowStartMs
	const endsInsideWindow = beforeMs <= memo.windowEndMs
	if (!(startsInsideWindow && endsInsideWindow)) {
		const marginMs = WINDOW_MARGIN_DAYS * MS_PER_DAY
		memo.windowStartMs = afterMs - marginMs
		memo.windowEndMs = beforeMs + marginMs
		memo.windowOccurrences = memo.rule
			.between(new Date(memo.windowStartMs), new Date(memo.windowEndMs), true)
			.map((date) => date.getTime())
	}

	const occurrences: number[] = []
	for (const occurrenceMs of memo.windowOccurrences) {
		if (occurrenceMs > beforeMs) break
		if (occurrenceMs >= afterMs) occurrences.push(occurrenceMs)
	}
	return occurrences
}

export const getOccurrenceInstant = (
	memo: SeriesMemo,
	occurrenceMs: number,
	zone: string
): ZonedDate => {
	const memoized = memo.instants.get(occurrenceMs)
	if (memoized) return memoized
	if (memo.instants.size >= MAX_MEMOIZED_OCCURRENCES) {
		memo.instants.clear()
	}
	const instant = fromFloatingDate(new Date(occurrenceMs), zone)
	memo.instants.set(occurrenceMs, instant)
	return instant
}

const overridesByEvents = new WeakMap<
	CalendarEvent[],
	Map<string, CalendarEvent[]>
>()

export const getOverridesBySeries = (
	events: CalendarEvent[]
): Map<string, CalendarEvent[]> => {
	const known = overridesByEvents.get(events)
	if (known) return known
	const overridesBySeries = new Map<string, CalendarEvent[]>()
	for (const event of events) {
		if (!event.recurrenceId) continue
		const seriesUid = getEventParentUID(event)
		const seriesOverrides = overridesBySeries.get(seriesUid)
		if (seriesOverrides) {
			seriesOverrides.push(event)
		} else {
			overridesBySeries.set(seriesUid, [event])
		}
	}
	overridesByEvents.set(events, overridesBySeries)
	return overridesBySeries
}

export const collectEpochInstants = (
	values: Array<IsoDateString | undefined>,
	zone: string
): Set<number> => {
	const instants = new Set<number>()
	for (const value of values) {
		if (!value) continue
		const parsed = parseDate(value, zone)
		if (parsed) instants.add(toEpochMs(parsed))
	}
	return instants
}
