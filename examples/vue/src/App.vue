<script setup lang="ts">
import { computed, ref } from 'vue'
import PlainCssCalendar from './components/plain-css/plain-css-calendar.vue'
import TailwindRekaUiCalendar from './components/tailwind-reka-ui/tailwind-reka-ui-calendar.vue'
import UnstyledCalendar from './components/unstyled/unstyled-calendar.vue'

const TABS = [
	{ id: 'plain-css', label: 'Plain CSS', component: PlainCssCalendar },
	{ id: 'unstyled', label: 'Unstyled', component: UnstyledCalendar },
	{
		id: 'tailwind-reka-ui',
		label: 'Tailwind + Reka UI',
		component: TailwindRekaUiCalendar,
	},
] as const

const activeId = ref<(typeof TABS)[number]['id']>('plain-css')
const active = computed(() => TABS.find((t) => t.id === activeId.value) ?? TABS[0])
</script>

<template>
  <main class="mx-auto min-h-screen max-w-6xl bg-background p-6 text-foreground">
    <h1 class="mb-2 text-2xl font-bold">@ilamy/calendar — Vue 3.5 + Vite</h1>
    <p class="mb-4 text-sm text-muted-foreground">
      Switch tabs to inspect Plain CSS, Unstyled, and Tailwind + Reka UI examples.
    </p>
    <div class="mb-6 flex flex-wrap gap-2">
      <button
        v-for="tab in TABS"
        :key="tab.id"
        :class="[
          'rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
          tab.id === active.id
            ? 'border-foreground bg-foreground text-background'
            : 'border-border bg-background text-foreground hover:bg-muted',
        ]"
        :data-testid="`example-tab-${tab.id}`"
        type="button"
        @click="activeId = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>
    <component :is="active.component" />
  </main>
</template>
