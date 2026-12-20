import type { CalendarEvent, IsoDateString } from '@ilamy/calendar'
import {
	add,
	parseDate,
	resolveZone,
	subtract,
	toEpochMs,
	toOffsetIso,
} from '@/utils/temporal/temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import {
	elapsedDiff,
	overlapsRange,
} from '@/utils/temporal/temporal-compare.utils'
import type { RRuleOptions } from '../recurrence.types'
import { toFloatingDate } from './floating-time.utils'
import { getEventParentUID } from './series-helpers.utils'
import {
	collectEpochInstants,
	getOccurrenceInstant,
	getOccurrencesBetween,
	getOverridesBySeries,
	readSeriesMemo,
} from './series-memo.utils'
import type { SeriesMemo } from '@/features/plugins/recurrence/recurrence.types'

interface GenerateRecurringEventsProps {
	event: CalendarEvent
	currentEvents: CalendarEvent[]
	startDate: IsoDateString | ZonedDate
	endDate: IsoDateString | ZonedDate
	timezone?: string
}

const buildOccurrenceInstances = (options: {
	event: CalendarEvent
	parentUid: string
	memo: SeriesMemo
	occurrences: number[]
	skippedInstants: Set<number>
	eventDurationMs: number
	rangeStart: ZonedDate
	rangeEnd: ZonedDate
	zone: string
}): CalendarEvent[] => {
	const {
		event,
		parentUid,
		memo,
		occurrences,
		skippedInstants,
		eventDurationMs,
		rangeStart,
		rangeEnd,
		zone,
	} = options
	const recurringEvents: CalendarEvent[] = []
	for (const [index, occurrenceMs] of occurrences.entries()) {
		const occurrenceDate = getOccurrenceInstant(memo, occurrenceMs, zone)
		if (skippedInstants.has(toEpochMs(occurrenceDate))) continue
		const newEndTime = add(occurrenceDate, eventDurationMs, 'millisecond')
		const overlaps = overlapsRange(
			{ start: occurrenceDate, end: newEndTime },
			rangeStart,
			rangeEnd
		)
		if (!overlaps) continue
		recurringEvents.push({
			...event,
			id: `${event.id}_${index}`,
			start: toOffsetIso(occurrenceDate),
			end: toOffsetIso(newEndTime),
			uid: parentUid,
			rrule: undefined,
		})
	}
	return recurringEvents
}

interface ResolvedSeriesContext {
	rrule: RRuleOptions
	zone: string
	eventStart: ZonedDate
	eventEnd: ZonedDate
	rangeStart: ZonedDate
	rangeEnd: ZonedDate
	floatingUntil: Date | undefined
}

const resolveSeriesContext = ({
	event,
	startDate,
	endDate,
	timezone,
}: GenerateRecurringEventsProps): ResolvedSeriesContext | null => {
	const rrule = event.rrule
	if (!rrule) return null
	const zone = event.timezone ?? resolveZone(timezone)
	const eventStart = parseDate(event.start, zone)
	const eventEnd = parseDate(event.end, zone)
	const rangeStart = parseDate(startDate, zone)
	const rangeEnd = parseDate(endDate, zone)
	if (!(eventStart && eventEnd && rangeStart && rangeEnd)) return null
	const parsedUntil = rrule.until ? parseDate(rrule.until, zone) : undefined
	return {
		rrule,
		zone,
		eventStart,
		eventEnd,
		rangeStart,
		rangeEnd,
		floatingUntil: parsedUntil ? toFloatingDate(parsedUntil) : undefined,
	}
}

const expandRecurringSeries = (
	props: GenerateRecurringEventsProps
): CalendarEvent[] => {
	const ctx = resolveSeriesContext(props)
	if (!ctx) return []
	const { event, currentEvents } = props
	const {
		rrule,
		zone,
		eventStart,
		eventEnd,
		rangeStart,
		rangeEnd,
		floatingUntil,
	} = ctx

	const memo = readSeriesMemo({
		event,
		rrule,
		ruleOptions: {
			...rrule,
			dtstart: toFloatingDate(eventStart),
			until: floatingUntil,
		},
		zone,
		floatingUntil,
	})

	const parentUid = getEventParentUID(event)
	const overrides = getOverridesBySeries(currentEvents).get(parentUid) ?? []
	const skippedInstants = collectEpochInstants(
		[
			...overrides.map((override) => override.recurrenceId),
			...(event.exdates ?? []),
		],
		zone
	)

	const eventDurationMs = elapsedDiff(eventEnd, eventStart, 'millisecond')
	const occurrences = getOccurrencesBetween(
		memo,
		toFloatingDate(subtract(rangeStart, eventDurationMs, 'millisecond')),
		toFloatingDate(rangeEnd)
	)

	return buildOccurrenceInstances({
		event,
		parentUid,
		memo,
		occurrences,
		skippedInstants,
		eventDurationMs,
		rangeStart,
		rangeEnd,
		zone,
	})
}

export const generateRecurringEvents = (
	props: GenerateRecurringEventsProps
): CalendarEvent[] => {
	if (!props.event.rrule) return []
	try {
		return expandRecurringSeries(props)
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unknown error'
		throw new Error(
			`Invalid RRULE options: ${JSON.stringify(props.event.rrule)}. Error: ${message}`,
			{ cause: error }
		)
	}
}
