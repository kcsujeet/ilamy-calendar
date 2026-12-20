import { defineComponent, h, render, shallowRef, type VNode } from 'vue'
import { type DomCalendarOptions, type SlotMount } from '@/'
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

export const attachConditionalVueClickBridges = (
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

/**
 * Ready-to-use Vue 3.5+ `<IlamyCalendar />` component with full feature parity,
 * reactive props, emits, `unstyled`/`slotProps`/`theme` support, and in-place
 * Vue scoped region slots (`#header`, `#event`, `#resource`, `#event-form`,
 * `#more-events-dialog`, `#recurrence-scope-dialog`, `#hour`, `#current-time-indicator`).
 */
