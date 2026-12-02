<script lang="ts">
	import { ilamyCalendar } from '@ilamy/calendar/svelte'
	import './plain-css-calendar.css'
	import { calendarPlugins, sampleEvents } from '../sample-data'

	let dark = $state(false)
</script>

<div class="plain-css-section">
	<div class="plain-css-toolbar">
		<p class="plain-css-description">
			Uses <code>@ilamy/calendar/svelte</code> (<code>&#123;@attach ilamyCalendar(...)&#125;</code>)
			+ <code>@ilamy/calendar/styles.css</code> (imported once in <code>src/styles.css</code>)
			+ co-located <code>plain-css-calendar.css</code> <code>--ilamy-*</code> token overrides,
			with zero Tailwind classes here.
		</p>
		<button
			class="plain-css-toggle"
			onclick={() => {
				dark = !dark
			}}
			type="button"
		>
			{dark ? 'Light Theme' : 'Dark Theme'}
		</button>
	</div>
	<div class="plain-css-wrapper" data-theme={dark ? 'dark' : 'light'}>
		<div
			class="plain-css-mount"
			{@attach ilamyCalendar({
				className: 'plain-css-calendar',
				dayMaxEvents: 3,
				editable: true,
				events: sampleEvents,
				nowIndicator: true,
				plugins: calendarPlugins,
				onEventsChange: (change) => console.log(change),
			})}
		></div>
	</div>
</div>
