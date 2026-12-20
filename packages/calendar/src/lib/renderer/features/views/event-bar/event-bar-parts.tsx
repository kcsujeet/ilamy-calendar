/** @jsxImportSource preact */
import type {
	CalendarOwnerState,
	EventResizeEdges,
	EventSegment,
	EventSlotContext,
} from '@/'
import { ResizeHandle } from '@/lib/renderer/components/resize-handle'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'

const ContinuationStripe = ({
	show,
	edge,
}: {
	show: boolean
	edge: 'start' | 'end'
}) =>
	show ? <span data-edge={edge} data-ilamy-part="continuation-stripe" /> : null

const DefaultEventBarLabel = ({
	axis,
	title,
	timeLabel,
	showStartStripe,
	showEndStripe,
	isPreview,
}: {
	axis: 'horizontal' | 'vertical'
	title: string
	timeLabel: string | undefined
	showStartStripe: boolean
	showEndStripe: boolean
	isPreview: boolean
}) => {
	const verticalPreviewTime =
		isPreview && axis === 'vertical' ? timeLabel : undefined
	const inlineTime = isPreview ? undefined : timeLabel
	return (
		<>
			<ContinuationStripe edge="start" show={showStartStripe} />
			<div
				data-has-end-stripe={showEndStripe ? 'true' : undefined}
				data-has-start-stripe={showStartStripe ? 'true' : undefined}
				data-ilamy-part="event-bar-content"
			>
				{verticalPreviewTime && (
					<div data-ilamy-part="event-time">{verticalPreviewTime}</div>
				)}
				<span data-ilamy-part="event-label">
					{inlineTime && <span data-ilamy-part="event-time">{inlineTime}</span>}
					{title}
				</span>
			</div>
			<ContinuationStripe edge="end" show={showEndStripe} />
		</>
	)
}

export const EventBarContent = ({
	event,
	axis,
	timeLabel,
	segment,
	isPreview,
	options,
	slotContext,
}: {
	event: DomCalendarEvent
	axis: 'horizontal' | 'vertical'
	timeLabel: string | undefined
	segment: EventSegment
	isPreview: boolean
	options: DomCalendarOptions
	slotContext: EventSlotContext
}) => {
	if (options.slots?.event) {
		return (
			<SlotHost
				context={slotContext}
				slot={options.slots.event}
				slotKey={rendererKeys.key.eventSlot(
					event.id,
					axis,
					segment.isStart,
					segment.isEnd
				)}
			/>
		)
	}
	const canShowStripes = axis === 'horizontal'
	return (
		<DefaultEventBarLabel
			axis={axis}
			isPreview={isPreview}
			showEndStripe={canShowStripes && !segment.isEnd}
			showStartStripe={canShowStripes && !segment.isStart}
			timeLabel={timeLabel}
			title={event.title}
		/>
	)
}

export const EventResizeHandles = ({
	resizeEdges,
	axis,
	eventId,
	segment,
	options,
	ownerState,
}: {
	resizeEdges: EventResizeEdges
	axis: 'horizontal' | 'vertical'
	eventId: string | number
	segment: EventSegment
	options: DomCalendarOptions
	ownerState: CalendarOwnerState
}) => {
	if (!(resizeEdges.start || resizeEdges.end)) return null
	return (
		<>
			{resizeEdges.start && segment.isStart && (
				<ResizeHandle
					axis={axis}
					edge="start"
					eventId={eventId}
					ownerState={ownerState}
					slotProps={options.slotProps}
				/>
			)}
			{resizeEdges.end && segment.isEnd && (
				<ResizeHandle
					axis={axis}
					edge="end"
					eventId={eventId}
					ownerState={ownerState}
					slotProps={options.slotProps}
				/>
			)}
		</>
	)
}
