import { Component, signal } from '@angular/core'
import { PlainCssCalendarComponent } from './components/plain-css/plain-css-calendar.component'
import { TailwindCustomSlotsCalendarComponent } from './components/tailwind-custom-slots/tailwind-custom-slots-calendar.component'
import { UnstyledCalendarComponent } from './components/unstyled/unstyled-calendar.component'

const TABS = [
	{ id: 'plain-css', label: 'Plain CSS' },
	{ id: 'unstyled', label: 'Unstyled' },
	{ id: 'tailwind-custom-slots', label: 'Tailwind + Custom Slots' },
] as const

@Component({
	selector: 'app-root',
	standalone: true,
	imports: [
		PlainCssCalendarComponent,
		UnstyledCalendarComponent,
		TailwindCustomSlotsCalendarComponent,
	],
	template: `
		<main class="mx-auto min-h-screen max-w-6xl bg-background p-6 text-foreground">
			<h1 class="mb-2 text-2xl font-bold">@ilamy/calendar — Angular 22 Standalone</h1>
			<p class="mb-4 text-sm text-muted-foreground">
				Switch tabs to inspect Plain CSS, Unstyled, and Tailwind + Custom Slots examples.
			</p>
			<div class="mb-6 flex flex-wrap gap-2">
				@for (tab of tabs; track tab.id) {
					<button
						[class]="
							'rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ' +
							(tab.id === activeId()
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-foreground hover:bg-muted')
						"
						[attr.data-testid]="'example-tab-' + tab.id"
						(click)="activeId.set(tab.id)"
						type="button"
					>
						{{ tab.label }}
					</button>
				}
			</div>

			@switch (activeId()) {
				@case ('plain-css') {
					<app-plain-css-calendar />
				}
				@case ('unstyled') {
					<app-unstyled-calendar />
				}
				@case ('tailwind-custom-slots') {
					<app-tailwind-custom-slots-calendar />
				}
			}
		</main>
	`,
})
export class AppComponent {
	readonly tabs = TABS
	readonly activeId = signal<(typeof TABS)[number]['id']>('plain-css')
}
