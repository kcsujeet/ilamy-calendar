/** @jsxImportSource preact */
import { useMemo } from 'preact/hooks'
import type {
	HeadlessCalendarController,
	InteractionPreview,
	PluginViewContext,
} from '@/'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { SlotHost } from '../components/slot-host'
import { MonthView } from '../features/views/month/month-view'
import { TimeGridView } from '../features/views/time-grid/time-grid-view'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '../types/renderer.types'
import type { ScrollRequest } from '@/utils/calendar-utils.types'

export const ActiveCalendarView = ({
	view,
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
	dragPreview,
	scrollRequest,
}: {
	view: string
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
	dragPreview: InteractionPreview | null
	scrollRequest?: ScrollRequest
}) => {
	const state = controller.getState()
	const pluginView = actions.pluginRuntime.getView(view)
	const pluginViewContext = useMemo<PluginViewContext>(
		() => ({
			controller,
			state,
			events: visibleEvents,
			ownerState: actions.ownerState,
			t: actions.t,
			slotProps: options.slotProps,
			dayMaxEvents: options.dayMaxEvents,
			firstDayOfWeek: state.firstDayOfWeek,
			timezone: state.timezone,
			locale: state.locale,
			timeFormat: options.timeFormat,
			nowIndicator: options.nowIndicator,
			disableEventClick: options.disableEventClick,
			unstyled: options.unstyled,
			openEventForm: actions.openEventForm,
			onEventClick: options.onEventClick,
			onCellClick: options.onCellClick,
			onMoreEventsClick: options.onMoreEventsClick,
			eventSlot: options.slots?.event,
			hourSlot: options.slots?.hour,
			currentTimeIndicatorSlot: options.slots?.currentTimeIndicator,
		}),
		[controller, state, visibleEvents, actions, options]
	)

	if (pluginView?.mountView) {
		return (
			<SlotHost
				context={pluginViewContext}
				slot={pluginView.mountView}
				slotKey={pluginView.name}
			/>
		)
	}

	if (view === 'day' || view === 'week') {
		return (
			<TimeGridView
				actions={actions}
				controller={controller}
				dragPreview={dragPreview}
				formatters={formatters}
				mode={view}
				options={options}
				scrollRequest={scrollRequest}
				visibleEvents={visibleEvents}
			/>
		)
	}
	return (
		<MonthView
			actions={actions}
			controller={controller}
			dragPreview={dragPreview}
			formatters={formatters}
			options={options}
			visibleEvents={visibleEvents}
		/>
	)
}
