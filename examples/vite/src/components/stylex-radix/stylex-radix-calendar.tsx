import { IlamyCalendar } from '@ilamy/calendar/react'
import { useState } from 'react'
import { calendarPlugins, sampleEvents } from '../sample-data'
import { StylexRadixEventForm } from './event-form'
import { StylexHeader } from './header'
import { stylexSlotProps } from './styles'

export function StylexRadixCalendar() {
	const [useCustomSlots, setUseCustomSlots] = useState(true)

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between gap-4">
				<p className="text-sm text-muted-foreground">
					Uses <code>@stylexjs/stylex</code> + <code>@stylexjs/unplugin</code>{' '}
					passing <code>stylex.props(...)</code> via <code>slotProps</code>{' '}
					alongside Radix Dialog in <code>slots</code> (toggle off to use
					built-in UI).
				</p>
				<button
					className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
					data-testid="toggle-custom-slots"
					onClick={() => setUseCustomSlots((prev) => !prev)}
					type="button"
				>
					Custom Slots: {useCustomSlots ? 'On' : 'Off'}
				</button>
			</div>
			<div className="h-[600px] w-full">
				<IlamyCalendar
					dayMaxEvents={3}
					editable
					events={sampleEvents}
					nowIndicator
					onEventsChange={(change) => console.log(change)}
					plugins={calendarPlugins}
					slotProps={stylexSlotProps}
					slots={
						useCustomSlots
							? { header: StylexHeader, eventForm: StylexRadixEventForm }
							: undefined
					}
				/>
			</div>
		</div>
	)
}
