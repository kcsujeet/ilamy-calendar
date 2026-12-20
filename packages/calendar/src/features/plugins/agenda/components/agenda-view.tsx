/** @jsxImportSource preact */
import {
	add,
	type AgendaDayGroup,
	type AgendaEventEntry,
	type AgendaWindow,
	buildAgendaViewModel,
	type EventSlotContext,
	formatDate,
	now,
	type PluginViewContext,
	parseDate,
	startOf,
	toOffsetIso,
} from '@ilamy/calendar'
import { useMemo } from 'preact/hooks'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import { resolveEventBarSurface } from '@/lib/renderer/utils/event-color.utils'
import { rendererKeys } from '@/lib/renderer/utils/keys.utils'
import {
	buildCurrentTimeIndicatorContext,
	buildSlotProps,
} from '@/lib/renderer/utils/slot-props.utils'
import { toEpochMs } from '@/utils/temporal'

const triggerAgendaEventClick = (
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

const formatAgendaEntryTime = (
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

const AgendaEventTitle = ({
	entry,
	context,
}: {
	entry: AgendaEventEntry
	context: PluginViewContext
}) => {
	const segment = useMemo(
		() => ({
			isStart: entry.isFirstDay,
			isEnd: entry.isLastDay,
		}),
		[entry.isFirstDay, entry.isLastDay]
	)
	const slotCtx = useMemo<EventSlotContext>(
		() => ({
			event: entry.event,
			segment,
			view: context.state.view,
			timezone: context.timezone,
			timeFormat: context.timeFormat ?? '12-hour',
			isSelected: false,
			onClick: () => {
				triggerAgendaEventClick(context, entry.event)
			},
		}),
		[entry.event, segment, context]
	)
	if (context.eventSlot) {
		return (
			<SlotHost
				context={slotCtx}
				slot={context.eventSlot}
				slotKey={rendererKeys.key.eventSlot(
					entry.event.id,
					'agenda',
					segment.isStart,
					segment.isEnd
				)}
			/>
		)
	}

	return <span data-ilamy-part="agenda-title">{entry.event.title}</span>
}

interface AgendaViewProps {
	context: PluginViewContext
	window: AgendaWindow
}

const resolveAgendaNowInsertIndex = (
	entries: AgendaEventEntry[],
	timezone: string
): number => {
	const nowMs = toEpochMs(now(timezone))
	const firstFutureTimedIndex = entries.findIndex(
		(entry) => !entry.isAllDayLabel && entry.startMs > nowMs
	)
	return firstFutureTimedIndex === -1 ? entries.length : firstFutureTimedIndex
}

const AgendaEventRow = ({
	context,
	entry,
	hasCustomContent,
}: {
	context: PluginViewContext
	entry: AgendaEventEntry
	hasCustomContent: boolean
}) => {
	const evt = entry.event
	const surface = resolveEventBarSurface(evt, Boolean(context.unstyled), false)
	const dotBg = !context.unstyled ? surface.style?.backgroundColor : undefined
	return (
		<button
			data-event-id={String(evt.id)}
			data-ilamy-part="agenda-row"
			data-testid={rendererKeys.testId.agendaEvent(evt.id)}
			onClick={() => {
				triggerAgendaEventClick(context, evt)
			}}
			type="button"
		>
			<span data-ilamy-part="agenda-time">
				{formatAgendaEntryTime(entry, context)}
			</span>
			<span
				className={surface.className}
				data-ilamy-part="agenda-dot"
				style={
					!surface.className && dotBg
						? { backgroundColor: String(dotBg) }
						: undefined
				}
			/>
			<AgendaEventTitle context={context} entry={entry} />
			{!hasCustomContent && entry.isMultiDay && (
				<span data-ilamy-part="agenda-badge">
					(Day {entry.dayIndex}/{entry.totalDays})
				</span>
			)}
		</button>
	)
}

const AgendaNowIndicator = ({
	context,
	group,
}: {
	context: PluginViewContext
	group: AgendaDayGroup
}) => {
	const nowPercent = group.nowIndicatorPercent
	if (nowPercent === null) return null
	const nowSlot = buildSlotProps(
		context.slotProps,
		'nowIndicator',
		context.ownerState
	)
	const dayStart = startOf(group.date, 'day')
	const nowCtx = context.currentTimeIndicatorSlot
		? buildCurrentTimeIndicatorContext({
				timezone: context.timezone,
				rangeStart: toOffsetIso(dayStart),
				rangeEnd: toOffsetIso(add(dayStart, 1, 'day')),
				progress: nowPercent,
				axis: 'vertical',
				view: context.state.view,
			})
		: null

	return (
		<div
			className={nowSlot.className}
			data-ilamy-slot="now-indicator"
			data-testid="now-indicator"
			style={nowSlot.style}
		>
			{context.currentTimeIndicatorSlot && nowCtx ? (
				<SlotHost
					context={nowCtx}
					slot={context.currentTimeIndicatorSlot}
					slotKey="now-indicator-agenda"
				/>
			) : (
				<>
					<span data-ilamy-part="now-line-dot" />
					<span data-ilamy-part="now-line-bar" />
				</>
			)}
		</div>
	)
}

const AgendaDayRow = ({
	context,
	group,
	hasCustomContent,
}: {
	context: PluginViewContext
	group: AgendaDayGroup
	hasCustomContent: boolean
}) => {
	const hasNow = group.nowIndicatorPercent !== null
	const splitIndex = hasNow
		? resolveAgendaNowInsertIndex(group.entries, context.timezone)
		: group.entries.length
	const beforeNow = group.entries.slice(0, splitIndex)
	const afterNow = hasNow ? group.entries.slice(splitIndex) : []

	return (
		<div
			data-ilamy-part="agenda-day"
			data-testid={rendererKeys.testId.agendaDay(group.key)}
		>
			<div data-ilamy-part="agenda-day-col">
				<span
					data-ilamy-part="agenda-day-num"
					data-ilamy-today-badge={group.isToday ? '' : undefined}
				>
					{group.date.day}
				</span>
				<span
					data-ilamy-part="agenda-weekday"
					data-today={group.isToday ? 'true' : undefined}
				>
					{formatDate(group.date, { weekday: 'short' }, context.locale)}
				</span>
			</div>

			<div data-ilamy-part="agenda-events-col">
				{beforeNow.map((entry) => (
					<AgendaEventRow
						context={context}
						entry={entry}
						hasCustomContent={hasCustomContent}
						key={rendererKeys.key.agendaEntry(
							entry.event.id,
							entry.start.toString()
						)}
					/>
				))}
				<AgendaNowIndicator context={context} group={group} />
				{afterNow.map((entry) => (
					<AgendaEventRow
						context={context}
						entry={entry}
						hasCustomContent={hasCustomContent}
						key={rendererKeys.key.agendaEntry(
							entry.event.id,
							entry.start.toString()
						)}
					/>
				))}
			</div>
		</div>
	)
}

export const AgendaView = ({ context, window }: AgendaViewProps) => {
	const current =
		parseDate(context.state.currentDate, context.timezone) ??
		now(context.timezone)
	const model = buildAgendaViewModel({
		currentDate: current,
		events: context.events,
		window,
		firstDayOfWeek: context.firstDayOfWeek,
		timezone: context.timezone,
		nowIndicator: context.nowIndicator,
	})

	if (model.groups.length === 0) {
		return (
			<div data-ilamy-slot="grid-scroll" data-testid="agenda-view">
				<div data-ilamy-part="agenda-empty" data-testid="agenda-empty">
					{context.t('agendaNoEvents')}
				</div>
			</div>
		)
	}

	const hasCustomContent = Boolean(context.eventSlot)

	return (
		<div data-ilamy-slot="grid-scroll" data-testid="agenda-view">
			<div data-ilamy-part="agenda-list">
				{model.groups.map((group) => (
					<AgendaDayRow
						context={context}
						group={group}
						hasCustomContent={hasCustomContent}
						key={group.key}
					/>
				))}
			</div>
		</div>
	)
}
