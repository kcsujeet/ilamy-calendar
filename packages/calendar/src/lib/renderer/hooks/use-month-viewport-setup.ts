import { useRef } from 'preact/hooks'
import type { CalendarOwnerState, HeadlessCalendarController } from '@/'
import type { DomCalendarOptions } from '../types/renderer.types'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { useStickyInsets } from '@/lib/renderer/hooks/use-sticky-insets'

/** Sets up scroll viewport ref, sticky insets, and day/resource header slot props. */
export const useMonthViewportSetup = (
	controller: HeadlessCalendarController,
	options: DomCalendarOptions,
	ownerState: CalendarOwnerState,
	keyPrefix: string
) => {
	const viewportRef = useRef<HTMLDivElement>(null)
	const state = controller.getState()
	const isSticky = options.stickyViewHeader !== false
	useStickyInsets(
		viewportRef,
		`${keyPrefix}:${state.currentDate}:${isSticky}:${state.resources.length}`
	)
	const dayHeaderSlot = buildSlotProps(
		options.slotProps,
		'dayHeader',
		ownerState
	)
	const resHeaderSlot = buildSlotProps(
		options.slotProps,
		'resourceHeader',
		ownerState
	)
	return { viewportRef, state, isSticky, dayHeaderSlot, resHeaderSlot }
}
