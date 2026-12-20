/** @jsxImportSource preact */
import { useRef } from 'preact/hooks'
import { dayKey, type HeadlessCalendarController } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import type { ScrollRequest } from '@/utils/calendar-utils.types'
import { useScrollToTime } from '@/lib/renderer/hooks/use-scroll-to-time'
import { useStickyInsets } from '@/lib/renderer/hooks/use-sticky-insets'
import { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import {
	buildVerticalGridViewModel,
	resolveInitialTimeGridCell,
} from './time-grid-setup.utils'

export const useVerticalTimeGridSetup = ({
	mode,
	current,
	scrollRequest,
	controller,
	options,
	actions,
	visibleEvents,
}: {
	mode: 'day' | 'week'
	current: ZonedDate
	scrollRequest?: ScrollRequest
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	visibleEvents: DomCalendarEvent[]
}) => {
	const viewportRef = useRef<HTMLDivElement>(null)
	const gridFrameRef = useRef<HTMLDivElement>(null)
	const state = controller.getState()
	const grid = buildVerticalGridViewModel(
		mode,
		current,
		controller,
		options,
		visibleEvents
	)
	const isSticky = options.stickyViewHeader !== false
	const showAllDayRow = options.allDaySlot !== false
	const firstTodayColIdx = grid.model.columns.findIndex((col) => col.isToday)
	const anchorDayKey = dayKey(current)
	const initialCell = resolveInitialTimeGridCell({
		columns: grid.model.columns,
		hours: grid.model.hours,
		firstTodayColIdx,
		anchorDayKey,
		slotsPerHour: grid.slotsPerHour,
		options,
		timezone: state.timezone,
		showAllDayRow,
	})
	const hasResourceAxis = actions.ownerState.hasResourceAxis
	const timeGridNav = useGridKeyboardNavigation({
		containerRef: hasResourceAxis ? viewportRef : gridFrameRef,
		mode: 'time-grid',
		rowCount:
			(showAllDayRow ? 1 : 0) + grid.model.hours.length * grid.slotsPerHour,
		colCount: grid.model.columns.length,
		initialCell,
		currentPeriodKey: `${mode}:${anchorDayKey}:${grid.slotMinutes}`,
		onPrevPeriod: () => controller.prevPeriod(),
		onNextPeriod: () => controller.nextPeriod(),
	})

	useStickyInsets(
		viewportRef,
		`time:${mode}:${state.currentDate}:${isSticky}:${showAllDayRow}:${state.resources.length}`
	)
	useScrollToTime({
		viewportRef,
		scrollTime: options.scrollTime,
		scrollToNow: options.scrollToNow,
		scrollRequest,
		enabled: !hasResourceAxis || state.resources.length > 0,
		scrollKey: `${mode}:${state.currentDate}:${grid.firstHourNum}-${grid.lastHourNum}:${grid.slotMinutes}`,
		axis: 'vertical',
	})

	return {
		viewportRef,
		gridFrameRef,
		state,
		grid,
		isSticky,
		showAllDayRow,
		firstTodayColIdx,
		timeGridNav,
		hasResourceAxis,
	}
}
