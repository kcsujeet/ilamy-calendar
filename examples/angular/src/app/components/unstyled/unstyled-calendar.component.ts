import {
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	ViewEncapsulation,
} from '@angular/core'
import { registerIlamyCalendarElement } from '@ilamy/calendar/angular'
import { calendarPlugins, sampleEvents } from '../sample-data'

registerIlamyCalendarElement()

@Component({
	selector: 'app-unstyled-calendar',
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	styleUrl: './unstyled-calendar.component.css',
	encapsulation: ViewEncapsulation.None,
	template: `
		<div class="unstyled-section">
			<p class="unstyled-description">
				Passes <code>unstyled: true</code> to disable all visual theme rules while keeping structural layout &amp; accessibility from <code>base.css</code>.
			</p>
			<div class="unstyled-stage">
				<ilamy-calendar
					class="unstyled-mount"
					[dayMaxEvents]="3"
					[events]="sampleEvents"
					[nowIndicator]="true"
					[plugins]="calendarPlugins"
					[unstyled]="true"
					(eventsChange)="onEventsChange($event)"
				></ilamy-calendar>
			</div>
		</div>
	`,
})
export class UnstyledCalendarComponent {
	readonly sampleEvents = sampleEvents
	readonly calendarPlugins = calendarPlugins

	onEventsChange(event: Event): void {
		console.log((event as CustomEvent).detail)
	}
}
