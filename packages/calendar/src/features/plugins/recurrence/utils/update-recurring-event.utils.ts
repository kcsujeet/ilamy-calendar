import type { CalendarEvent, PluginMutationResult } from '@ilamy/calendar'
import {
	add,
	resolveZone,
	toOffsetIso,
	toUtcIso,
} from '@/utils/temporal/temporal.utils'
import { elapsedDiff } from '@/utils/temporal/temporal-compare.utils'
import {
	countOccurrencesBefore,
	cutSeriesBefore,
	findBaseEventIndex,
	getEventParentUID,
	getOccurrenceStartISO,
} from './series-helpers.utils'
import {
	applyAllScopeUpdates,
	buildFollowingSeriesEvent,
	mustZoned,
	withTimeOfDay,
} from './update-recurring-series.utils'

interface UpdateRecurringEventProps {
	targetEvent: CalendarEvent
	updates: Partial<CalendarEvent>
	currentEvents: CalendarEvent[]
	scope: 'this' | 'following' | 'all'
	timezone?: string
}

interface ScopedUpdateContext {
	targetEvent: CalendarEvent
	updates: Partial<CalendarEvent>
	updatedEvents: CalendarEvent[]
	baseEventIndex: number
	baseEvent: CalendarEvent
	zone: string
}

const getThisScopeRecurrenceId = (
	targetEvent: CalendarEvent,
	isOverrideEvent: boolean,
	zone: string
): string => {
	if (isOverrideEvent && targetEvent.recurrenceId) {
		return targetEvent.recurrenceId
	}
	return toUtcIso(mustZoned(targetEvent.start, zone))
}

interface ReplaceStoredOverrideArgs {
	updatedEvents: CalendarEvent[]
	targetEvent: CalendarEvent
	detachedOverride: CalendarEvent
	updatedBaseEvent: CalendarEvent
	baseChanged: boolean
}

const replaceStoredOverride = ({
	updatedEvents,
	targetEvent,
	detachedOverride,
	updatedBaseEvent,
	baseChanged,
}: ReplaceStoredOverrideArgs): PluginMutationResult => {
	const overrideIndex = updatedEvents.findIndex(
		(entry) => entry.id === targetEvent.id
	)
	if (overrideIndex === -1) {
		throw new Error('Detached override not found')
	}
	updatedEvents[overrideIndex] = detachedOverride
	let updated = [detachedOverride]
	if (baseChanged) updated = [updatedBaseEvent, detachedOverride]
	return { events: updatedEvents, updated, added: [], deleted: [] }
}

const updateThisScope = ({
	targetEvent,
	updates,
	updatedEvents,
	baseEventIndex,
	baseEvent,
	zone,
}: ScopedUpdateContext): PluginMutationResult => {
	const seriesUid = getEventParentUID(baseEvent)
	const isOverrideEvent = Boolean(
		targetEvent.recurrenceId && !targetEvent.rrule
	)
	const recurrenceId = getThisScopeRecurrenceId(
		targetEvent,
		isOverrideEvent,
		zone
	)

	const existingExdates = baseEvent.exdates || []
	let nextExdates = existingExdates
	if (!existingExdates.includes(recurrenceId)) {
		nextExdates = [...existingExdates, recurrenceId]
	}
	const baseChanged =
		nextExdates !== existingExdates || baseEvent.uid !== seriesUid

	const updatedBaseEvent: CalendarEvent = {
		...baseEvent,
		exdates: nextExdates,
		uid: seriesUid,
	}
	updatedEvents[baseEventIndex] = updatedBaseEvent

	const detachedOverride: CalendarEvent = {
		...targetEvent,
		...updates,
		recurrenceId,
		rrule: undefined,
		uid: seriesUid,
	}

	if (isOverrideEvent) {
		return replaceStoredOverride({
			updatedEvents,
			targetEvent,
			detachedOverride,
			updatedBaseEvent,
			baseChanged,
		})
	}

	const modifiedEvent: CalendarEvent = {
		...detachedOverride,
		id: `${baseEvent.id}_modified_${Date.now()}`,
	}
	updatedEvents.push(modifiedEvent)
	return {
		events: updatedEvents,
		updated: [updatedBaseEvent],
		added: [modifiedEvent],
		deleted: [],
	}
}

