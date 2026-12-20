import type { CalendarEvent } from '@ilamy/calendar'
import { type ByWeekday, RRule, Weekday } from 'rrule'
import {
	add,
	getFields,
	now,
	parseDate,
	startOf,
	toDate,
	toOffsetIso,
	toUtcIso,
	withTime,
} from '@/utils/temporal/temporal.utils'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import {
	elapsedDiff,
	isAfter,
	wallClockDiff,
} from '@/utils/temporal/temporal-compare.utils'
import type { RRuleOptions } from '../recurrence.types'
import { getNthWeekdayOfMonth } from './recurrence-presets.utils'
import { getOccurrenceStartISO } from './series-helpers.utils'

export const mustZoned = (
	value: string | Date | undefined,
	zone: string
): ZonedDate => parseDate(value, zone) ?? now(zone)

export const withTimeOfDay = (
	target: ZonedDate,
	source: ZonedDate
): ZonedDate =>
	withTime(target, {
		hour: source.hour,
		minute: source.minute,
		second: source.second,
		millisecond: source.millisecond,
	})

const isRepeatRemoved = (updates: Partial<CalendarEvent>): boolean =>
	'rrule' in updates && updates.rrule === undefined

interface FollowingSeriesArgs {
	baseEvent: CalendarEvent
	targetEvent: CalendarEvent
	updates: Partial<CalendarEvent>
	occurrencesBefore: number
	zone: string
}

const getFollowingSeriesStart = (
	targetEvent: CalendarEvent,
	editedStart: ZonedDate,
	zone: string
): ZonedDate => {
	const originalStart = mustZoned(getOccurrenceStartISO(targetEvent), zone)
	const targetDay = startOf(mustZoned(targetEvent.start, zone), 'day')
	const editedDay = startOf(editedStart, 'day')
	const daysMoved = Math.round(wallClockDiff(editedDay, targetDay, 'day'))
	return withTimeOfDay(add(originalStart, daysMoved, 'day'), editedStart)
}

const toWeekday = (day: ByWeekday): Weekday => {
	if (typeof day === 'number') return new Weekday(day)
	if (typeof day === 'string') return RRule[day]
	return day
}

const getRRuleWeekdayNumber = (day: ZonedDate): number =>
	(getFields(day).dayOfWeek + 6) % 7

const weekdayOccursOn = (entry: ByWeekday, day: ZonedDate): boolean => {
	const { weekday, n: nth } = toWeekday(entry)
	const isSameWeekday = weekday === getRRuleWeekdayNumber(day)
	const isSameNth =
		nth === undefined ||
		nth === getNthWeekdayOfMonth(toDate(day), day.timeZoneId)
	return isSameWeekday && isSameNth
}

const moveWeekday = (entry: ByWeekday, to: ZonedDate): Weekday => {
	const { n: sourceNth } = toWeekday(entry)
	let nth: number | undefined
	if (sourceNth !== undefined) {
		nth = getNthWeekdayOfMonth(toDate(to), to.timeZoneId)
	}
	return new Weekday(getRRuleWeekdayNumber(to), nth)
}

const moveEntries = <T>(
	entries: T[],
	occursOn: (entry: T, day: ZonedDate) => boolean,
	move: (entry: T) => T,
	{ from, to }: { from: ZonedDate; to: ZonedDate }
): T[] => {
	const namesNewDay = entries.some((entry) => occursOn(entry, to))
	if (namesNewDay) return entries
	return entries.map((entry) => (occursOn(entry, from) ? move(entry) : entry))
}

const toArray = <T>(value: T | T[]): T[] =>
	Array.isArray(value) ? value : [value]

const moveRuleToStart = (
	rule: RRuleOptions,
	days: { from: ZonedDate; to: ZonedDate }
): RRuleOptions => {
	const { to } = days
	const moved = { ...rule }
	if (rule.byweekday != null) {
		moved.byweekday = moveEntries(
			toArray(rule.byweekday),
			weekdayOccursOn,
			(entry) => moveWeekday(entry, to),
			days
		)
	}
	if (rule.bymonthday != null) {
		moved.bymonthday = moveEntries(
			toArray(rule.bymonthday),
			(date, day) => date === day.day,
			() => to.day,
			days
		)
	}
	if (rule.bymonth != null) {
		moved.bymonth = moveEntries(
			toArray(rule.bymonth),
			(month, day) => month === day.month,
			() => to.month,
			days
		)
	}
	return moved
}

