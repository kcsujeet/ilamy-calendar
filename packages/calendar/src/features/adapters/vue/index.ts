import {
	type ComputedRef,
	computed,
	type DefineComponent,
	defineComponent,
	getCurrentInstance,
	h,
	onBeforeUnmount,
	onMounted,
	onScopeDispose,
	onUpdated,
	type PropType,
	render,
	type ShallowRef,
	shallowRef,
	type VNode,
	watch,
} from 'vue'
import {
	type CalendarSlots,
	createCalendarController,
	type DomCalendarEvent,
	type DomCalendarOptions,
	type HeadlessCalendarActions,
	type HeadlessCalendarController,
	type HeadlessCalendarOptions,
	type HeadlessCalendarState,
	type MountedCalendar,
	pickControllerActions,
	type SlotContextMap,
	type SlotMount,
	type SlotName,
} from '@/index'
import {
	buildReplacedOptionsPatch,
	DOM_CALENDAR_NON_EVENT_KEYS,
	mountCalendar,
	shallowEqualOptions,
} from '@/lib/renderer/index'

export interface VueIlamyCalendarHandle extends HeadlessCalendarActions {
	state: ShallowRef<HeadlessCalendarState>
	currentDate: ComputedRef<HeadlessCalendarState['currentDate']>
	view: ComputedRef<HeadlessCalendarState['view']>
	events: ComputedRef<HeadlessCalendarState['events']>
	resources: ComputedRef<HeadlessCalendarState['resources']>
	visibleRange: ComputedRef<HeadlessCalendarState['visibleRange']>
	controller: HeadlessCalendarController
}

/**
 * Vue 3.5+ composable wrapping `@ilamy/calendar`'s headless calendar controller.
 * Automatically unsubscribes when the enclosing component or `effectScope` disposes.
 */
const hasVueEventListener = (
	vnodeProps: Record<string, unknown> | null | undefined,
	camelEvent: string,
	kebabEvent: string
): boolean => {
	if (!vnodeProps) return false
	return Boolean(
		vnodeProps[`on${camelEvent}`] ||
		vnodeProps[`on${kebabEvent}`] ||
		vnodeProps[`on${camelEvent}Once`] ||
		vnodeProps[`on${kebabEvent}Once`]
	)
}

const attachConditionalVueClickBridges = (
	resolved: DomCalendarOptions,
	base: DomCalendarOptions,
	vnodeProps: Record<string, unknown> | null | undefined,
	clickBridges: Pick<
		DomCalendarOptions,
		'onEventClick' | 'onCellClick' | 'onRangeSelect'
	>
) => {
	if (
		base.onEventClick ||
		hasVueEventListener(vnodeProps, 'EventClick', 'Event-click')
	) {
		resolved.onEventClick = clickBridges.onEventClick
	}
	if (
		base.onCellClick ||
		hasVueEventListener(vnodeProps, 'CellClick', 'Cell-click')
	) {
		resolved.onCellClick = clickBridges.onCellClick
	}
	if (
		base.onRangeSelect ||
		hasVueEventListener(vnodeProps, 'RangeSelect', 'Range-select')
	) {
		resolved.onRangeSelect = clickBridges.onRangeSelect
	}
}

export const useIlamyCalendar = (
	options: HeadlessCalendarOptions = {}
): VueIlamyCalendarHandle => {
	const controller = createCalendarController(options)
	const state = shallowRef<HeadlessCalendarState>(controller.getState())
	const unsubscribe = controller.subscribe(() => {
		state.value = controller.getState()
	})
	onScopeDispose(unsubscribe)

	return {
		...pickControllerActions(controller),
		state,
		currentDate: computed(() => state.value.currentDate),
		view: computed(() => state.value.view),
		events: computed(() => state.value.events),
		resources: computed(() => state.value.resources),
		visibleRange: computed(() => state.value.visibleRange),
		controller,
	}
}

/**
 * Wraps a Vue scoped slot renderer into a persistent `SlotMount<P>` backed by
 * `shallowRef` so Preact context updates refresh Vue slot content in place
 * without unmounting or losing DOM state.
 */
