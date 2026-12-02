'use client'

import { IlamyCalendar } from '@ilamy/calendar/react'
import { useState } from 'react'
import { calendarPlugins, sampleEvents } from '../sample-data'
import { RadixEventForm } from './event-form'
import { RadixHeader } from './header'
import { RadixMoreEventsDialog } from './more-events-dialog'

export function TailwindRadixCalendar() {
	const [useCustomSlots, setUseCustomSlots] = useState(true)

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between gap-4">
				<p className="text-sm text-muted-foreground">
					Auto-bridges Tailwind/shadcn tokens from <code>:root</code> with{' '}
					optional <code>@radix-ui/react-dialog</code> /{' '}
					<code>@radix-ui/react-popover</code> in <code>slots</code> (toggle
					off to use built-in UI).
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
					slots={
						useCustomSlots
							? {
									header: RadixHeader,
									eventForm: RadixEventForm,
									moreEventsDialog: RadixMoreEventsDialog,
								}
							: undefined
					}
				/>
			</div>
		</div>
	)
}
