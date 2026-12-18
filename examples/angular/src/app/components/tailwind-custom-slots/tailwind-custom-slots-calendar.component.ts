import {
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	computed,
	signal,
} from '@angular/core'
import { registerIlamyCalendarElement } from '@ilamy/calendar/angular'
import { calendarPlugins, sampleEvents } from '../sample-data'
import { angularEventFormSlot } from './event-form'

registerIlamyCalendarElement()

@Component({
	selector: 'app-tailwind-custom-slots-calendar',
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	template: `
		<div class="space-y-3">
			<div class="flex items-center justify-between gap-4">
				<p class="text-sm text-muted-foreground">
					Auto-bridges Tailwind/shadcn tokens from <code>:root</code> with optional
					<code>SlotMount</code> in <code>slots.eventForm</code> (toggle off to use
					built-in UI).
				</p>
				<button
					class="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
					data-testid="toggle-custom-slots"
					(click)="toggleCustomSlots()"
					type="button"
				>
					Custom Slots: {{ useCustomSlots() ? 'On' : 'Off' }}
				</button>
			</div>
			<div class="h-[600px] w-full">
				<ilamy-calendar
					class="block h-full w-full"
					[dayMaxEvents]="3"
					[events]="sampleEvents"
					[nowIndicator]="true"
					[plugins]="calendarPlugins"
					[slots]="customSlots()"
					(eventsChange)="onEventsChange($event)"
				></ilamy-calendar>
			</div>
		</div>
	`,
})
export class TailwindCustomSlotsCalendarComponent {
	readonly sampleEvents = sampleEvents
	readonly calendarPlugins = calendarPlugins
	readonly useCustomSlots = signal(true)
	readonly customSlots = computed(() =>
		this.useCustomSlots() ? { eventForm: angularEventFormSlot } : undefined
	)

	toggleCustomSlots(): void {
		this.useCustomSlots.update((v) => !v)
	}

	onEventsChange(event: Event): void {
		console.log((event as CustomEvent).detail)
	}
}
