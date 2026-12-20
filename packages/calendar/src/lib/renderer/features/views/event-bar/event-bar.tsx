/** @jsxImportSource preact */
import { useMemo } from 'preact/hooks'
import type {
	EventResizeEdges,
	EventSegment,
	EventSlotContext,
	HeadlessCalendarController,
} from '@/'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { handleCalendarEventClick } from '@/lib/renderer/utils/constraints.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { EventBarContent, EventResizeHandles } from './event-bar-parts'
import { buildEventBarDivProps, computeBarSlotProps } from './event-bar.utils'

interface EventBarProps {
	event: DomCalendarEvent
	axis: 'horizontal' | 'vertical'
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	segment?: EventSegment
	segStart?: string
	segEnd?: string
	disableResize?: boolean
	compact?: boolean
	staticPill?: boolean
	isPreview?: boolean
	dataLeft?: number
	dataWidth?: number
	onPillClick?: () => void
	style?: Record<string, string | number | undefined>
}

export const EventBar = ({
	event,
	axis,
	segment,
	segStart,
	segEnd,
	disableResize = false,
	compact = false,
	staticPill = false,
	isPreview = false,
	dataLeft,
	dataWidth,
	style,
	controller,
	options,
	actions,
	formatters,
	onPillClick,
}: EventBarProps) => {
	const state = controller.getState()
	const timeFormat = options.timeFormat ?? '12-hour'
	const segmentValue = useMemo<EventSegment>(
		() => segment ?? { isStart: true, isEnd: true },
		[segment]
	)
	const {
		surface,
		className,
		style: barStyle,
	} = computeBarSlotProps(event, options, actions.ownerState, style)

	const openFromKeyboard = useMemo(
		() => () => {
			if (onPillClick) {
				onPillClick()
				return
			}
			handleCalendarEventClick(options, actions, event)
		},
		[onPillClick, options, event, actions]
	)

	const slotContext = useMemo<EventSlotContext>(
		() => ({
			event,
			segment: segmentValue,
			view: state.view,
			timezone: state.timezone,
			timeFormat,
			isSelected: false,
			onClick: openFromKeyboard,
		}),
		[
			event,
			segmentValue,
			state.view,
			state.timezone,
			timeFormat,
			openFromKeyboard,
		]
	)

	const interaction = actions.pluginRuntime.getInteraction()
	const hasInteraction = Boolean(interaction)
	const draggable = Boolean(interaction?.canDragEvent(event))
	const canResize = !disableResize && !staticPill && !isPreview && interaction
	let resizeEdges: EventResizeEdges = { start: false, end: false }
	if (canResize) resizeEdges = interaction.getResizeEdges(event)

	const divProps = buildEventBarDivProps({
		event,
		axis,
		segStart,
		segEnd,
		compact,
		staticPill,
		isPreview,
		hasInteraction,
		draggable,
		segmentValue,
		surface,
		className,
		barStyle,
		dataLeft,
		dataWidth,
		openFromKeyboard,
	})

	return (
		<div {...divProps}>
			<EventBarContent
				axis={axis}
				event={event}
				isPreview={Boolean(isPreview)}
				options={options}
				segment={segmentValue}
				slotContext={slotContext}
				timeLabel={formatters.formatEventTime(event)}
			/>
			<EventResizeHandles
				axis={axis}
				eventId={event.id}
				options={options}
				ownerState={actions.ownerState}
				resizeEdges={resizeEdges}
				segment={segmentValue}
			/>
		</div>
	)
}
