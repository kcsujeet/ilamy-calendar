import {
	type CalendarEvent,
	type EventDelta,
	type EventsChange,
	normalizeEvent,
	type PluginMutationResult,
	type PluginRuntime,
} from '@/'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	DomMutationScope,
} from '@/lib/renderer/types/renderer.types'
import {
	applyDirectEventUpdate,
	applySelectiveRevert,
	normalizeMutationOutput,
	resolveCommittedDeltas,
	resolvePrimaryUpdatedEvent,
} from './mount-calendar-delta.utils'

interface MutationDeps {
	getOptions: () => DomCalendarOptions
	getRuntime: () => PluginRuntime
	getTimezone: () => string
	getStoredEvents: () => DomCalendarEvent[]
	setStoredEvents: (next: DomCalendarEvent[]) => void
}

const dispatchRowCallbacks = (
	options: DomCalendarOptions,
	mutationResult: PluginMutationResult
) => {
	for (const row of mutationResult.updated) options.onEventUpdate?.(row)
	for (const row of mutationResult.added) options.onEventAdd?.(row)
	for (const row of mutationResult.deleted) options.onEventDelete?.(row)
}

const createRevert = (
	deps: MutationDeps,
	prevEvents: DomCalendarEvent[],
	touched: {
		added: readonly CalendarEvent[]
		updated: readonly CalendarEvent[]
		deleted: readonly CalendarEvent[]
	}
): (() => void) => {
	let reverted = false
	return () => {
		if (reverted) return
		reverted = true
		deps.setStoredEvents(
			applySelectiveRevert(deps.getStoredEvents(), prevEvents, touched)
		)
	}
}

export const commitEventAdd = (
	deps: MutationDeps,
	input: DomCalendarEventInput
): DomCalendarEvent => {
	const timezone = deps.getTimezone()
	const storedEvents = deps.getStoredEvents()
	const prevEvents = [...storedEvents]
	const created = normalizeEvent(
		deps.getRuntime().normalizeEvent(input, timezone),
		timezone
	)
	deps.setStoredEvents([...storedEvents, created])
	const options = deps.getOptions()
	options.onEventAdd?.(created)
	const touched = { added: [created], updated: [], deleted: [] }
	const change: EventsChange = {
		action: 'add',
		event: created,
		...touched,
		revert: createRevert(deps, prevEvents, touched),
	}
	options.onEventsChange?.(change)
	return created
}

export const runEventUpdate = (
	deps: MutationDeps,
	event: DomCalendarEvent,
	updates: Partial<DomCalendarEventInput>,
	scope: DomMutationScope = 'this',
	deltas?: { delta?: EventDelta; endDelta?: EventDelta },
	useManager = true
): DomCalendarEvent | undefined => {
	const timezone = deps.getTimezone()
	const storedEvents = deps.getStoredEvents()
	const prevEvents = [...storedEvents]
	const pluginRuntime = deps.getRuntime()
	const manager = useManager ? pluginRuntime.getEventManager(event) : undefined
	const applyEdit = manager?.applyEdit

	let mutationResult: PluginMutationResult
	if (applyEdit) {
		const rawOutput = applyEdit({
			event,
			updates: updates as Partial<CalendarEvent>,
			currentEvents: storedEvents,
			scope,
			timezone,
		})
		mutationResult = normalizeMutationOutput(rawOutput)
	} else {
		mutationResult = applyDirectEventUpdate(
			storedEvents,
			event,
			updates,
			pluginRuntime,
			timezone
		)
	}

	const primary = resolvePrimaryUpdatedEvent(
		mutationResult,
		event,
		updates,
		timezone
	)
	const resolvedDeltas = resolveCommittedDeltas({
		event,
		primary,
		appliedUpdates: mutationResult.appliedUpdates,
		deltas,
		timezone,
	})

	const options = deps.getOptions()
	dispatchRowCallbacks(options, mutationResult)
	deps.setStoredEvents(mutationResult.events)
	const touched = {
		added: mutationResult.added,
		updated: mutationResult.updated,
		deleted: mutationResult.deleted,
	}
	const change: EventsChange = {
		action: 'update',
		event,
		scope: applyEdit ? scope : undefined,
		...touched,
		delta: resolvedDeltas.delta,
		endDelta: resolvedDeltas.endDelta,
		revert: createRevert(deps, prevEvents, touched),
	}
	options.onEventsChange?.(change)
	return primary
}

export const runEventDelete = (
	deps: MutationDeps,
	event: DomCalendarEvent,
	scope: DomMutationScope = 'this',
	useManager = true
): DomCalendarEvent | undefined => {
	const timezone = deps.getTimezone()
	const storedEvents = deps.getStoredEvents()
	const prevEvents = [...storedEvents]
	let manager: ReturnType<
		ReturnType<MutationDeps['getRuntime']>['getEventManager']
	>
	if (useManager) manager = deps.getRuntime().getEventManager(event)
	const applyDelete = manager?.applyDelete

	let mutationResult: PluginMutationResult
	if (applyDelete) {
		const rawOutput = applyDelete({
			event,
			currentEvents: storedEvents,
			scope,
			timezone,
		})
		mutationResult = normalizeMutationOutput(rawOutput)
	} else {
		const removed = storedEvents.find((row) => row.id === event.id)
		mutationResult = {
			events: storedEvents.filter((row) => row.id !== event.id),
			updated: [],
			added: [],
			deleted: removed ? [removed] : [],
		}
	}

	const options = deps.getOptions()
	dispatchRowCallbacks(options, mutationResult)
	deps.setStoredEvents(mutationResult.events)
	const touched = {
		added: mutationResult.added,
		updated: mutationResult.updated,
		deleted: mutationResult.deleted,
	}
	const change: EventsChange = {
		action: 'delete',
		event,
		scope: applyDelete ? scope : undefined,
		...touched,
		revert: createRevert(deps, prevEvents, touched),
	}
	options.onEventsChange?.(change)
	return event
}
