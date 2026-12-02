import { IlamyCalendar } from '@ilamy/calendar/solid'
import { createSignal } from 'solid-js'
import './plain-css-calendar.css'
import { calendarPlugins, sampleEvents } from '../sample-data'

export function PlainCssCalendar() {
	const [dark, setDark] = createSignal(false)

	return (
		<div class="plain-css-section">
			<div class="plain-css-toolbar">
				<p class="plain-css-description">
					Uses <code>@ilamy/calendar/solid</code> +{' '}
					<code>@ilamy/calendar/styles.css</code> (imported once in{' '}
					<code>src/styles.css</code>) + co-located{' '}
					<code>plain-css-calendar.css</code> <code>--ilamy-*</code> token
					overrides, with zero Tailwind classes here.
				</p>
				<button
					class="plain-css-toggle"
					onClick={() => setDark((prev) => !prev)}
					type="button"
				>
					{dark() ? 'Light Theme' : 'Dark Theme'}
				</button>
			</div>
			<div
				class="plain-css-wrapper"
				data-theme={dark() ? 'dark' : 'light'}
			>
				<IlamyCalendar
					className="plain-css-calendar"
					dayMaxEvents={3}
					editable
					events={sampleEvents}
					nowIndicator
					onEventsChange={(change) => console.log(change)}
					plugins={calendarPlugins}
				/>
			</div>
		</div>
	)
}
