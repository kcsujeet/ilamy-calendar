import { IlamyCalendar } from '@ilamy/calendar/solid'
import { createSignal } from 'solid-js'
import { calendarPlugins, sampleEvents } from '../sample-data'
import { SolidEventChip } from './event-chip'
import { SolidEventFormModal } from './event-form'

export function TailwindCustomSlotsCalendar() {
	const [useCustomSlots, setUseCustomSlots] = createSignal(true)

	return (
		<div class="space-y-3">
			<div class="flex items-center justify-between gap-4">
				<p class="text-sm text-muted-foreground">
					Auto-bridges Tailwind/shadcn tokens from <code>:root</code> with
					optional Solid 2.0 <code>slots.event</code> /{' '}
					<code>slots.eventForm</code> (toggle off to use built-in UI).
				</p>
				<button
					class="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
					data-testid="toggle-custom-slots"
					onClick={() => setUseCustomSlots((prev) => !prev)}
					type="button"
				>
					Custom Slots: {useCustomSlots() ? 'On' : 'Off'}
				</button>
			</div>
			<div class="h-[600px] w-full">
				<IlamyCalendar
					dayMaxEvents={3}
					editable
					events={sampleEvents}
					nowIndicator
					onEventsChange={(change) => console.log(change)}
					plugins={calendarPlugins}
					slots={
						useCustomSlots()
							? {
									event: SolidEventChip,
									eventForm: SolidEventFormModal,
								}
							: undefined
					}
				/>
			</div>
		</div>
	)
}
