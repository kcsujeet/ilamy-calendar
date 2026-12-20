import {
	type CalendarEventInput,
	createCalendarController,
	createPluginRuntime,
	type EventDelta,
	isSameResourceList,
	type MountedCalendarSnapshot,
	type Resource,
	resolveZone,
} from '@/'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	DomMutationScope,
	MountedCalendar,
} from '@/lib/renderer/types/renderer.types'
import type { ScrollRequest } from '@/utils/calendar-utils.types'
import { createDialogStateManager } from './mount-calendar-dialogs'
import {
	buildControllerPatch,
	syncViewAndDateOnUpdate,
} from '@/lib/renderer/app/mount-calendar/mount-calendar-helpers.utils'
import type { MountedRenderState } from '@/lib/renderer/types/renderer-ui.types'
import {
	commitEventAdd,
	runEventDelete,
	runEventUpdate,
} from '@/lib/renderer/app/mount-calendar/mount-calendar-mutations.utils'
import { renderCalendarApp, unmountCalendarApp } from './mount-calendar-render'

const mountCalendarRuntime = (
	initialOptions: DomCalendarOptions = {},
	hooks: {
		onRender?: (viewState: MountedRenderState) => void
		onDestroy?: () => void
	} = {}
): MountedCalendar => {
	let options: DomCalendarOptions = { ...initialOptions }
	let pluginRuntime = createPluginRuntime(options.plugins)
	let scrollRequest: ScrollRequest | undefined
	let refetchEventsFn: () => void = () => undefined
	let refetchResourcesFn: () => void = () => undefined
	let isUpdating = false
	let destroyed = false
	let lastReportedResources: Resource[] | undefined
	const snapshotListeners = new Set<() => void>()

	const reportResourcesIfChanged = (rows: Resource[] | undefined) => {
		if (!rows) return
		if (
			lastReportedResources &&
			isSameResourceList(lastReportedResources, rows)
		) {
			return
		}
		lastReportedResources = rows
		options.resourcesSet?.(rows)
	}

	let initialEvents: DomCalendarEventInput[] | undefined
	if (Array.isArray(options.events)) {
		initialEvents = options.events.map((event) =>
			pluginRuntime.normalizeEvent(event, resolveZone(options.timezone))
		)
	}
	let initialResources: Resource[] | undefined
	if (Array.isArray(options.resources)) initialResources = options.resources

	const controller =
		options.controller ??
		createCalendarController({
			initialDate: options.initialDate,
			initialView: options.initialView ?? 'month',
			events: initialEvents,
			resources: initialResources,
			timezone: options.timezone,
			locale: options.locale,
			firstDayOfWeek: options.firstDayOfWeek,
			hiddenDays: options.hiddenDays,
			weekends: options.weekends,
			pluginViews: pluginRuntime.getViews(),
			onDateChange: (date, range) => options.onDateChange?.(date, range),
			onViewChange: (view) => options.onViewChange?.(view),
		})

	let storedEvents: DomCalendarEvent[] = [...controller.getState().events]

	const computeVisibleEvents = () => {
		const state = controller.getState()
		return pluginRuntime.transformEvents(storedEvents, {
			start: state.visibleRange.start,
			end: state.visibleRange.end,
			timezone: state.timezone,
		})
	}

	const notifySnapshot = () => {
		snapshot = buildSnapshot()
		for (const listener of snapshotListeners) listener()
	}

	const renderTree = () => {
		if (destroyed || isUpdating) return
		snapshot = buildSnapshot()
		const { eventDialog, moreDialog, scopeDialog } = dialogs.getState()
		hooks.onRender?.({
			controller,
			eventDialog,
			moreDialog,
			scopeDialog,
			options,
			pluginRuntime,
			scrollRequest,
			storedEvents,
			closeEventDialog: dialogs.closeEventDialog,
			closeMoreDialog: dialogs.closeMoreDialog,
			closeScopeDialog: dialogs.closeScopeDialog,
			commitAdd,
			commitDelete,
			commitUpdate,
			handleFetchedEvents,
			handleFetchedResources,
			openCreateDialog: dialogs.openCreateDialog,
			openEditDialog: dialogs.openEditDialog,
			openEventForm: dialogs.openEventForm,
			openOverflowDialog: dialogs.openOverflowDialog,
			requestScope: dialogs.requestScope,
			registerRefetchEvents: (fn) => {
				refetchEventsFn = fn
			},
			registerRefetchResources: (fn) => {
				refetchResourcesFn = fn
			},
		})
	}

	const dialogs = createDialogStateManager({
		getStoredEvents: () => storedEvents,
		computeVisibleEvents,
		onChange: () => {
			renderTree()
			notifySnapshot()
		},
		onRenderOnly: renderTree,
	})

	const buildSnapshot = (): MountedCalendarSnapshot => {
		const { eventDialog } = dialogs.getState()
		return {
			isEventFormOpen: eventDialog.open,
			selectedEvent: eventDialog.event,
			selectedDate: dialogs.getSelectedDate(),
			rawEvents: storedEvents,
			visibleEvents: computeVisibleEvents(),
			timeFormat: options.timeFormat ?? '12-hour',
		}
	}

	let snapshot: MountedCalendarSnapshot = buildSnapshot()

	const setStoredEvents = (next: DomCalendarEvent[]) => {
		storedEvents = next
		controller.setEvents(next)
		notifySnapshot()
	}

	const mutationDeps = {
		getOptions: () => options,
		getRuntime: () => pluginRuntime,
		getTimezone: () => controller.getState().timezone,
		getStoredEvents: () => storedEvents,
		setStoredEvents,
	}

	const commitAdd = (input: DomCalendarEventInput) =>
		commitEventAdd(mutationDeps, input)

	const runUpdate = (
		event: DomCalendarEvent,
		updates: Partial<DomCalendarEventInput>,
		scope: DomMutationScope = 'this',
		deltas?: { delta?: EventDelta; endDelta?: EventDelta },
		useManager = true
	) => runEventUpdate(mutationDeps, event, updates, scope, deltas, useManager)

	const runDelete = (
		event: DomCalendarEvent,
		scope: DomMutationScope = 'this',
		useManager = true
	) => runEventDelete(mutationDeps, event, scope, useManager)

	const commitUpdate = (
		event: DomCalendarEvent,
		updates: Partial<DomCalendarEventInput>,
		scope: DomMutationScope = 'this',
		deltas?: { delta?: EventDelta; endDelta?: EventDelta }
	) => runUpdate(event, updates, scope, deltas, true)

	const commitDelete = (
		event: DomCalendarEvent,
		scope: DomMutationScope = 'this'
	) => runDelete(event, scope, true)

	const handleFetchedEvents = (rows: CalendarEventInput[]) => {
		const zone = controller.getState().timezone
		const normalized = rows.map((row) =>
			pluginRuntime.normalizeEvent(row, zone)
		)
		controller.setEvents(normalized)
		storedEvents = [...controller.getState().events]
		renderTree()
		notifySnapshot()
	}

	const handleFetchedResources = (rows: Resource[]) => {
		controller.setResources(rows)
		reportResourcesIfChanged(rows)
	}

	const unsubscribe = controller.subscribe(() => {
		renderTree()
		notifySnapshot()
	})
	renderTree()
	if (Array.isArray(options.resources)) {
		reportResourcesIfChanged(options.resources)
	}

	return {
		controller,
		scrollToTime: (time: string) => {
			scrollRequest = { time }
			renderTree()
		},
		refetchEvents: () => refetchEventsFn(),
		refetchResources: () => refetchResourcesFn(),
		openEventForm: dialogs.openEventForm,
		closeEventForm: dialogs.closeEventDialog,
		addEvent: commitAdd,
		updateEvent: (eventId, updates) => {
			const target = storedEvents.find((entry) => entry.id === eventId)
			if (!target) return undefined
			return runUpdate(target, updates, undefined, undefined, false)
		},
		deleteEvent: (eventId) => {
			const target = storedEvents.find((entry) => entry.id === eventId)
			return target ? runDelete(target, undefined, false) : undefined
		},
		applyScopedEdit: (event, updates, scope) =>
			commitUpdate(event, updates, scope),
		applyScopedDelete: (event, scope) => commitDelete(event, scope),
		getEventManager: (event) => pluginRuntime.getEventManager(event),
		collectPlugin: (point, context) => pluginRuntime.collect(point, context),
		getSnapshot: () => snapshot,
		subscribeSnapshot: (listener) => {
			snapshotListeners.add(listener)
			return () => {
				snapshotListeners.delete(listener)
			}
		},
		update: (nextOptions) => {
			const prevView = options.initialView
			const prevDate = options.initialDate
			options = { ...options, ...nextOptions }
			if ('plugins' in nextOptions) {
				pluginRuntime = createPluginRuntime(nextOptions.plugins)
			}
			isUpdating = true
			try {
				controller.updateConfig(
					buildControllerPatch(
						nextOptions,
						pluginRuntime,
						controller.getState().timezone
					)
				)
				if (Array.isArray(nextOptions.events)) {
					storedEvents = [...controller.getState().events]
				}
				syncViewAndDateOnUpdate(controller, nextOptions, prevView, prevDate)
			} finally {
				isUpdating = false
			}
			renderTree()
			notifySnapshot()
			if ('resources' in nextOptions && Array.isArray(nextOptions.resources)) {
				reportResourcesIfChanged(nextOptions.resources)
			}
		},
		destroy: () => {
			if (destroyed) return
			destroyed = true
			unsubscribe()
			snapshotListeners.clear()
			hooks.onDestroy?.()
		},
	}
}

export const createHeadlessMountedCalendar = (
	initialOptions: DomCalendarOptions = {}
): MountedCalendar => mountCalendarRuntime(initialOptions)

export const mountCalendar = (
	container: HTMLElement,
	initialOptions: DomCalendarOptions = {}
): MountedCalendar => {
	const mountHost = document.createElement('div')
	mountHost.style.display = 'contents'
	container.appendChild(mountHost)

	return mountCalendarRuntime(initialOptions, {
		onRender: (viewState) => renderCalendarApp(mountHost, viewState),
		onDestroy: () => unmountCalendarApp(mountHost),
	})
}
