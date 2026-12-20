import {
	add,
	type AgendaDayGroup,
	type AgendaEventEntry,
	formatDate,
	now,
	type PluginViewContext,
	startOf,
	toOffsetIso,
} from '@ilamy/calendar'
import { buildCurrentTimeIndicatorContext } from '@/lib/renderer/utils/slot-props.utils'
import { toEpochMs } from '@/utils/temporal/temporal.utils'

export const triggerAgendaEventClick = (
	context: PluginViewContext,
	event: AgendaEventEntry['event']
) => {
	if (context.disableEventClick) return
	if (context.onEventClick) {
		context.onEventClick(event)
		return
	}
	context.openEventForm(event)
}

export const formatAgendaEntryTime = (
	entry: AgendaEventEntry,
	context: PluginViewContext
): string => {
	if (entry.isAllDayLabel) return context.t('allDay')
	const edgeTime = entry.isMultiDay && entry.isLastDay ? entry.end : entry.start
	return formatDate(
		edgeTime,
		{
			hour: 'numeric',
			minute: '2-digit',
			hour12: (context.timeFormat ?? '12-hour') === '12-hour',
		},
		context.locale
	)
}

export const resolveAgendaNowInsertIndex = (
	entries: AgendaEventEntry[],
	timezone: string
): number => {
	const nowMs = toEpochMs(now(timezone))
	const firstFutureTimedIndex = entries.findIndex(
		(entry) => !entry.isAllDayLabel && entry.startMs > nowMs
	)
	if (firstFutureTimedIndex === -1) return entries.length
	return firstFutureTimedIndex
}

export const buildNowContext = (
	context: PluginViewContext,
	date: AgendaDayGroup['date'],
	progress: number
) => {
	if (!context.currentTimeIndicatorSlot) return null
	const dayStart = startOf(date, 'day')
	return buildCurrentTimeIndicatorContext({
		timezone: context.timezone,
		rangeStart: toOffsetIso(dayStart),
		rangeEnd: toOffsetIso(add(dayStart, 1, 'day')),
		progress,
		axis: 'vertical',
		view: context.state.view,
	})
}
