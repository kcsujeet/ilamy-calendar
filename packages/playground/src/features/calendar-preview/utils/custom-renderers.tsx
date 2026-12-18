import {
	add,
	type CalendarEvent,
	type CurrentTimeIndicatorSlotContext,
	type EventFormSlotContext,
	type EventSlotContext,
	type HeaderSlotContext,
	type HourSlotContext,
	type IsoDateString,
	now,
	type Resource,
	type ResourceSlotContext,
	toOffsetIso,
} from '@ilamy/calendar'
import { useIlamyCalendarContext } from '@ilamy/calendar/react'
import { countResourceEvents } from '../../../utils/demo-data.utils'
import { Button } from '../../../components/ui/button'
import { cn } from '../../../lib/utils'
import { createContext, useContext, useEffect, useState } from 'react'

export const CustomSlotDataContext = createContext<{
	eventHeight: number
	resourceEvents: CalendarEvent[]
}>({ eventHeight: 24, resourceEvents: [] })

const formatTime = (iso: IsoDateString, locale?: string, timezone?: string) =>
	new Intl.DateTimeFormat(locale, {
		timeZone: timezone,
		hour: 'numeric',
		minute: '2-digit',
	}).format(new Date(iso))

const parseIsoHour = (iso: IsoDateString): number => {
	const match = /T(\d{2}):/.exec(iso)
	return match ? Number(match[1]) : new Date(iso).getHours()
}

// Custom event slot — adapts its typography to the configured eventHeight.
export function CustomEventSlot({ event }: EventSlotContext) {
	const { eventHeight } = useContext(CustomSlotDataContext)
	return <CustomEvent event={event} eventHeight={eventHeight} />
}

// A component (not part of renderEvent itself) so it can read the calendar's
// `t` for the all-day label.
function CustomEvent({
	event,
	eventHeight,
}: {
	event: CalendarEvent
	eventHeight: number
}) {
	const { t, timezone } = useIlamyCalendarContext()
	const isCompact = eventHeight <= 24
	const isLarge = eventHeight >= 36
	const titleSize = isLarge ? 'text-xs' : 'text-[10px]'
	const timeSize = isLarge ? 'text-[10px]' : 'text-[8px]'
	const timeRange = `${formatTime(event.start, undefined, timezone)} - ${formatTime(event.end, undefined, timezone)}`
	const timeLabel = event.allDay ? t('allDay') : timeRange

	// Deliberately unlike the built-in bar (black, dashed, uppercase) so a glance
	// shows whether a view draws through the custom renderer.
	return (
		<div className="w-full h-full overflow-clip rounded-md border-2 border-dashed border-yellow-400 bg-black px-2 py-1 text-yellow-300">
			<p
				className={cn(
					'font-mono font-bold uppercase tracking-wider truncate leading-tight',
					titleSize
				)}
			>
				★ {event.title}
			</p>
			{!isCompact && (
				<p className={cn('truncate opacity-80 leading-tight', timeSize)}>
					{timeLabel}
				</p>
			)}
		</div>
	)
}

// Custom resource slot — counts the events on each resource.
export function CustomResourceSlot({ resource }: ResourceSlotContext) {
	const { resourceEvents } = useContext(CustomSlotDataContext)
	return (
		<CustomResourceContent
			resource={resource}
			resourceEvents={resourceEvents}
		/>
	)
}

function CustomResourceContent({
	resource,
	resourceEvents,
}: {
	resource: Resource
	resourceEvents: CalendarEvent[]
}) {
	const { recurringCount, totalCount } = countResourceEvents(
		resourceEvents,
		resource.id
	)

	return (
		<div className="flex items-center justify-between p-2 h-full">
			<div className="flex flex-col">
				<span
					className="font-semibold text-sm"
					style={{ color: resource.color }}
				>
					{resource.title}
				</span>
				<span className="text-xs text-muted-foreground">
					{totalCount} {totalCount === 1 ? 'event' : 'events'}
					{recurringCount > 0 && (
						<span className="ml-1">({recurringCount} recurring)</span>
					)}
				</span>
			</div>
			<div
				className="w-2 h-2 rounded-full"
				style={{ backgroundColor: resource.color }}
			/>
		</div>
	)
}

// Custom current time indicator slot.
// Branches on `axis` across vertical day/week grids and horizontal resource grids.
export function CustomCurrentTimeIndicatorSlot({
	currentTime,
	resource,
	view,
	axis,
}: CurrentTimeIndicatorSlotContext) {
	// In resource day view, ONLY show the badge for the first resource to avoid
	// cluttering the indicator with multiple identical time badges per row/column.
	const isPrimaryResource = !resource || resource.id === 'room-a'
	const showBadge = view === 'day' ? isPrimaryResource : true
	const badgeLabel = formatTime(currentTime)

	if (axis === 'horizontal') {
		return (
			<div className="relative h-full w-0.5 pointer-events-none flex flex-col items-center">
				{showBadge && (
					<div className="absolute top-0 left-1/2 -translate-x-1/2 bg-red-500 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded-b-md font-medium shadow-sm whitespace-nowrap z-10">
						{badgeLabel}
					</div>
				)}
				{/* Red line extends across the full row height */}
				<div className="flex-1 w-0.5 bg-red-500" />
			</div>
		)
	}

	return (
		<div className="relative w-full h-0.5 pointer-events-none flex items-center">
			{showBadge && (
				<div className="absolute left-0 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded-r-md font-medium shadow-sm whitespace-nowrap z-10">
					{badgeLabel}
				</div>
			)}
			{/* Red line extends across all columns */}
			<div className="flex-1 h-0.5 bg-red-500" />
		</div>
	)
}

