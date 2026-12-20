import {
	createPluginRuntime,
	createTranslator,
	getResourceEvents,
	type MountedCalendarSnapshot,
	overlapsRange,
	parseDate,
	pickControllerActions,
	type PluginSlotName,
	type PublicDateInput,
	toOffsetIso,
} from '@/'
import { type ReactNode } from 'react'
import type {
	CalendarContextSource,
	IlamyCalendarApi,
	IlamyCalendarProps,
} from './react.types'

const EMPTY_PLUGIN_SLOTS: ReactNode[] = []

const renderPluginSlotElements = (
	props: Partial<IlamyCalendarProps>,
	slotName: PluginSlotName,
	context: unknown
): ReactNode[] => {
	const slotComponent = (
		props.slots as Record<string, ((ctx: unknown) => ReactNode) | undefined>
	)?.[slotName]
	if (!slotComponent) return EMPTY_PLUGIN_SLOTS
	const rendered = slotComponent(context)
	return Array.isArray(rendered) ? rendered : [rendered]
}

const readSnapshot = (
	source: CalendarContextSource
): MountedCalendarSnapshot => {
	const snap = source.getMounted()?.getSnapshot()
	if (snap) return snap
	const state = source.controller.getState()
	return {
		isEventFormOpen: false,
		selectedEvent: null,
		selectedDate: null,
		rawEvents: state.events,
		visibleEvents: state.events,
		timeFormat: '12-hour',
	}
}

export const buildIlamyCalendarApi = (
	source: CalendarContextSource
): IlamyCalendarApi => {
	const { controller, getMounted, getOptions } = source
	const actions = pickControllerActions(controller)

	const getPluginRuntime = () => createPluginRuntime(getOptions().plugins)

	return {
		get currentDate() {
			return controller.getState().currentDate
		},
		get currentRange() {
			return controller.getState().visibleRange
		},
		get view() {
			return controller.getState().view
		},
		get events() {
			return [...readSnapshot(source).visibleEvents]
		},
		get rawEvents() {
			return [...readSnapshot(source).rawEvents]
		},
		refetchEvents: () => getMounted()?.refetchEvents(),
		scrollToTime: (time) => getMounted()?.scrollToTime(time),
		refetchResources: () => getMounted()?.refetchResources(),
		get isEventFormOpen() {
			return readSnapshot(source).isEventFormOpen
		},
		get selectedEvent() {
			return readSnapshot(source).selectedEvent
		},
		get selectedDate() {
			return readSnapshot(source).selectedDate
		},
		get firstDayOfWeek() {
			return controller.getState().firstDayOfWeek
		},
		get resources() {
			return controller.getState().resources
		},
		get hasResourceAxis() {
			return (
				controller.getState().resources.length > 0 ||
				typeof getOptions().resources === 'function'
			)
		},
		get orientation() {
			return getOptions().orientation ?? 'horizontal'
		},
		setCurrentDate: actions.setCurrentDate,
		selectDate: actions.selectDate,
		setView: actions.setView,
		nextPeriod: () => actions.nextPeriod(),
		prevPeriod: () => actions.prevPeriod(),
		today: () => actions.today(),
		addEvent: (evt) => {
			const mounted = getMounted()
			if (mounted) {
				mounted.addEvent(evt)
				return
			}
			controller.addEvent(evt)
		},
		updateEvent: (eventId, updates) => {
			const mounted = getMounted()
			if (mounted) {
				mounted.updateEvent(eventId, updates)
				return
			}
			controller.updateEvent(eventId, updates)
		},
		deleteEvent: (eventId) => {
			const mounted = getMounted()
			if (mounted) {
				mounted.deleteEvent(eventId)
				return
			}
			controller.deleteEvent(eventId)
		},
		openEventForm: (input) => getMounted()?.openEventForm(input),
		closeEventForm: () => getMounted()?.closeEventForm(),
		onEventClick: (event) => {
			const opts = getOptions()
			if (opts.disableEventClick) return
			if (opts.onEventClick) {
				opts.onEventClick(event)
				return
			}
			getMounted()?.openEventForm(event)
		},
		getEventsForResource: (resourceId) =>
			getResourceEvents([...readSnapshot(source).visibleEvents], resourceId),
		get businessHours() {
			return getOptions().businessHours
		},
		get disableNonBusinessHours() {
			return getOptions().disableNonBusinessHours
		},
		get t() {
			return createTranslator(getOptions().translations)
		},
		get timeFormat() {
			return getOptions().timeFormat ?? '12-hour'
		},
		get timezone() {
			return controller.getState().timezone
		},
		get currentLocale() {
			return controller.getState().locale
		},
		getEventsForDateRange: (start: PublicDateInput, end: PublicDateInput) => {
			const state = controller.getState()
			const rs = parseDate(start, state.timezone)
			const re = parseDate(end, state.timezone)
			if (!(rs && re)) return []
			const rawEvents = [...readSnapshot(source).rawEvents]
			const expanded = getPluginRuntime().transformEvents(rawEvents, {
				start: toOffsetIso(rs),
				end: toOffsetIso(re),
				timezone: state.timezone,
			})
			return expanded.filter((evt) => {
				const es = parseDate(evt.start, state.timezone)
				const ee = parseDate(evt.end, state.timezone)
				return Boolean(
					es && ee && overlapsRange({ start: es, end: ee }, rs, re)
				)
			})
		},
		applyScopedEdit: (event, updates, scope) => {
			getMounted()?.applyScopedEdit(event, updates, scope)
		},
		applyScopedDelete: (event, scope) => {
			getMounted()?.applyScopedDelete(event, scope)
		},
		getEventManager: (event) => {
			const mounted = getMounted()
			if (mounted) return mounted.getEventManager(event)
			return getPluginRuntime().getEventManager(event)
		},
		renderSlot: (slotName, context) =>
			renderPluginSlotElements(getOptions(), slotName, context),
		collect: (point, context) => {
			const mounted = getMounted()
			if (mounted) return mounted.collectPlugin(point, context)
			return getPluginRuntime().collect(point, context)
		},
		getViews: () => [
			{ name: 'day', label: 'day', supportsResources: true },
			{ name: 'week', label: 'week', supportsResources: true },
			{ name: 'month', label: 'month', supportsResources: true },
			...getPluginRuntime().getViews(),
		],
	}
}
