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
import type {
	createCalendarController,
	DomCalendarOptions,
	MountedCalendar,
} from '@/'
import {
	buildReplacedOptionsPatch,
	mountCalendar,
	shallowEqualOptions,
} from '@/lib/renderer'
import { buildIlamyCalendarApi } from '@/features/adapters/react/calendar-context.utils'
import { CalendarContext } from './calendar-context'
import type { CalendarContextSource } from '@/features/adapters/react/react.types'
import {
	createPortalRegistry,
	renderPortalEntry,
	resolveReactCalendarSlots,
} from './portal-registry'
import type { SlotMountCache } from '@/features/adapters/react/react.types'
import {
	buildSnapshotVersionKey,
	createReactCalendarRuntime,
} from '@/features/adapters/react/react-calendar-runtime.utils'
import type { IlamyCalendarProps } from './react.types'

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
		let patch = nextDomOptions
		if (prev)
			patch = buildReplacedOptionsPatch(Object.keys(prev), nextDomOptions)
		mounted.update(patch)
	})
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

	let resourcesSet: typeof runtime.reportResourcesSet | undefined
	if (domProps.resourcesSet) resourcesSet = runtime.reportResourcesSet
	const nextDomOptions: DomCalendarOptions = {
		...domProps,
		controller: runtime.controller,
		resourcesSet,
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
