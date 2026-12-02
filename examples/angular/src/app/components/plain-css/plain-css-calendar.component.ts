import {
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	computed,
	signal,
	ViewEncapsulation,
} from '@angular/core'
import { registerIlamyCalendarElement } from '@ilamy/calendar/angular'
import { calendarPlugins, sampleEvents } from '../sample-data'

registerIlamyCalendarElement()

@Component({
	selector: 'app-plain-css-calendar',
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	styleUrl: './plain-css-calendar.component.css',
	encapsulation: ViewEncapsulation.None,
	template: `
		<div class="plain-css-section">
			<div class="plain-css-toolbar">
				<p class="plain-css-description">
					Uses <code>@ilamy/calendar/angular</code> (<code>&lt;ilamy-calendar&gt;</code>) +
					<code>@ilamy/calendar/styles.css</code> (imported once in <code>src/styles.css</code>)
					+ co-located <code>plain-css-calendar.component.css</code> <code>--ilamy-*</code> token
					overrides, with zero Tailwind classes here.
				</p>
				<button
					class="plain-css-toggle"
					(click)="toggleDark()"
					type="button"
				>
					{{ dark() ? 'Light Theme' : 'Dark Theme' }}
				</button>
			</div>
			<div
				class="plain-css-wrapper"
				[attr.data-theme]="dark() ? 'dark' : 'light'"
			>
				<ilamy-calendar
					class="plain-css-mount"
					[options]="calendarOptions()"
					(eventsChange)="onEventsChange($event)"
				></ilamy-calendar>
			</div>
		</div>
	`,
})
export class PlainCssCalendarComponent {
	readonly dark = signal(false)
	readonly calendarOptions = computed(() => ({
		className: 'plain-css-calendar',
		dayMaxEvents: 3,
		editable: true,
		events: sampleEvents,
		nowIndicator: true,
		plugins: calendarPlugins,
	}))

	toggleDark(): void {
		this.dark.update((v) => !v)
	}

	onEventsChange(event: Event): void {
		console.log((event as CustomEvent).detail)
	}
}