const replaceSeriesBase = (
	updatedEvents: CalendarEvent[],
	seriesUid: string,
	replacement: CalendarEvent
): PluginMutationResult => {
	const isDetachedOverrideOfSeries = (entry: CalendarEvent): boolean => {
		const isDetachedOverride = Boolean(entry.recurrenceId) && !entry.rrule
		const belongsToSeries = getEventParentUID(entry) === seriesUid
		return isDetachedOverride && belongsToSeries
	}
	return {
		events: updatedEvents.filter((entry) => !isDetachedOverrideOfSeries(entry)),
		updated: [replacement],
		added: [],
		deleted: updatedEvents.filter(isDetachedOverrideOfSeries),
	}
}

const updateFollowingScope = ({
	targetEvent,
	updates,
	updatedEvents,
	baseEventIndex,
	baseEvent,
	zone,
}: ScopedUpdateContext): PluginMutationResult => {
	const occurrenceStartISO = getOccurrenceStartISO(targetEvent)
	const occurrencesBefore = countOccurrencesBefore(
		baseEvent,
		occurrenceStartISO,
		zone
	)
	const newSeriesEvent = buildFollowingSeriesEvent({
		baseEvent,
		targetEvent,
		updates,
		occurrencesBefore,
		zone,
	})
	const isFirstOccurrence = occurrencesBefore === 0

	if (isFirstOccurrence) {
		const seriesUid = getEventParentUID(baseEvent)
		const staysSeries = Boolean(newSeriesEvent.rrule)
		const replacement: CalendarEvent = {
			...newSeriesEvent,
			id: baseEvent.id,
			uid: staysSeries ? seriesUid : undefined,
		}
		updatedEvents[baseEventIndex] = replacement
		return replaceSeriesBase(updatedEvents, seriesUid, replacement)
	}

	const { terminatedEvent, isFollowingOverride } = cutSeriesBefore(
		baseEvent,
		occurrenceStartISO,
		zone
	)
	updatedEvents[baseEventIndex] = terminatedEvent
	updatedEvents.push(newSeriesEvent)

	const followingOverrides = updatedEvents.filter(isFollowingOverride)
	const events = updatedEvents.filter((entry) => !isFollowingOverride(entry))
	return {
		events,
		updated: [terminatedEvent],
		added: [newSeriesEvent],
		deleted: followingOverrides,
	}
}

const updateAllScope = ({
	targetEvent,
	updates,
	updatedEvents,
	baseEventIndex,
	baseEvent,
	zone,
}: ScopedUpdateContext): PluginMutationResult => {
	const seriesUid = getEventParentUID(baseEvent)
	const anchored = applyAllScopeUpdates(baseEvent, updates, zone)
	const staysSeries = Boolean(anchored.rrule)
	const updatedBaseEvent: CalendarEvent = {
		...baseEvent,
		...updates,
		id: baseEvent.id,
		start: toOffsetIso(anchored.start),
		end: toOffsetIso(anchored.end),
		rrule: anchored.rrule,
		exdates: undefined,
		uid: staysSeries ? seriesUid : undefined,
	}
	updatedEvents[baseEventIndex] = updatedBaseEvent

	const targetStart = mustZoned(targetEvent.start, zone)
	const appliedStart = withTimeOfDay(targetStart, anchored.start)
	const durationMs = elapsedDiff(anchored.end, anchored.start, 'millisecond')
	const appliedEnd = add(appliedStart, durationMs, 'millisecond')
	return {
		...replaceSeriesBase(updatedEvents, seriesUid, updatedBaseEvent),
		appliedUpdates: {
			start: toOffsetIso(appliedStart),
			end: toOffsetIso(appliedEnd),
		},
	}
}

const scopedUpdateHandlers: Record<
	UpdateRecurringEventProps['scope'],
	(context: ScopedUpdateContext) => PluginMutationResult
> = {
	this: updateThisScope,
	following: updateFollowingScope,
	all: updateAllScope,
}

export const updateRecurringEvent = ({
	targetEvent,
	updates,
	currentEvents,
	scope,
	timezone,
}: UpdateRecurringEventProps): PluginMutationResult => {
	const updatedEvents = [...currentEvents]
	const baseEventIndex = findBaseEventIndex(updatedEvents, targetEvent)
	const baseEvent = updatedEvents[baseEventIndex]
	if (!baseEvent) {
		throw new Error('Base recurring event not found')
	}

	const handler = scopedUpdateHandlers[scope]
	if (!handler) {
		throw new Error(
			`Invalid scope: ${scope}. Must be 'this', 'following', or 'all'`
		)
	}

	const zone = baseEvent.timezone ?? resolveZone(timezone)
	return handler({
		targetEvent,
		updates,
		updatedEvents,
		baseEventIndex,
		baseEvent,
		zone,
	})
}
