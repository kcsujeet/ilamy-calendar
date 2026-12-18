import { createSignal, For, Match, Switch } from 'solid-js'
import { PlainCssCalendar } from './components/plain-css/plain-css-calendar'
import { TailwindCustomSlotsCalendar } from './components/tailwind-custom-slots/tailwind-custom-slots-calendar'
import { UnstyledCalendar } from './components/unstyled/unstyled-calendar'

const TABS = [
	{ id: 'plain-css', label: 'Plain CSS' },
	{ id: 'unstyled', label: 'Unstyled' },
	{ id: 'tailwind-custom-slots', label: 'Tailwind + Custom Slots' },
] as const

export function App() {
	const [activeId, setActiveId] =
		createSignal<(typeof TABS)[number]['id']>('plain-css')

	return (
		<main class="mx-auto min-h-screen max-w-6xl bg-background p-6 text-foreground">
			<h1 class="mb-2 text-2xl font-bold">@ilamy/calendar — Solid 2.0 + Vite</h1>
			<p class="mb-4 text-sm text-muted-foreground">
				Switch tabs to inspect Plain CSS, Unstyled, and Tailwind + Custom Slots
				examples.
			</p>
			<div class="mb-6 flex flex-wrap gap-2">
				<For each={TABS}>
					{(tab) => (
						<button
							class={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
								tab.id === activeId()
									? 'border-foreground bg-foreground text-background'
									: 'border-border bg-background text-foreground hover:bg-muted'
							}`}
							data-testid={`example-tab-${tab.id}`}
							onClick={() => setActiveId(tab.id)}
							type="button"
						>
							{tab.label}
						</button>
					)}
				</For>
			</div>
			<Switch>
				<Match when={activeId() === 'plain-css'}>
					<PlainCssCalendar />
				</Match>
				<Match when={activeId() === 'unstyled'}>
					<UnstyledCalendar />
				</Match>
				<Match when={activeId() === 'tailwind-custom-slots'}>
					<TailwindCustomSlotsCalendar />
				</Match>
			</Switch>
		</main>
	)
}
