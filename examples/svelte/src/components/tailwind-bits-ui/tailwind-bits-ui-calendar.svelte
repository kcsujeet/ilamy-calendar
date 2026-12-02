<script lang="ts">
	import { ilamyCalendar } from '@ilamy/calendar/svelte'
	import { calendarPlugins, sampleEvents } from '../sample-data'
	import BitsUiEventForm from './event-form.svelte'

	let useCustomSlots = $state(true)
</script>

<div class="space-y-3">
	<div class="flex items-center justify-between gap-4">
		<p class="text-sm text-muted-foreground">
			Auto-bridges Tailwind/shadcn tokens from <code>:root</code> with optional
			<code>bits-ui</code> Dialog in <code>slots.eventForm</code> (toggle off
			to use built-in UI).
		</p>
		<button
			class="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
			data-testid="toggle-custom-slots"
			onclick={() => {
				useCustomSlots = !useCustomSlots
			}}
			type="button"
		>
			Custom Slots: {useCustomSlots ? 'On' : 'Off'}
		</button>
	</div>
	<div class="h-[600px] w-full">
		<div
			class="h-full w-full"
			{@attach ilamyCalendar({
				dayMaxEvents: 3,
				editable: true,
				events: sampleEvents,
				nowIndicator: true,
				plugins: calendarPlugins,
				slots: useCustomSlots ? { eventForm: BitsUiEventForm } : undefined,
				onEventsChange: (change) => console.log(change),
			})}
		></div>
	</div>
</div>
