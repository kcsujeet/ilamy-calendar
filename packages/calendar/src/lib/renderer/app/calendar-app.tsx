/** @jsxImportSource preact */
import type { CalendarAppProps } from '@/lib/renderer/types/renderer-ui.types'
import { useRef } from 'preact/hooks'
import { FloatingScrollbars } from '../components/floating-scrollbars'
import { EventFormDialog } from '../features/dialogs/event-form/event-form-dialog'
import { MoreEventsDialog } from '../features/dialogs/more-events-dialog'
import { RecurrenceScopeDialog } from '../features/dialogs/recurrence-scope-dialog'
import { CalendarHeader } from '../features/header/calendar-header'
import { buildSlotProps } from '../utils/slot-props.utils'
import { ActiveCalendarView } from './active-calendar-view'
import { useCalendarRuntime } from './use-calendar-runtime'

export const CalendarApp = (props: CalendarAppProps) => {
	const rootRef = useRef<HTMLDivElement>(null)
	const gridRef = useRef<HTMLDivElement>(null)
	const {
		state,
		ownerState,
		actions,
		formatters,
		visibleEvents,
		dragPreview,
		liveAnnouncement,
	} = useCalendarRuntime(props, rootRef)
	const rootSlot = buildSlotProps(
		props.options.slotProps,
		'root',
		ownerState,
		props.options.className
	)
	const gridSlot = buildSlotProps(props.options.slotProps, 'grid', ownerState)

	return (
		<div
			className={rootSlot.className}
			data-ilamy-root=""
			data-ilamy-slot="root"
			data-slot="root"
			data-testid="ilamy-calendar"
			data-theme={props.options.theme}
			data-unstyled={props.options.unstyled ? 'true' : undefined}
			ref={rootRef}
			style={rootSlot.style}
		>
			<div
				aria-atomic="true"
				aria-live="polite"
				data-ilamy-sr-only=""
				data-testid="calendar-live-region"
			>
				{liveAnnouncement}
			</div>

			<CalendarHeader
				actions={actions}
				controller={props.controller}
				formatters={formatters}
				options={props.options}
			/>

			<div
				className={gridSlot.className}
				data-calendar-viewport="true"
				data-ilamy-slot="grid"
				data-testid="calendar-body"
				ref={gridRef}
				style={gridSlot.style}
			>
				<ActiveCalendarView
					actions={actions}
					controller={props.controller}
					dragPreview={dragPreview}
					formatters={formatters}
					options={props.options}
					scrollRequest={props.scrollRequest}
					view={state.view}
					visibleEvents={visibleEvents}
				/>
				<FloatingScrollbars
					containerRef={gridRef}
					watchKey={`${state.view}:${state.currentDate}:${ownerState.hasResourceAxis}:${ownerState.orientation}:${props.options.weekViewGranularity ?? ''}`}
				/>
			</div>

			<EventFormDialog
				actions={actions}
				controller={props.controller}
				onClose={props.onCloseEventDialog}
				onRequestScope={props.onRequestScope}
				options={props.options}
				state={props.eventDialog}
			/>

			<MoreEventsDialog
				actions={actions}
				controller={props.controller}
				formatters={formatters}
				onClose={props.onCloseMoreDialog}
				options={props.options}
				state={props.moreDialog}
			/>

			<RecurrenceScopeDialog
				actions={actions}
				onCancel={props.onCloseScope}
				options={props.options}
				state={props.scopeDialog}
			/>
		</div>
	)
}
