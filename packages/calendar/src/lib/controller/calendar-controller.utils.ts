import type {
	CalendarEvent,
	CalendarEventInput,
	CalendarView,
	DateRange,
	HeadlessCalendarActions,
	HeadlessCalendarController,
	HeadlessCalendarOptions,
	NavigationStep,
	PluginViewRangeSpec,
} from '@/types/calendar.types'
import {
	getVisibleDateRange,
	skipHiddenDays,
	toHiddenDaysSet,
} from '@/utils/date-grid.utils'
import { normalizeEvents } from '@/utils/normalize-event.utils'
import { now, parseDate, toOffsetIso } from '@/utils/temporal/temporal.utils'

export const pickControllerActions = (
	controller: HeadlessCalendarController
): HeadlessCalendarActions => ({
	setCurrentDate: controller.setCurrentDate,
	selectDate: controller.selectDate,
	setView: controller.setView,
	nextPeriod: controller.nextPeriod,
	prevPeriod: controller.prevPeriod,
	today: controller.today,
	setEvents: controller.setEvents,
	addEvent: controller.addEvent,
	updateEvent: controller.updateEvent,
	deleteEvent: controller.deleteEvent,
	setResources: controller.setResources,
	updateConfig: controller.updateConfig,
	getEventsInRange: controller.getEventsInRange,
})

export const mergeHiddenDays = (
	config: Partial<HeadlessCalendarOptions>,
	prev: Set<number> | undefined
): Set<number> | undefined => {
	const hasChange =
		config.hiddenDays !== undefined || config.weekends !== undefined
	return hasChange ? toHiddenDaysSet(config.hiddenDays, config.weekends) : prev
}

export const resolveAnchoredDate = (
	dateIso: string,
	view: CalendarView,
	timezone: string,
	hiddenDays: Set<number> | undefined
): string => {
	const parsed = parseDate(dateIso, timezone) ?? now(timezone)
	const adjusted =
		view === 'day' ? skipHiddenDays(parsed, hiddenDays, 1) : parsed
	return toOffsetIso(adjusted)
}

export const resolveUpdatedEvents = (
	configEvents: CalendarEventInput[] | undefined,
	currentEvents: CalendarEvent[],
	nextZone: string,
	prevZone: string
): CalendarEvent[] => {
	if (configEvents !== undefined) {
		return normalizeEvents(configEvents, nextZone)
	}
	if (nextZone !== prevZone) {
		return normalizeEvents(currentEvents, nextZone)
	}
	return currentEvents
}

const DEFAULT_VIEW_STEP: Record<string, NavigationStep> = {
	day: { amount: 1, unit: 'day' },
	week: { amount: 1, unit: 'week' },
	month: { amount: 1, unit: 'month' },
	year: { amount: 1, unit: 'year' },
}

const VALID_STEP_UNITS = new Set<string>(['day', 'week', 'month', 'year'])

export const isNavigationStep = (value: unknown): value is NavigationStep => {
	if (typeof value !== 'object' || value === null) return false
	const candidate = value as Partial<NavigationStep>
	return (
		typeof candidate.amount === 'number' &&
		Number.isFinite(candidate.amount) &&
		typeof candidate.unit === 'string' &&
		VALID_STEP_UNITS.has(candidate.unit)
	)
}

export const getDefaultStepForView = (
	view: CalendarView,
	pluginViews: readonly PluginViewRangeSpec[]
): NavigationStep => {
	const pluginView = pluginViews.find((item) => item.name === view)
	if (pluginView?.navigationStep) {
		return pluginView.navigationStep
	}
	if (pluginView?.navigationUnit) {
		return { amount: 1, unit: pluginView.navigationUnit }
	}
	return DEFAULT_VIEW_STEP[view] ?? { amount: 1, unit: 'month' }
}

export const computeVisibleRange = (
	dateIso: string,
	view: CalendarView,
	firstDayOfWeek: number,
	timezone: string,
	hiddenDays: Set<number> | undefined,
	pluginViews: readonly PluginViewRangeSpec[]
): DateRange => {
	const pluginView = pluginViews.find((item) => item.name === view)
	if (pluginView?.range) {
		return pluginView.range(dateIso, { firstDayOfWeek, timezone, hiddenDays })
	}
	const zoned = parseDate(dateIso, timezone) ?? now(timezone)
	const { start, end } = getVisibleDateRange(
		zoned,
		view,
		firstDayOfWeek,
		hiddenDays
	)
	return { start: toOffsetIso(start), end: toOffsetIso(end) }
}
