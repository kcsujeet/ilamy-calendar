<script lang="ts">
	import PlainCssCalendar from './components/plain-css/plain-css-calendar.svelte'
	import TailwindBitsUiCalendar from './components/tailwind-bits-ui/tailwind-bits-ui-calendar.svelte'
	import UnstyledCalendar from './components/unstyled/unstyled-calendar.svelte'

	const TABS = [
		{ id: 'plain-css', label: 'Plain CSS', component: PlainCssCalendar },
		{ id: 'unstyled', label: 'Unstyled', component: UnstyledCalendar },
		{ id: 'tailwind-bits-ui', label: 'Tailwind + Bits UI', component: TailwindBitsUiCalendar },
	] as const

	let activeId = $state<(typeof TABS)[number]['id']>('plain-css')
	const active = $derived(TABS.find((t) => t.id === activeId) ?? TABS[0])
</script>

<main class="mx-auto min-h-screen max-w-6xl bg-background p-6 text-foreground">
	<h1 class="mb-2 text-2xl font-bold">@ilamy/calendar — Svelte 5 + Vite</h1>
	<p class="mb-4 text-sm text-muted-foreground">
		Switch tabs to inspect Plain CSS, Unstyled, and Tailwind + Bits UI examples.
	</p>
	<div class="mb-6 flex flex-wrap gap-2">
		{#each TABS as tab}
			<button
				class={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
					tab.id === active.id
						? 'border-foreground bg-foreground text-background'
						: 'border-border bg-background text-foreground hover:bg-muted'
				}`}
				data-testid={`example-tab-${tab.id}`}
				onclick={() => {
					activeId = tab.id
				}}
				type="button"
			>
				{tab.label}
			</button>
		{/each}
	</div>
	<active.component />
</main>
