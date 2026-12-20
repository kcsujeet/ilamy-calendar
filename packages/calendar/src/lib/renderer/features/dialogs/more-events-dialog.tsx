/** @jsxImportSource preact */
import { useMemo } from 'preact/hooks'
import type {
	HeadlessCalendarController,
	IsoDateString,
	MoreEventsDialogSlotContext,
} from '@/index'
import { DialogShell } from '@/lib/renderer/components/dialog-shell'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import type { CalendarFormatters } from '@/utils/date-time-formatters.utils'
import { handleCalendarEventClick } from '@/lib/renderer/utils/constraints.utils'
import { rendererKeys } from '@/lib/renderer/utils/keys.utils'
import { EventBar } from '../views/event-bar'

export interface MoreEventsDialogState {
	open: boolean
	dateIso: IsoDateString
	title: string
	events: DomCalendarEvent[]
}

interface MoreEventsDialogProps {
	state: MoreEventsDialogState
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	onClose: () => void
}

export const MoreEventsDialog = ({
	state,
	controller,
	options,
	actions,
	formatters,
	onClose,
}: MoreEventsDialogProps) => {
	const slotContext = useMemo<MoreEventsDialogSlotContext>(
		() => ({
			open: state.open,
			date: state.dateIso,
			title: state.title,
			events: state.events,
			onEventClick: (evt) => {
				handleCalendarEventClick(options, actions, evt as DomCalendarEvent)
			},
			onClose,
			t: actions.t,
		}),
		[state, options, actions, onClose]
	)

	if (options.slots?.moreEventsDialog) {
		return (
			<SlotHost
				context={slotContext}
				slot={options.slots.moreEventsDialog}
				slotKey="moreEventsDialog"
			/>
		)
	}

	if (!state.open) return null

	return (
		<DialogShell
			maxWidth="440px"
			onClose={onClose}
			open={state.open}
			testId="dom-overflow-dialog"
			title={state.title}
		>
			<div data-ilamy-part="overflow-list">
				{state.events.map((event) => (
					<div
						key={rendererKeys.key.dialogEvent(event.id, event.start)}
						style={{ height: `${options.eventHeight ?? 24}px` }}
					>
						<EventBar
							actions={actions}
							axis="horizontal"
							compact
							controller={controller}
							event={event}
							formatters={formatters}
							onPillClick={() => {
								handleCalendarEventClick(options, actions, event)
							}}
							options={options}
							staticPill
						/>
					</div>
				))}
			</div>
		</DialogShell>
	)
}
