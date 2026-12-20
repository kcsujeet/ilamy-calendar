import { TAILWIND_SLOT_DECL } from '../constants/code-snippet.constants'
import type {
	FrameworkId,
	PlaygroundSettings,
} from '@/types/settings-form.types'
import {
	buildPluginImportsAndList,
	collectLines,
	cssImportPath,
	formatBusinessHoursLiteral,
	generateReactSnippet,
	resolveMode,
	STYLEX_SLOT_DECL,
} from './react-code-snippet.utils'

const buildCssDecl = (
	values: PlaygroundSettings,
	declPrefix: string
): string => {
	if (values.cssMode === 'stylex') {
		return `\n${declPrefix}${STYLEX_SLOT_DECL(resolveMode(values.themeMode))}`
	}
	if (values.cssMode === 'tailwind') {
		return `\n${declPrefix}${TAILWIND_SLOT_DECL}`
	}
	return ''
}

const buildDomOptionEntries = (
	values: PlaygroundSettings,
	pluginCalls: string[]
): string[] => {
	const bh = values.enableBusinessHours
	const isUnstyled =
		values.cssMode === 'unstyled' || values.cssMode === 'tailwind'

	return collectLines([
		[values.cssMode === 'stylex', 'slotProps: stylexSlotProps'],
		[values.cssMode === 'tailwind', 'slotProps: tailwindSlotProps'],
		[
			values.cssMode === 'unstyled' && values.useCustomSlotProps,
			'slotProps: customSlotProps',
		],
		[isUnstyled, 'unstyled: true'],
		[true, 'events'],
		[values.calendarType === 'resource', 'resources'],
		[pluginCalls.length > 0, `plugins: [${pluginCalls.join(', ')}]`],
		[values.initialView !== 'month', `initialView: '${values.initialView}'`],
		[Boolean(values.timezone), `timezone: '${values.timezone}'`],
		[values.nowIndicator, 'nowIndicator: true'],
		[bh, `businessHours: [${formatBusinessHoursLiteral(values)}]`],
		[bh && values.disableNonBusinessHours, 'disableNonBusinessHours: true'],
	])
}

const resolveSlotPropsBinding = (
	values: PlaygroundSettings,
	stylexBinding: string,
	tailwindBinding: string,
	customBinding = ''
): string => {
	if (values.cssMode === 'stylex') return stylexBinding
	if (values.cssMode === 'tailwind') return tailwindBinding
	if (values.cssMode === 'unstyled' && values.useCustomSlotProps) {
		return customBinding
	}
	return ''
}

const generateVueSnippet = (values: PlaygroundSettings): string => {
	const cssDecl = buildCssDecl(values, 'const ')
	const pluginMeta = buildPluginImportsAndList(values)
	const pluginImportLines = pluginMeta.imports.join('\n')
	const isUnstyled =
		values.cssMode === 'unstyled' || values.cssMode === 'tailwind'
	const slotPropsAttr = resolveSlotPropsBinding(
		values,
		':slot-props="stylexSlotProps"',
		':slot-props="tailwindSlotProps"'
	)

	const attrs = collectLines([
		[true, ':events="events"'],
		[values.calendarType === 'resource', ':resources="resources"'],
		[pluginMeta.calls.length > 0, ':plugins="plugins"'],
		[Boolean(slotPropsAttr), slotPropsAttr],
		[isUnstyled, 'unstyled'],
		[values.initialView !== 'month', `initial-view="${values.initialView}"`],
		[Boolean(values.timezone), `timezone="${values.timezone}"`],
		[values.nowIndicator, 'now-indicator'],
		[true, '@events-change="handleEventsChange"'],
	])

	let pluginsDecl = ''
	if (pluginMeta.calls.length > 0) {
		pluginsDecl = `\nconst plugins = [${pluginMeta.calls.join(', ')}]`
	}
	const importSuffix = pluginImportLines ? `\n${pluginImportLines}` : ''

	return `<script setup lang="ts">
${cssImportPath(values.cssMode)}
import { IlamyCalendar } from '@ilamy/calendar/vue'${importSuffix}
import { ref } from 'vue'${cssDecl}${pluginsDecl}

const events = ref(initialEvents)
const handleEventsChange = (change) => console.log(change)
</script>

<template>
  <IlamyCalendar
    ${attrs.join('\n    ')}
  />
</template>`
}

const generateSvelteSnippet = (values: PlaygroundSettings): string => {
	const cssDecl = buildCssDecl(values, '  const ')
	const pluginMeta = buildPluginImportsAndList(values)
	const pluginImports = pluginMeta.imports.map((line) => `  ${line}`).join('\n')
	const importSuffix = pluginImports ? `\n${pluginImports}` : ''
	const opts = buildDomOptionEntries(values, pluginMeta.calls)
		.map((line) => `    ${line},`)
		.join('\n')

	return `<script lang="ts">
  ${cssImportPath(values.cssMode)}
  import { ilamyCalendar } from '@ilamy/calendar/svelte'${importSuffix}${cssDecl}

  let events = $state(initialEvents)
</script>

<div
  class="h-[600px]"
  {@attach ilamyCalendar({
${opts}
    onEventsChange: (change) => console.log(change),
  })}
/>`
}

