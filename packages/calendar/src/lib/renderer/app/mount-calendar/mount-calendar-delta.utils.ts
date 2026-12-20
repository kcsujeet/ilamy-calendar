import {
	type CalendarEvent,
	diffDayAndTime,
	type EventDelta,
	normalizeEvent,
	parseDate,
	type PluginMutationResult,
	type PluginRuntime,
} from '@/'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
} from '@/lib/renderer/types/renderer.types'

export const normalizeMutationOutput = (
	raw: CalendarEvent[] | PluginMutationResult
): PluginMutationResult => {
	if (Array.isArray(raw)) {
		return { events: raw, updated: raw, added: [], deleted: [] }
	}
	return raw
}

export const applyDirectEventUpdate = (
	storedEvents: DomCalendarEvent[],
	event: DomCalendarEvent,
	updates: Partial<DomCalendarEventInput>,
	runtime: PluginRuntime,
	timezone: string
): PluginMutationResult => {
	let singleUpdated: DomCalendarEvent | undefined
	const nextEvents = storedEvents.map((existing) => {
		if (existing.id !== event.id) return existing
		singleUpdated = normalizeEvent(
			runtime.normalizeEvent(
				{
					...existing,
					...updates,
					start: updates.start ?? existing.start,
					end: updates.end ?? existing.end,
				},
				timezone
			),
			timezone
		)
		return singleUpdated
	})
	return {
		events: nextEvents,
		updated: singleUpdated ? [singleUpdated] : [],
		added: [],
		deleted: [],
	}
}

export const resolvePrimaryUpdatedEvent = (
	mutationResult: PluginMutationResult,
	event: DomCalendarEvent,
	updates: Partial<DomCalendarEventInput>,
	timezone: string
): DomCalendarEvent => {
	const fromUpdated = mutationResult.updated.at(0)
	if (fromUpdated) return fromUpdated
	const fromEvents = mutationResult.events.find(
		(candidate) => candidate.id === event.id
	)
	if (fromEvents) return fromEvents
	const merged = mutationResult.appliedUpdates ?? updates
	return normalizeEvent(
		{
			...event,
			...merged,
			start: merged.start ?? event.start,
			end: merged.end ?? event.end,
		},
		timezone
	)
}

const computeFallbackDelta = (
	beforeIso: string,
	afterIso: string,
	timezone: string
): EventDelta => {
	const prev = parseDate(beforeIso, timezone)
	const next = parseDate(afterIso, timezone)
	if (!(prev && next)) return { days: 0, milliseconds: 0 }
	return diffDayAndTime(prev, next)
}

export const resolveDeltaPair = (
	beforeIso: string,
	afterIso: string | undefined,
	fallback: EventDelta | undefined,
	timezone: string
): EventDelta | undefined => {
	if (!afterIso) return fallback
	const before = parseDate(beforeIso, timezone)
	const after = parseDate(afterIso, timezone)
	if (!(before && after)) return fallback
	return diffDayAndTime(before, after)
}

export const resolveCommittedDeltas = ({
	event,
	primary,
	appliedUpdates,
	deltas,
	timezone,
}: {
	event: DomCalendarEvent
	primary: DomCalendarEvent
	appliedUpdates: PluginMutationResult['appliedUpdates']
	deltas: { delta?: EventDelta; endDelta?: EventDelta } | undefined
	timezone: string
}) => {
	if (appliedUpdates) {
		const startFallback =
			deltas?.delta ??
			computeFallbackDelta(event.start, primary.start, timezone)
		const endFallback =
			deltas?.endDelta ?? computeFallbackDelta(event.end, primary.end, timezone)
		return {
			delta: resolveDeltaPair(
				event.start,
				appliedUpdates.start,
				startFallback,
				timezone
			),
			endDelta: resolveDeltaPair(
				event.end,
				appliedUpdates.end,
				endFallback,
				timezone
			),
		}
	}
	if (deltas !== undefined) {
		return { delta: deltas.delta, endDelta: deltas.endDelta }
	}
	return {
		delta: computeFallbackDelta(event.start, primary.start, timezone),
		endDelta: computeFallbackDelta(event.end, primary.end, timezone),
	}
}

export const applySelectiveRevert = (
	current: DomCalendarEvent[],
	prev: DomCalendarEvent[],
	touched: {
		added: readonly CalendarEvent[]
		updated: readonly CalendarEvent[]
		deleted: readonly CalendarEvent[]
	}
): DomCalendarEvent[] => {
	const addedIds = new Set(touched.added.map((event) => event.id))
	const updatedIds = new Set(touched.updated.map((event) => event.id))
	const prevById = new Map(prev.map((event) => [event.id, event]))
	const prevIndexById = new Map(prev.map((event, idx) => [event.id, idx]))

	const next: DomCalendarEvent[] = []
	for (const row of current) {
		if (addedIds.has(row.id)) continue
		if (updatedIds.has(row.id)) {
			const original = prevById.get(row.id)
			if (original) next.push(original)
			continue
		}
		next.push(row)
	}

	const presentIds = new Set(next.map((event) => event.id))
	const deletedEntries = touched.deleted
		.map((deletedRow) => ({
			event: prevById.get(deletedRow.id) ?? (deletedRow as DomCalendarEvent),
			index: prevIndexById.get(deletedRow.id) ?? next.length,
		}))
		.sort((a, b) => a.index - b.index)

	for (const { event, index } of deletedEntries) {
		if (presentIds.has(event.id)) continue
		const insertIndex = Math.min(Math.max(0, index), next.length)
		next.splice(insertIndex, 0, event)
		presentIds.add(event.id)
	}
	return next
}