const getFollowingRule = ({
	baseEvent,
	targetEvent,
	updates,
	occurrencesBefore,
	dtstart,
	zone,
}: FollowingSeriesArgs & { dtstart: ZonedDate }): RRuleOptions => {
	const originalStart = mustZoned(getOccurrenceStartISO(targetEvent), zone)
	const mergedRule = moveRuleToStart(
		{ ...baseEvent.rrule, ...updates.rrule } as RRuleOptions,
		{ from: originalStart, to: dtstart }
	)
	const submittedCount = mergedRule.count
	const isCountUnchanged = submittedCount === baseEvent.rrule?.count
	let count = submittedCount
	if (isCountUnchanged && typeof submittedCount === 'number') {
		count = submittedCount - occurrencesBefore
	}
	return { ...mergedRule, count, dtstart: toDate(dtstart) } as RRuleOptions
}

export const buildFollowingSeriesEvent = (
	args: FollowingSeriesArgs
): CalendarEvent => {
	const { baseEvent, targetEvent, updates, zone } = args
	const baseStart = mustZoned(baseEvent.start, zone)
	const baseEnd = mustZoned(baseEvent.end, zone)
	const editedStart = mustZoned(updates.start ?? targetEvent.start, zone)
	const newSeriesStart = getFollowingSeriesStart(targetEvent, editedStart, zone)
	let durationMs = elapsedDiff(baseEnd, baseStart, 'millisecond')
	if (updates.end) {
		durationMs = elapsedDiff(
			mustZoned(updates.end, zone),
			editedStart,
			'millisecond'
		)
	}
	const newSeriesEnd = add(newSeriesStart, durationMs, 'millisecond')
	const newSeriesId = `${baseEvent.id}_following`
	const newEvent: CalendarEvent = {
		...baseEvent,
		...updates,
		id: newSeriesId,
		start: toOffsetIso(newSeriesStart),
		end: toOffsetIso(newSeriesEnd),
		recurrenceId: undefined,
	}

	if (isRepeatRemoved(updates)) {
		return { ...newEvent, rrule: undefined, uid: undefined, exdates: undefined }
	}

	const originalStart = mustZoned(getOccurrenceStartISO(targetEvent), zone)
	const carriedExdates = (baseEvent.exdates ?? [])
		.filter((iso) => {
			const parsed = parseDate(iso, zone)
			return Boolean(parsed && isAfter(parsed, originalStart))
		})
		.map((iso) => toUtcIso(withTimeOfDay(mustZoned(iso, zone), editedStart)))
	return {
		...newEvent,
		rrule: getFollowingRule({ ...args, dtstart: newSeriesStart }),
		uid: `${newSeriesId}@ilamy.calendar`,
		exdates: carriedExdates,
	}
}

export const applyAllScopeUpdates = (
	baseEvent: CalendarEvent,
	updates: Partial<CalendarEvent>,
	zone: string
): { start: ZonedDate; end: ZonedDate; rrule: RRuleOptions | undefined } => {
	const baseStart = mustZoned(baseEvent.start, zone)
	const baseEnd = mustZoned(baseEvent.end, zone)
	let newStart = baseStart
	if (updates.start) {
		newStart = withTimeOfDay(baseStart, mustZoned(updates.start, zone))
	}

	let newEnd = baseEnd
	if (updates.start && updates.end) {
		const durationMs = elapsedDiff(
			mustZoned(updates.end, zone),
			mustZoned(updates.start, zone),
			'millisecond'
		)
		newEnd = add(newStart, durationMs, 'millisecond')
	} else if (updates.start) {
		const durationMs = elapsedDiff(baseEnd, baseStart, 'millisecond')
		newEnd = add(newStart, durationMs, 'millisecond')
	} else if (updates.end) {
		newEnd = withTimeOfDay(baseEnd, mustZoned(updates.end, zone))
	}

	let mergedRrule = updates.rrule ?? baseEvent.rrule
	if (isRepeatRemoved(updates)) {
		mergedRrule = undefined
	}
	let newRrule: RRuleOptions | undefined
	if (mergedRrule) {
		newRrule = { ...mergedRrule, dtstart: toDate(newStart) }
	}

	return { start: newStart, end: newEnd, rrule: newRrule }
}
