/** @jsxImportSource react */
import {
	type ReactNode,
	useCallback,
	useEffect,
	useImperativeHandle,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react'
import {
	createCalendarController,
	createPluginRuntime,
	type DomCalendarOptions,
	isSameResourceList,
	type MountedCalendar,
	normalizeEvent,
	type Resource,
	resolveZone,
} from '../../../index'
import {
	buildReplacedOptionsPatch,
	mountCalendar,
	shallowEqualOptions,
} from '../../../lib/renderer/index'
import {
	buildIlamyCalendarApi,
	CalendarContext,
	type CalendarContextSource,
} from './calendar-context'
import {
	createPortalRegistry,
	renderPortalEntry,
	resolveReactCalendarSlots,
	type SlotMountCache,
} from './portal-registry'
import type { IlamyCalendarProps } from './types'

const buildSnapshotVersionKey = (
	controller: ReturnType<typeof createCalendarController>,
	mounted: MountedCalendar | undefined,
	version: number
): string => {
	const st = controller.getState()
	const snap = mounted?.getSnapshot()
	return `${version}:${st.currentDate}:${st.view}:${st.timezone}:${st.locale}:${st.events.length}:${st.resources.length}:${snap?.isEventFormOpen ?? false}:${snap?.rawEvents.length ?? 0}:${snap?.visibleEvents.length ?? 0}:${snap?.selectedDate ?? ''}:${snap?.selectedEvent?.id ?? ''}`
}

/**
 * Thin React 19 calendar component wrapping the shared Preact DOM renderer,
 * forwarding all state, ref methods, Context API, and region portals via `createPortal`.
 */
const createReactController = (
	domProps: Omit<IlamyCalendarProps, 'ref' | 'slots' | 'children'>,
	latestPropsRef: { current: IlamyCalendarProps }
) => {
	const runtime = createPluginRuntime(domProps.plugins)
	const timezone = resolveZone(domProps.timezone)
	const initialEvents = Array.isArray(domProps.events)
		? domProps.events.map((ev) =>
				normalizeEvent(runtime.normalizeEvent(ev, timezone), timezone)
			)
		: undefined
	return createCalendarController({
		initialDate: domProps.initialDate,
		initialView: domProps.initialView ?? 'month',
		events: initialEvents,
		resources: Array.isArray(domProps.resources)
			? domProps.resources
			: undefined,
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

function useResolvedReactSlots({
	slots,
	slotCache,
	registry,
	portalCounter,
}: {
	slots: IlamyCalendarProps['slots']
	slotCache: SlotMountCache
	registry: ReturnType<typeof createPortalRegistry>
	portalCounter: { current: number }
}) {
	const hasHeader = Boolean(slots?.header)
	const hasEvent = Boolean(slots?.event)
	const hasResource = Boolean(slots?.resource)
	const hasEventForm = Boolean(slots?.eventForm)
	const hasMoreEvents = Boolean(slots?.moreEventsDialog)
	const hasScopeDialog = Boolean(slots?.recurrenceScopeDialog)
	const hasHour = Boolean(slots?.hour)
	const hasNowIndicator = Boolean(slots?.currentTimeIndicator)
	const dummySlot = useMemo(() => () => null, [])

	return useMemo(
		() =>
			resolveReactCalendarSlots({
				slots: {
					header: hasHeader ? dummySlot : undefined,
					event: hasEvent ? dummySlot : undefined,
					resource: hasResource ? dummySlot : undefined,
					eventForm: hasEventForm ? dummySlot : undefined,
					moreEventsDialog: hasMoreEvents ? dummySlot : undefined,
					recurrenceScopeDialog: hasScopeDialog ? dummySlot : undefined,
					hour: hasHour ? dummySlot : undefined,
					currentTimeIndicator: hasNowIndicator ? dummySlot : undefined,
				},
				cache: slotCache,
				registry,
				counter: portalCounter,
			}),
		[
			hasHeader,
			hasEvent,
			hasResource,
			hasEventForm,
			hasMoreEvents,
			hasScopeDialog,
			hasHour,
			hasNowIndicator,
			dummySlot,
			slotCache,
			registry,
			portalCounter,
		]
	)
}

function useCalendarMountSync({
	hostRef,
	mountedRef,
	appliedOptionsRef,
	controller,
	nextDomOptions,
	notifyAll,
	registry,
}: {
	hostRef: { current: HTMLDivElement | null }
	mountedRef: { current: MountedCalendar | undefined }
	appliedOptionsRef: { current: DomCalendarOptions | null }
	controller: ReturnType<typeof createCalendarController>
	nextDomOptions: DomCalendarOptions
	notifyAll: () => void
	registry: ReturnType<typeof createPortalRegistry>
}) {
	const [initialDomOptions] = useState<DomCalendarOptions>(() => nextDomOptions)

	useEffect(() => {
		const host = hostRef.current
		if (!host) return
		const initial = { ...initialDomOptions }
		appliedOptionsRef.current = initial
		const mounted = mountCalendar(host, initial)
		mountedRef.current = mounted
		const unsubCtrl = controller.subscribe(notifyAll)
		const unsubSnap = mounted.subscribeSnapshot(notifyAll)
		notifyAll()
		return () => {
			unsubCtrl()
			unsubSnap()
			mountedRef.current = undefined
			appliedOptionsRef.current = null
			mounted.destroy()
			registry.clear()
		}
	}, [
		hostRef,
		mountedRef,
		appliedOptionsRef,
		controller,
		initialDomOptions,
		notifyAll,
		registry,
	])

	useEffect(() => {
		const mounted = mountedRef.current
		if (!mounted) return
		const prev = appliedOptionsRef.current
		if (prev && shallowEqualOptions(prev, nextDomOptions)) return
		appliedOptionsRef.current = nextDomOptions
		const patch = prev
			? buildReplacedOptionsPatch(Object.keys(prev), nextDomOptions)
			: nextDomOptions
		mounted.update(patch)
	})
}

function createReactCalendarRuntime(
	domProps: DomCalendarOptions,
	latestPropsRef: { current: IlamyCalendarProps }
) {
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

function useCalendarContextSource(
	controller: ReturnType<typeof createCalendarController>,
	mountedRef: { current: MountedCalendar | undefined },
	latestPropsRef: { current: IlamyCalendarProps }
) {
	const [versionRef] = useState(() => ({ current: 0 }))
	const [listeners] = useState(() => new Set<() => void>())
	const notifyAll = useCallback(() => {
		versionRef.current += 1
		for (const listener of listeners) {
			listener()
		}
	}, [listeners, versionRef])

	const contextSource = useMemo<CalendarContextSource>(
		() => ({
			controller,
			getMounted: () => mountedRef.current,
			getOptions: () => latestPropsRef.current,
			subscribeAll: (listener) => {
				listeners.add(listener)
				return () => {
					listeners.delete(listener)
				}
			},
			getSnapshotKey: () =>
				buildSnapshotVersionKey(
					controller,
					mountedRef.current,
					versionRef.current
				),
		}),
		[controller, listeners, mountedRef, latestPropsRef, versionRef]
	)

	return { contextSource, notifyAll }
}

export const IlamyCalendar = (props: IlamyCalendarProps): ReactNode => {
	const { ref, slots, children, ...domProps } = props

	const hostRef = useRef<HTMLDivElement>(null)
	const mountedRef = useRef<MountedCalendar | undefined>(undefined)
	const appliedOptionsRef = useRef<DomCalendarOptions | null>(null)
	const latestPropsRef = useRef(props)
	latestPropsRef.current = props

	const [runtime] = useState(() =>
		createReactCalendarRuntime(domProps, latestPropsRef)
	)
	const { contextSource, notifyAll } = useCalendarContextSource(
		runtime.controller,
		mountedRef,
		latestPropsRef
	)

	const resolvedSlots = useResolvedReactSlots({
		slots,
		slotCache: runtime.slotCache,
		registry: runtime.registry,
		portalCounter: runtime.portalCounter,
	})

	const nextDomOptions: DomCalendarOptions = {
		...domProps,
		controller: runtime.controller,
		resourcesSet: domProps.resourcesSet
			? runtime.reportResourcesSet
			: undefined,
		slots: resolvedSlots,
	}

	useCalendarMountSync({
		hostRef,
		mountedRef,
		appliedOptionsRef,
		controller: runtime.controller,
		nextDomOptions,
		notifyAll,
		registry: runtime.registry,
	})

	useImperativeHandle(ref, () => buildIlamyCalendarApi(contextSource), [
		contextSource,
	])

	const portals = useSyncExternalStore(
		runtime.registry.subscribe,
		runtime.registry.getSnapshot,
		runtime.registry.getServerSnapshot
	)

	return (
		<CalendarContext.Provider value={contextSource}>
			<div
				data-ilamy-framework="react"
				style={{ width: '100%', height: '100%' }}
			>
				<div ref={hostRef} style={{ display: 'contents' }} />
				{portals.map((entry) => renderPortalEntry(entry, slots))}
				{children}
			</div>
		</CalendarContext.Provider>
	)
}