// Custom hour slot — stacks the hour number above its AM/PM marker.
export function CustomHourSlot({ date }: HourSlotContext) {
	const hour24 = parseIsoHour(date)
	const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12
	const period = hour24 < 12 ? 'AM' : 'PM'
	return (
		<div className="flex flex-col items-center leading-tight">
			<span className="font-bold text-sm">{hour12}</span>
			<span className="text-[10px] opacity-60 uppercase font-medium">
				{period}
			</span>
		</div>
	)
}

// Custom calendar header — reads live state from context via slots.header.
export function CustomCalendarHeader(_ctx: HeaderSlotContext) {
	const {
		currentDate,
		timezone,
		view,
		setView,
		nextPeriod,
		prevPeriod,
		today,
		getViews,
		hasResourceAxis,
		openEventForm,
		t,
	} = useIlamyCalendarContext()
	// The views the default header offers: resource calendars drop the ones
	// that do not support resources (year, agenda).
	const views = getViews().filter(
		(v) => !hasResourceAxis || v.supportsResources
	)
	const formattedMonth = new Intl.DateTimeFormat(undefined, {
		timeZone: timezone,
		month: 'long',
		year: 'numeric',
	}).format(new Date(currentDate))
	return (
		<div className="w-full flex flex-wrap items-center justify-between gap-2 border-b border-border p-3">
			<div className="flex items-center gap-1.5">
				<Button onClick={prevPeriod} size="sm" variant="outline">
					‹
				</Button>
				<Button onClick={today} size="sm" variant="outline">
					{t('today')}
				</Button>
				<Button onClick={nextPeriod} size="sm" variant="outline">
					›
				</Button>
				<span className="ml-2 text-base font-semibold text-amber-500">
					{formattedMonth}
				</span>
			</div>
			<div className="flex flex-wrap items-center gap-1.5">
				{views.map((item) => (
					<Button
						key={item.name}
						onClick={() => setView(item.name)}
						size="sm"
						variant={view === item.name ? 'default' : 'outline'}
					>
						{t(item.label ?? item.name)}
					</Button>
				))}
				<Button onClick={() => openEventForm()} size="sm" variant="outline">
					{t('new')}
				</Button>
			</div>
		</div>
	)
}

// Custom event form — a bespoke modal passed via slots.eventForm.
export function CustomEventForm({
	open,
	event,
	initialStart,
	initialEnd,
	initialAllDay,
	initialResourceId,
	onAdd,
	onUpdate,
	onDelete,
	onClose,
}: EventFormSlotContext) {
	const { timezone } = useIlamyCalendarContext()
	const [title, setTitle] = useState(event?.title || '')

	useEffect(() => {
		setTitle(event?.title || '')
	}, [event])

	useEffect(() => {
		if (!open) return
		const onKeyDown = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.stopPropagation()
				onClose()
			}
		}
		window.addEventListener('keydown', onKeyDown, true)
		return () => window.removeEventListener('keydown', onKeyDown, true)
	}, [open, onClose])

	if (!open) {
		return null
	}

	const handleSubmit = (submitEvt: React.FormEvent) => {
		submitEvt.preventDefault()
		const tz = timezone ?? 'UTC'
		const startZoned = now(tz)
		const defaultStart = initialStart || toOffsetIso(startZoned)
		const defaultEnd = initialEnd || toOffsetIso(add(startZoned, 1, 'hour'))
		if (event?.id) {
			onUpdate(event.id, { ...event, title: title || 'New Event' })
		} else {
			onAdd({
				id: `event-${Date.now()}`,
				title: title || 'New Event',
				start: defaultStart,
				end: defaultEnd,
				allDay: initialAllDay,
				resourceId: initialResourceId,
			})
		}
		onClose()
	}

	return (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
			<div
				aria-modal="true"
				className="bg-background border border-border rounded-lg p-6 w-full max-w-md shadow-lg"
				role="dialog"
			>
				<h3 className="text-lg font-semibold mb-4 text-amber-500">
					Custom Event Form
				</h3>
				<p className="text-xs text-muted-foreground mb-4">
					This is a custom form rendered via slots.eventForm
				</p>
				<form className="space-y-4" onSubmit={handleSubmit}>
					<div>
						<label
							className="block text-sm font-medium mb-1"
							htmlFor="playground-event-form-title"
						>
							Event Title
						</label>
						<input
							className="w-full px-3 py-2 border border-border rounded-md bg-background"
							id="playground-event-form-title"
							onChange={(e) => setTitle(e.target.value)}
							placeholder="Enter event title"
							type="text"
							value={title}
						/>
					</div>
					<div className="flex gap-2 justify-end">
						{event?.id && onDelete && (
							<Button
								onClick={() => {
									onDelete(event.id)
									onClose()
								}}
								size="sm"
								type="button"
								variant="destructive"
							>
								Delete
							</Button>
						)}
						<Button onClick={onClose} size="sm" type="button" variant="outline">
							Cancel
						</Button>
						<Button size="sm" type="submit">
							{event?.id ? 'Update' : 'Create'}
						</Button>
					</div>
				</form>
			</div>
		</div>
	)
}
