import {
	type DefineComponent,
	defineComponent,
	getCurrentInstance,
	h,
	onBeforeUnmount,
	onMounted,
	onUpdated,
	shallowRef,
	type VNode,
	watch,
} from 'vue'
import type {
	CalendarSlots,
	DomCalendarEvent,
	DomCalendarOptions,
	MountedCalendar,
	SlotContextMap,
	SlotMount,
	SlotName,
} from '@/'
import {
	buildReplacedOptionsPatch,
	mountCalendar,
	shallowEqualOptions,
} from '@/lib/renderer'
import {
	attachConditionalVueClickBridges,
	createVueSlotMount,
} from '@/features/adapters/vue/vue-bridge.utils'
import {
	FORWARDED_DOM_OPTION_KEYS,
	VUE_SLOT_BINDINGS,
} from '@/features/adapters/vue/vue-props.constants'
import type {
	VueIlamyCalendarExposed,
	VueIlamyCalendarProps,
} from '@/features/adapters/vue/vue.types'
import {
	VUE_CALENDAR_EMITS,
	VUE_CALENDAR_PROPS,
} from '@/features/adapters/vue/vue-props.constants'

/**
 * Ready-to-use Vue 3.5+ `<IlamyCalendar />` component with full feature parity,
 * reactive props, emits, `unstyled`/`slotProps`/`theme` support, and in-place
 * Vue scoped region slots.
 */
export const IlamyCalendar: DefineComponent<VueIlamyCalendarProps> =
	defineComponent({
		name: 'IlamyCalendar',
		props: VUE_CALENDAR_PROPS,
		emits: VUE_CALENDAR_EMITS,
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
				onEventAdd: (event: DomCalendarEvent) => {
					latestBase.onEventAdd?.(event)
					emit('event-add', event)
				},
				onEventUpdate: (event: DomCalendarEvent) => {
					latestBase.onEventUpdate?.(event)
					emit('event-update', event)
				},
				onEventDelete: (event: DomCalendarEvent) => {
					latestBase.onEventDelete?.(event)
					emit('event-delete', event)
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
				onEventClick: (event: DomCalendarEvent) => {
					latestBase.onEventClick?.(event)
					emit('event-click', event)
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
				let patch = next
				if (lastAppliedOptions) {
					patch = buildReplacedOptionsPatch(
						Object.keys(lastAppliedOptions),
						next
					)
				}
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