const generateSolidSnippet = (values: PlaygroundSettings): string => {
	const cssDecl = buildCssDecl(values, '  const ')
	const pluginMeta = buildPluginImportsAndList(values)
	const pluginImportLines = pluginMeta.imports.join('\n')
	const importSuffix = pluginImportLines ? `\n${pluginImportLines}` : ''
	const isUnstyled =
		values.cssMode === 'unstyled' || values.cssMode === 'tailwind'
	const slotPropsProp = resolveSlotPropsBinding(
		values,
		'slotProps={stylexSlotProps}',
		'slotProps={tailwindSlotProps}'
	)

	const props = collectLines([
		[Boolean(slotPropsProp), slotPropsProp],
		[isUnstyled, 'unstyled'],
		[true, 'events={events()}'],
		[values.calendarType === 'resource', 'resources={resources}'],
		[pluginMeta.calls.length > 0, `plugins={[${pluginMeta.calls.join(', ')}]}`],
		[values.initialView !== 'month', `initialView="${values.initialView}"`],
		[Boolean(values.timezone), `timezone="${values.timezone}"`],
		[values.nowIndicator, 'nowIndicator'],
		[true, 'onEventsChange={(change) => console.log(change)}'],
	])

	return `${cssImportPath(values.cssMode)}
import { createSignal } from 'solid-js'
import { IlamyCalendar } from '@ilamy/calendar/solid'${importSuffix}

export function CalendarDemo() {
  const [events] = createSignal(initialEvents)${cssDecl}

  return (
    <IlamyCalendar
      ${props.join('\n      ')}
    />
  )
}`
}

const generateAngularSnippet = (values: PlaygroundSettings): string => {
	const cssDecl = buildCssDecl(values, '  readonly ')
	const pluginMeta = buildPluginImportsAndList(values)
	const pluginImportLines = pluginMeta.imports.join('\n')
	const importSuffix = pluginImportLines ? `\n${pluginImportLines}` : ''
	const isUnstyled =
		values.cssMode === 'unstyled' || values.cssMode === 'tailwind'
	const slotPropsBinding = resolveSlotPropsBinding(
		values,
		'[slotProps]="stylexSlotProps"',
		'[slotProps]="tailwindSlotProps"',
		'[slotProps]="customSlotProps"'
	)
	const attrs = collectLines([
		[true, '[events]="events()"'],
		[values.calendarType === 'resource', '[resources]="resources"'],
		[pluginMeta.calls.length > 0, '[plugins]="plugins"'],
		[Boolean(slotPropsBinding), slotPropsBinding],
		[isUnstyled, '[unstyled]="true"'],
		[values.initialView !== 'month', `initialView="${values.initialView}"`],
		[Boolean(values.timezone), `timezone="${values.timezone}"`],
		[values.nowIndicator, '[nowIndicator]="true"'],
		[
			values.enableBusinessHours && values.disableNonBusinessHours,
			'[disableNonBusinessHours]="true"',
		],
		[true, '(eventsChange)="onEventsChange($event)"'],
	])
	let pluginsDecl = ''
	if (pluginMeta.calls.length > 0) {
		pluginsDecl = `\n  readonly plugins = [${pluginMeta.calls.join(', ')}]`
	}

	return `${cssImportPath(values.cssMode)}
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core'
import { registerIlamyCalendarElement } from '@ilamy/calendar/angular'${importSuffix}

registerIlamyCalendarElement()

@Component({
  selector: 'app-calendar-demo',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ilamy-calendar
      class="block h-[600px]"
      ${attrs.join('\n      ')}
    ></ilamy-calendar>
  \`,
})
export class CalendarDemoComponent {
  readonly events = signal(initialEvents)${cssDecl}${pluginsDecl}

  onEventsChange(event: Event) {
    console.log((event as CustomEvent).detail)
  }
}`
}

const SNIPPET_GENERATORS: Record<
	FrameworkId,
	(values: PlaygroundSettings) => string
> = {
	react: generateReactSnippet,
	vue: generateVueSnippet,
	svelte: generateSvelteSnippet,
	solid: generateSolidSnippet,
	angular: generateAngularSnippet,
}

/** Generates a clean, copyable snippet matching the active framework & 3-axis playground settings. */
export function generateCodeSnippet(values: PlaygroundSettings): string {
	return SNIPPET_GENERATORS[values.framework](values)
}