export const createVueSlotMount = <P>(
	getSlotFn: () => ((ctx: P) => VNode[]) | undefined
): SlotMount<P> => ({
	mount: (host, initialProps) => {
		const propsRef = shallowRef<P>(initialProps)
		const SlotBridge = defineComponent({
			name: 'IlamyVueSlotBridge',
			setup() {
				return () => {
					const fn = getSlotFn()
					return h(
						'div',
						{ style: { display: 'contents' } },
						fn ? fn(propsRef.value) : []
					)
				}
			},
		})
		render(h(SlotBridge), host)
		return {
			update: (nextProps) => {
				propsRef.value = nextProps
			},
			destroy: () => {
				render(null, host)
			},
		}
	},
})

const VUE_SLOT_BINDINGS: ReadonlyArray<{
	region: SlotName
	vueName: string
}> = [
	{ region: 'header', vueName: 'header' },
	{ region: 'event', vueName: 'event' },
	{ region: 'resource', vueName: 'resource' },
	{ region: 'eventForm', vueName: 'event-form' },
	{ region: 'moreEventsDialog', vueName: 'more-events-dialog' },
	{ region: 'recurrenceScopeDialog', vueName: 'recurrence-scope-dialog' },
	{ region: 'hour', vueName: 'hour' },
	{ region: 'currentTimeIndicator', vueName: 'current-time-indicator' },
]

export type VueIlamyCalendarProps = DomCalendarOptions

export interface VueIlamyCalendarExposed {
	nextPeriod: () => void
	prevPeriod: () => void
	today: () => void
	setView: (view: string, date?: string | Date) => void
	selectDate: (date: string | Date) => void
	scrollToTime: (time: string) => void
	refetchEvents: () => void
	refetchResources: () => void
	getController: () => HeadlessCalendarController | undefined
}

const FORWARDED_DOM_OPTION_KEYS = DOM_CALENDAR_NON_EVENT_KEYS

/**
 * Ready-to-use Vue 3.5+ `<IlamyCalendar />` component with full feature parity,
 * reactive props, emits, `unstyled`/`slotProps`/`theme` support, and in-place
 * Vue scoped region slots (`#header`, `#event`, `#resource`, `#event-form`,
 * `#more-events-dialog`, `#recurrence-scope-dialog`, `#hour`, `#current-time-indicator`).
 */
