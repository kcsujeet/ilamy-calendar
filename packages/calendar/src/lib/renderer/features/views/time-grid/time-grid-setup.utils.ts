import {
	buildTimeGridViewModel,
	dayKey,
	type HeadlessCalendarController,
} from '@/'
import type { TimeGridColumnViewModel } from '@/lib/view-models/time-resource-views.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
} from '@/lib/renderer/types/renderer.types'
import { resolveInitialTimeRow } from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import {
	resolveVerticalMinEventHours,
	resolveVerticalTimeGridRowMetrics,
} from './time-grid.utils'

export const buildVerticalGridViewModel = (
	mode: 'day' | 'week',
	current: ZonedDate,
	controller: HeadlessCalendarController,
	options: DomCalendarOptions,
	visibleEvents: DomCalendarEvent[]
) => {
	const state = controller.getState()
	const { slotMinutes, slotsPerHour, slotHeightPx, hourRowHeightPx } =
		resolveVerticalTimeGridRowMetrics(options.slotDuration)
	const minEventDurationHours = resolveVerticalMinEventHours(
		options.verticalEventMinHeight,
		hourRowHeightPx
	)
	const model = buildTimeGridViewModel({
		mode,
		currentDate: current,
		events: visibleEvents,
		resources: state.resources,
		firstDayOfWeek: state.firstDayOfWeek,
		timezone: state.timezone,
		locale: state.locale,
		hiddenDays: state.hiddenDays,
		businessHours: options.businessHours,
		hideNonBusinessHours: options.hideNonBusinessHours,
		slotMinTime: options.slotMinTime,
		slotMaxTime: options.slotMaxTime,
		nowIndicator: options.nowIndicator,
		minEventDurationUnits: minEventDurationHours,
	})
	const colMinPx = state.resources.length > 0 ? 80 : 0
	const colMinWidth = `${colMinPx}px`
	let frameMinWidth = '100%'
	if (colMinPx > 0) {
		frameMinWidth = `max(100%, ${64 + model.columns.length * colMinPx}px)`
	}
	return {
		model,
		colTemplate: `64px repeat(${model.columns.length}, minmax(${colMinWidth}, 1fr))`,
		frameMinWidth,
		slotMinutes,
		slotsPerHour,
		slotHeightPx,
		hourRowHeightPx,
		minEventDurationHours,
		firstHourNum: model.hours.at(0)?.hour ?? 0,
		lastHourNum: (model.hours.at(-1)?.hour ?? 23) + 1,
	}
}

export const resolveInitialTimeGridCell = ({
	columns,
	hours,
	firstTodayColIdx,
	anchorDayKey,
	slotsPerHour,
	options,
	timezone,
	showAllDayRow,
}: {
	columns: TimeGridColumnViewModel[]
	hours: ZonedDate[]
	firstTodayColIdx: number
	anchorDayKey: string
	slotsPerHour: number
	options: DomCalendarOptions
	timezone: string
	showAllDayRow: boolean
}) => {
	const anchorColIdx = columns.findIndex(
		(col) => dayKey(col.day) === anchorDayKey
	)
	const col =
		firstTodayColIdx >= 0 ? firstTodayColIdx : Math.max(0, anchorColIdx)
	const row = resolveInitialTimeRow({
		hours,
		slotsPerHour,
		scrollTime: options.scrollTime,
		scrollToNow: options.scrollToNow,
		timezone,
		hasAllDayRow: showAllDayRow,
	})
	return { row, col }
}
