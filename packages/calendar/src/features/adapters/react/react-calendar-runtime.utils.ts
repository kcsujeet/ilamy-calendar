import {
	createCalendarController,
	createPluginRuntime,
	type DomCalendarOptions,
	isSameResourceList,
	type MountedCalendar,
	normalizeEvent,
	type Resource,
	resolveZone,
} from '@/'
import type { SlotMountCache } from '@/features/adapters/react/react.types'
import { createPortalRegistry } from './portal-registry'
import type { IlamyCalendarProps } from './react.types'

const buildMountKeyPart = (
	snap: ReturnType<MountedCalendar['getSnapshot']> | undefined
): string => {
	if (!snap) return 'false:0:0::'
	return `${snap.isEventFormOpen}:${snap.rawEvents.length}:${snap.visibleEvents.length}:${snap.selectedDate ?? ''}:${snap.selectedEvent?.id ?? ''}`
}

export const buildSnapshotVersionKey = (
	controller: ReturnType<typeof createCalendarController>,
	mounted: MountedCalendar | undefined,
	version: number
): string => {
	const state = controller.getState()
	const mountKey = buildMountKeyPart(mounted?.getSnapshot())
	return `${version}:${state.currentDate}:${state.view}:${state.timezone}:${state.locale}:${state.events.length}:${state.resources.length}:${mountKey}`
}

const createReactController = (
	domProps: Omit<IlamyCalendarProps, 'ref' | 'slots' | 'children'>,
	latestPropsRef: { current: IlamyCalendarProps }
) => {
	const runtime = createPluginRuntime(domProps.plugins)
	const timezone = resolveZone(domProps.timezone)
	let initialEvents: ReturnType<typeof normalizeEvent>[] | undefined
	if (Array.isArray(domProps.events)) {
		initialEvents = domProps.events.map((event) =>
			normalizeEvent(runtime.normalizeEvent(event, timezone), timezone)
		)
	}
	let resources: Resource[] | undefined
	if (Array.isArray(domProps.resources)) resources = domProps.resources
	return createCalendarController({
		initialDate: domProps.initialDate,
		initialView: domProps.initialView ?? 'month',
		events: initialEvents,
		resources,
		timezone: domProps.timezone,
		locale: domProps.locale,
		firstDayOfWeek: domProps.firstDayOfWeek,
		hiddenDays: domProps.hiddenDays,
		weekends: domProps.weekends,
		pluginViews: runtime.getViews(),
		onDateChange: (date, range) =>
			latestPropsRef.current.onDateChange?.(date, range),
		onViewChange: (view) => latestPropsRef.current.onViewChange?.(view),
	})
}

export const createReactCalendarRuntime = (
	domProps: DomCalendarOptions,
	latestPropsRef: { current: IlamyCalendarProps }
) => {
	const registry = createPortalRegistry()
	const slotCache: SlotMountCache = {}
	const portalCounter = { current: 0 }
	let lastReportedResources: Resource[] | undefined
	const reportResourcesSet = (rows: Resource[]) => {
		if (
			lastReportedResources &&
			isSameResourceList(lastReportedResources, rows)
		) {
			return
		}
		lastReportedResources = rows
		latestPropsRef.current.resourcesSet?.(rows)
	}
	return {
		controller:
			domProps.controller ?? createReactController(domProps, latestPropsRef),
		registry,
		slotCache,
		portalCounter,
		reportResourcesSet,
	}
}