export const IlamyCalendar: DefineComponent<VueIlamyCalendarProps> =
	defineComponent({
		name: 'IlamyCalendar',
		props: {
			controller: {
				type: Object as PropType<DomCalendarOptions['controller']>,
				default: undefined,
			},
			plugins: {
				type: Array as PropType<DomCalendarOptions['plugins']>,
				default: undefined,
			},
			events: {
				type: [Array, Function] as PropType<DomCalendarOptions['events']>,
				default: undefined,
			},
			loading: {
				type: Function as PropType<DomCalendarOptions['loading']>,
				default: undefined,
			},
			onEventsError: {
				type: Function as PropType<DomCalendarOptions['onEventsError']>,
				default: undefined,
			},
			resources: {
				type: [Array, Function] as PropType<DomCalendarOptions['resources']>,
				default: undefined,
			},
			refetchResourcesOnNavigate: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			resourcesSet: {
				type: Function as PropType<DomCalendarOptions['resourcesSet']>,
				default: undefined,
			},
			onResourcesError: {
				type: Function as PropType<DomCalendarOptions['onResourcesError']>,
				default: undefined,
			},
			initialView: {
				type: String as PropType<DomCalendarOptions['initialView']>,
				default: undefined,
			},
			initialDate: {
				type: [String, Date, Object] as PropType<
					DomCalendarOptions['initialDate']
				>,
				default: undefined,
			},
			views: {
				type: Array as PropType<DomCalendarOptions['views']>,
				default: undefined,
			},
			firstDayOfWeek: {
				type: String as PropType<DomCalendarOptions['firstDayOfWeek']>,
				default: undefined,
			},
			hiddenDays: {
				type: Array as PropType<DomCalendarOptions['hiddenDays']>,
				default: undefined,
			},
			weekends: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			timezone: { type: String, default: undefined },
			locale: { type: String, default: undefined },
			timeFormat: {
				type: String as PropType<DomCalendarOptions['timeFormat']>,
				default: undefined,
			},
			dayMaxEvents: { type: Number, default: undefined },
			eventHeight: { type: Number, default: undefined },
			verticalEventMinHeight: { type: Number, default: undefined },
			eventSpacing: { type: Number, default: undefined },
			slotDuration: {
				type: Number as PropType<DomCalendarOptions['slotDuration']>,
				default: undefined,
			},
			slotMinTime: { type: String, default: undefined },
			slotMaxTime: { type: String, default: undefined },
			businessHours: {
				type: [Object, Array] as PropType<DomCalendarOptions['businessHours']>,
				default: undefined,
			},
			hideNonBusinessHours: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			disableNonBusinessHours: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			allDaySlot: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			scrollTime: { type: String, default: undefined },
			scrollToNow: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			orientation: {
				type: String as PropType<DomCalendarOptions['orientation']>,
				default: undefined,
			},
			weekViewGranularity: {
				type: String as PropType<DomCalendarOptions['weekViewGranularity']>,
				default: undefined,
			},
			stickyViewHeader: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			disableCellClick: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			disableEventClick: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			lazyFetching: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			slotHeaderFormat: {
				type: Object as PropType<DomCalendarOptions['slotHeaderFormat']>,
				default: undefined,
			},
			eventTimeFormat: {
				type: Object as PropType<DomCalendarOptions['eventTimeFormat']>,
				default: undefined,
			},
			dayHeaderFormat: {
				type: Object as PropType<DomCalendarOptions['dayHeaderFormat']>,
				default: undefined,
			},
			titleFormat: {
				type: Object as PropType<DomCalendarOptions['titleFormat']>,
				default: undefined,
			},
			translations: {
				type: [Object, Function] as PropType<
					DomCalendarOptions['translations']
				>,
				default: undefined,
			},
			slots: {
				type: Object as PropType<DomCalendarOptions['slots']>,
				default: undefined,
			},
			nowIndicator: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			displayEventTime: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			displayEventEnd: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			weekNumbers: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			weekNumberCalculation: {
				type: String as PropType<DomCalendarOptions['weekNumberCalculation']>,
				default: undefined,
			},
			unstyled: {
				type: Boolean as PropType<boolean | undefined>,
				default: undefined,
			},
			theme: {
				type: String as PropType<DomCalendarOptions['theme']>,
				default: undefined,
			},
			slotProps: {
				type: Object as PropType<DomCalendarOptions['slotProps']>,
				default: undefined,
			},
			className: { type: String, default: undefined },
			eventAllow: {
				type: Function as PropType<DomCalendarOptions['eventAllow']>,
				default: undefined,
			},
			isCellDisabled: {
				type: Function as PropType<DomCalendarOptions['isCellDisabled']>,
				default: undefined,
			},
			getCellClassName: {
				type: Function as PropType<DomCalendarOptions['getCellClassName']>,
				default: undefined,
			},
			onMoreEventsClick: {
				type: Function as PropType<DomCalendarOptions['onMoreEventsClick']>,
				default: undefined,
			},
		},
		emits: [
			'event-add',
			'event-update',
			'event-delete',
			'events-change',
			'event-click',
			'cell-click',
			'range-select',
			'view-change',
			'date-change',
		],
		setup(props, { emit, slots, expose }) {
			const instance = getCurrentInstance()
			const hostRef = shallowRef<HTMLElement | null>(null)
			let mounted: MountedCalendar | undefined
			let lastAppliedOptions: DomCalendarOptions | undefined
			let latestBase: DomCalendarOptions = {}
			const slotCache: Partial<Record<SlotName, SlotMount<never>>> = {}
			const latestSlotFns: Partial<
				Record<SlotName, ((ctx: unknown) => VNode[]) | undefined>
			> = {}

			const bridgedCallbacks: Pick<
				DomCalendarOptions,
				| 'onEventAdd'
				| 'onEventUpdate'
				| 'onEventDelete'
				| 'onEventsChange'
				| 'onViewChange'
				| 'onDateChange'
			> = {
				onEventAdd: (ev: DomCalendarEvent) => {
					latestBase.onEventAdd?.(ev)
					emit('event-add', ev)
				},
				onEventUpdate: (ev: DomCalendarEvent) => {
					latestBase.onEventUpdate?.(ev)
					emit('event-update', ev)
				},
				onEventDelete: (ev: DomCalendarEvent) => {
					latestBase.onEventDelete?.(ev)
					emit('event-delete', ev)
				},
				onEventsChange: (change) => {
					latestBase.onEventsChange?.(change)
					emit('events-change', change)
				},
				onViewChange: (view) => {
					latestBase.onViewChange?.(view)
					emit('view-change', view)
				},
				onDateChange: (date, range) => {
					latestBase.onDateChange?.(date, range)
					emit('date-change', date, range)
				},
			}

			const clickBridges: Pick<
				DomCalendarOptions,
				'onEventClick' | 'onCellClick' | 'onRangeSelect'
			> = {
				onEventClick: (ev: DomCalendarEvent) => {
					latestBase.onEventClick?.(ev)
					emit('event-click', ev)
				},
				onCellClick: (cell) => {
					latestBase.onCellClick?.(cell)
					emit('cell-click', cell)
				},
				onRangeSelect: (range, openEventForm) => {
					latestBase.onRangeSelect?.(range, openEventForm)
					emit('range-select', range, openEventForm)
				},
			}

			const resolveMergedSlots = (
				baseSlots: CalendarSlots | undefined
			): CalendarSlots | undefined => {
				const merged: CalendarSlots = { ...baseSlots }
				for (const { region, vueName } of VUE_SLOT_BINDINGS) {
					const vueFn = slots[vueName] as
						((ctx: unknown) => VNode[]) | undefined
					latestSlotFns[region] = vueFn
					if (!vueFn) continue
					if (!slotCache[region]) {
						slotCache[region] = createVueSlotMount<
							SlotContextMap[typeof region]
						>(
							() =>
								latestSlotFns[region] as
									((ctx: SlotContextMap[typeof region]) => VNode[]) | undefined
						) as SlotMount<never>
					}
					Object.assign(merged, { [region]: slotCache[region] })
				}
				return Object.keys(merged).length > 0 ? merged : undefined
			}

			const buildOptions = (): DomCalendarOptions => {
				const base: DomCalendarOptions = {}
				const propsRecord = props as unknown as Record<string, unknown>
				const baseRecord = base as Record<string, unknown>
				for (const key of FORWARDED_DOM_OPTION_KEYS) {
					if (propsRecord[key] !== undefined) {
						baseRecord[key] = propsRecord[key]
					}
				}
				latestBase = base

				const mergedSlots = resolveMergedSlots(base.slots)
				const vnodeProps = instance?.vnode.props as
					Record<string, unknown> | null | undefined
				const resolved: DomCalendarOptions = {
					...base,
					...bridgedCallbacks,
				}
				attachConditionalVueClickBridges(
					resolved,
					base,
					vnodeProps,
					clickBridges
				)
				if (mergedSlots) {
					resolved.slots = mergedSlots
				} else {
					delete resolved.slots
				}
				return resolved
			}

			const syncMounted = () => {
				if (!mounted) return
				const next = buildOptions()
				if (
					lastAppliedOptions &&
					shallowEqualOptions(lastAppliedOptions, next)
				) {
					return
				}
				const patch = lastAppliedOptions
					? buildReplacedOptionsPatch(Object.keys(lastAppliedOptions), next)
					: next
				lastAppliedOptions = next
				mounted.update(patch)
			}

			onMounted(() => {
				if (!hostRef.value) return
				const initial = buildOptions()
				lastAppliedOptions = initial
				mounted = mountCalendar(hostRef.value, initial)
			})

			watch(
				() => props,
				() => {
					syncMounted()
				},
				{ deep: true }
			)

			onUpdated(() => {
				syncMounted()
			})

			onBeforeUnmount(() => {
				mounted?.destroy()
				mounted = undefined
				lastAppliedOptions = undefined
			})

			expose<VueIlamyCalendarExposed>({
				nextPeriod: () => mounted?.controller.nextPeriod(),
				prevPeriod: () => mounted?.controller.prevPeriod(),
				today: () => mounted?.controller.today(),
				setView: (view, date) => mounted?.controller.setView(view, date),
				selectDate: (date) => mounted?.controller.selectDate(date),
				scrollToTime: (time) => mounted?.scrollToTime(time),
				refetchEvents: () => mounted?.refetchEvents(),
				refetchResources: () => mounted?.refetchResources(),
				getController: () => mounted?.controller,
			})

			return () =>
				h('div', {
					ref: hostRef,
					'data-ilamy-framework': 'vue',
					style: { width: '100%', height: '100%' },
				})
		},
	}) as unknown as DefineComponent<VueIlamyCalendarProps>
