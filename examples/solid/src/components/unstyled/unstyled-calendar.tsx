import { IlamyCalendar } from '@ilamy/calendar/solid'
import { calendarPlugins, sampleEvents } from '../sample-data'
import './unstyled-calendar.css'

export function UnstyledCalendar() {
	return (
		<div class="unstyled-section">
			<p class="unstyled-description">
				Passes <code>unstyled</code> to disable all visual theme rules while
				keeping structural layout &amp; accessibility from <code>base.css</code>
				.
			</p>
			<div class="unstyled-stage">
				<IlamyCalendar
					dayMaxEvents={3}
					editable
					events={sampleEvents}
					nowIndicator
					onEventsChange={(change) => console.log(change)}
					plugins={calendarPlugins}
					unstyled
				/>
			</div>
		</div>
	)
}
