import { computed, onScopeDispose, shallowRef } from 'vue'
import {
	createCalendarController,
	type HeadlessCalendarOptions,
	type HeadlessCalendarState,
	pickControllerActions,
} from '@/'
import type { VueIlamyCalendarHandle } from '@/features/adapters/vue/vue.types'

/**
 * Vue 3.5+ composable wrapping `@ilamy/calendar`'s headless calendar controller.
 * Automatically unsubscribes when the enclosing component or `effectScope` disposes.
 */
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
