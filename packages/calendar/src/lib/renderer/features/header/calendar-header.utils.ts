import {
	add,
	type CalendarView,
	type HeadlessCalendarController,
	now,
	type PluginRuntime,
	parseDate,
	startOf,
	toOffsetIso,
} from '@/'
import type { DomCalendarOptions } from '@/lib/renderer/types/renderer.types'

export const resolveAvailableViews = (
	options: DomCalendarOptions,
	pluginRuntime: PluginRuntime,
	hasResourceAxis: boolean
): CalendarView[] => {
	if (options.views && options.views.length > 0) {
		return options.views
	}
	const views: CalendarView[] = ['day', 'week', 'month']
	for (const pluginView of pluginRuntime.getViews()) {
		if (hasResourceAxis && !pluginView.supportsResources) {
			continue
		}
		if (!views.includes(pluginView.name)) {
			views.push(pluginView.name)
		}
	}
	return views
}

const resolveSeedDateIso = (
	value: unknown,
	fallback: string,
	timezone: string
): string => {
	if (!value) return fallback
	if (typeof value === 'string') return value
	const parsed = parseDate(value as Parameters<typeof parseDate>[0], timezone)
	return parsed ? toOffsetIso(parsed) : fallback
}

export const resolveOpenEventSeed = (
	state: ReturnType<HeadlessCalendarController['getState']>,
	seed?: {
		start?: unknown
		end?: unknown
		allDay?: boolean
		resourceId?: string | number
	}
) => {
	const current =
		parseDate(state.currentDate, state.timezone) ?? now(state.timezone)
	const defaultStart = toOffsetIso(add(startOf(current, 'day'), 9, 'hour'))
	const start = resolveSeedDateIso(seed?.start, defaultStart, state.timezone)
	const startZoned = parseDate(start, state.timezone) ?? current
	const end = resolveSeedDateIso(
		seed?.end,
		toOffsetIso(add(startZoned, 1, 'hour')),
		state.timezone
	)
	return {
		start,
		end,
		allDay: Boolean(seed?.allDay),
		resource: state.resources.find(
			(resource) => resource.id === seed?.resourceId
		),
	}
}
