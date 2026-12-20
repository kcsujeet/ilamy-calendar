import {
	type createCalendarController,
	normalizeEvent,
	type PluginRuntime,
	resolveZone,
} from '@/'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
} from '@/lib/renderer/types/renderer.types'

const normalizeEventsWithPlugins = (
	events: DomCalendarOptions['events'],
	runtime: PluginRuntime,
	timezone: string
): DomCalendarEvent[] | undefined => {
	if (!Array.isArray(events)) return undefined
	return events.map((event) =>
		normalizeEvent(runtime.normalizeEvent(event, timezone), timezone)
	)
}

const CONTROLLER_SCALAR_KEYS = [
	'timezone',
	'locale',
	'firstDayOfWeek',
	'hiddenDays',
	'weekends',
] as const

type ControllerUpdatePatch = Parameters<
	ReturnType<typeof createCalendarController>['updateConfig']
>[0]

const assignControllerScalarConfig = (
	patch: ControllerUpdatePatch,
	nextOptions: Partial<DomCalendarOptions>
) => {
	for (const key of CONTROLLER_SCALAR_KEYS) {
		if (key in nextOptions) {
			;(patch as Record<string, unknown>)[key] = nextOptions[key]
		}
	}
}

export const buildControllerPatch = (
	nextOptions: Partial<DomCalendarOptions>,
	runtime: PluginRuntime,
	timezone: string
): ControllerUpdatePatch => {
	const patch: ControllerUpdatePatch = {}
	assignControllerScalarConfig(patch, nextOptions)
	if ('plugins' in nextOptions) {
		patch.pluginViews = runtime.getViews()
	}
	if (
		'resources' in nextOptions &&
		typeof nextOptions.resources !== 'function'
	) {
		patch.resources = []
		if (Array.isArray(nextOptions.resources)) {
			patch.resources = nextOptions.resources
		}
	}
	if (Array.isArray(nextOptions.events)) {
		patch.events = normalizeEventsWithPlugins(
			nextOptions.events,
			runtime,
			resolveZone(nextOptions.timezone ?? timezone)
		)
	}
	return patch
}

export const syncViewAndDateOnUpdate = (
	controller: ReturnType<typeof createCalendarController>,
	nextOptions: Partial<DomCalendarOptions>,
	prevView: DomCalendarOptions['initialView'],
	prevDate: DomCalendarOptions['initialDate']
) => {
	const nextView = nextOptions.initialView
	const nextDate = nextOptions.initialDate
	const viewChanged = nextView !== undefined && nextView !== prevView
	const dateChanged = nextDate !== undefined && nextDate !== prevDate
	if (viewChanged && dateChanged) {
		controller.setView(nextView, nextDate)
	} else if (viewChanged) {
		controller.setView(nextView)
	} else if (dateChanged) {
		controller.setCurrentDate(nextDate)
	}
}
