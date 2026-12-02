<script lang="ts">
	import { ilamyCalendar } from '@ilamy/calendar/svelte'
	import { calendarPlugins, sampleEvents } from '../sample-data'
	import './unstyled-calendar.css'
</script>

<div class="unstyled-section">
	<p class="unstyled-description">
		Passes <code>unstyled: true</code> to disable all visual theme rules while keeping structural layout &amp; accessibility from <code>base.css</code>.
	</p>
	<div class="unstyled-stage">
		<div
			class="unstyled-mount"
			{@attach ilamyCalendar({
				dayMaxEvents: 3,
				editable: true,
				events: sampleEvents,
				nowIndicator: true,
				plugins: calendarPlugins,
				unstyled: true,
				onEventsChange: (change) => console.log(change),
			})}
		></div>
	</div>
</div>
