import { TAILWIND_SLOT_DECL } from '../constants/code-snippet.constants'
import type { PlaygroundSettings } from '@/types/settings-form.types'

type ConditionalLine = [include: boolean, line: string]

export const collectLines = (entries: ConditionalLine[]): string[] =>
	entries.filter(([include]) => include).map(([, line]) => line)

export const resolveMode = (
	themeMode: PlaygroundSettings['themeMode']
): 'dark' | 'light' => (themeMode === 'dark' ? 'dark' : 'light')

export const formatBusinessHoursLiteral = (
	values: PlaygroundSettings
): string =>
	`{ daysOfWeek: ${JSON.stringify(values.businessHoursDays)}, startTime: ${values.businessHoursStart}, endTime: ${values.businessHoursEnd} }`

export const STYLEX_SLOT_DECL = (mode: 'dark' | 'light') => {
	const bg = mode === 'dark' ? '#0f172a' : '#ffffff'
	const primary = mode === 'dark' ? '#3b82f6' : '#2563eb'
	return `stylexSlotProps = { root: { style: { '--ilamy-background': '${bg}', '--ilamy-primary': '${primary}', colorScheme: '${mode}' } } }`
}

export const cssImportPath = (
	cssMode: PlaygroundSettings['cssMode']
): string => {
	if (cssMode === 'unstyled' || cssMode === 'tailwind') {
		return "import '@ilamy/calendar/styles/base.css'"
	}
	return "import '@ilamy/calendar/styles.css'"
}

interface PluginSnippetSpec {
	enabled: (values: PlaygroundSettings) => boolean
	importLine: string
	call: (values: PlaygroundSettings) => string
}

const formatInteractionPluginCall = (values: PlaygroundSettings): string => {
	const entries: string[] = []
	if (!values.draggableEvents) entries.push('draggableEvents: false')
	if (values.resizableEvents !== 'end') {
		entries.push(`resizableEvents: '${values.resizableEvents}'`)
	}
	if (values.dragToCreate) entries.push('dragToCreate: true')
	if (values.snapDuration !== 0) {
		entries.push(`snapDuration: ${values.snapDuration}`)
	}
	if (entries.length === 0) return 'interactionPlugin()'
	return `interactionPlugin({ ${entries.join(', ')} })`
}

const PLUGIN_SNIPPET_SPECS: PluginSnippetSpec[] = [
	{
		enabled: (values) => values.enableRecurrencePlugin,
		importLine:
			"import { recurrencePlugin } from '@ilamy/calendar/plugins/recurrence'",
		call: () => 'recurrencePlugin()',
	},
	{
		enabled: (values) => values.enableInteractionPlugin,
		importLine:
			"import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'",
		call: formatInteractionPluginCall,
	},
	{
		enabled: (values) => values.enableYearPlugin,
		importLine: "import { yearPlugin } from '@ilamy/calendar/plugins/year'",
		call: () => 'yearPlugin()',
	},
	{
		enabled: (values) => values.enableAgendaPlugin,
		importLine: "import { agendaPlugin } from '@ilamy/calendar/plugins/agenda'",
		call: (values) => {
			if (typeof values.agendaWindow === 'number') {
				return `agendaPlugin({ window: ${values.agendaWindow} })`
			}
			return `agendaPlugin({ window: '${values.agendaWindow}' })`
		},
	},
	{
		enabled: (values) => values.enableIcalPlugin,
		importLine: "import { icalPlugin } from '@ilamy/calendar/plugins/ical'",
		call: (values) => {
			if (values.hideExportButton) {
				return 'icalPlugin({ showToolbarButton: false })'
			}
			return 'icalPlugin()'
		},
	},
]

export const buildPluginImportsAndList = (
	values: PlaygroundSettings
): { imports: string[]; calls: string[] } => {
	const active = PLUGIN_SNIPPET_SPECS.filter((spec) => spec.enabled(values))
	return {
		imports: active.map((spec) => spec.importLine),
		calls: active.map((spec) => spec.call(values)),
	}
}

interface ReactAxisSetup {
	imports: string[]
	preamble: string[]
	propLines: string[]
}

const buildReactCssSetup = (values: PlaygroundSettings): ReactAxisSetup => {
	if (values.cssMode === 'stylex') {
		return {
			imports: [],
			preamble: [`const ${STYLEX_SLOT_DECL(resolveMode(values.themeMode))}`],
			propLines: ['slotProps={stylexSlotProps}'],
		}
	}
	if (values.cssMode === 'tailwind') {
		return {
			imports: [],
			preamble: [`const ${TAILWIND_SLOT_DECL}`],
			propLines: ['unstyled', 'slotProps={tailwindSlotProps}'],
		}
	}
	if (values.cssMode === 'unstyled') {
		return {
			imports: [],
			preamble: [],
			propLines: collectLines([
				[true, 'unstyled'],
				[values.useCustomSlotProps, 'slotProps={customSlotProps}'],
			]),
		}
	}
	return { imports: [], preamble: [], propLines: [] }
}

const buildReactComponentSetup = (
	values: PlaygroundSettings
): ReactAxisSetup => {
	const shadcnNote =
		values.cssMode === 'tailwind' ? ' // shadcn/ui styling' : ''
	if (values.componentLibrary === 'radix') {
		return {
			imports: [
				`import { RadixHeader, RadixEventForm, RadixMoreEventsDialog, RadixRecurrenceScopeDialog } from './radix-slots'${shadcnNote}`,
			],
			preamble: [],
			propLines: [
				'slots={{ header: RadixHeader, eventForm: RadixEventForm, moreEventsDialog: RadixMoreEventsDialog, recurrenceScopeDialog: RadixRecurrenceScopeDialog }}',
			],
		}
	}
	if (values.componentLibrary === 'base-ui') {
		return {
			imports: [
				"import { Dialog } from '@base-ui/react/dialog'",
				"import { Popover } from '@base-ui/react/popover'",
				`import { BaseUiHeader, BaseUiEventForm, BaseUiMoreEventsDialog, BaseUiRecurrenceScopeDialog } from './base-ui-slots'${shadcnNote}`,
			],
			preamble: [],
			propLines: [
				'slots={{ header: BaseUiHeader, eventForm: BaseUiEventForm, moreEventsDialog: BaseUiMoreEventsDialog, recurrenceScopeDialog: BaseUiRecurrenceScopeDialog }}',
			],
		}
	}
	if (values.componentLibrary === 'mui') {
		return {
			imports: [
				"import { useTheme } from '@mui/material/styles'",
				"import { MuiHeader, MuiEventForm, MuiMoreEventsDialog, MuiRecurrenceScopeDialog } from './mui-slots'",
			],
			preamble: [
				'const muiTheme = useTheme()',
				"const muiSlotProps = { root: { style: { '--ilamy-background': muiTheme.palette.background.paper, '--ilamy-primary': muiTheme.palette.primary.main } } }",
			],
			propLines: [
				'slotProps={muiSlotProps}',
				'slots={{ header: MuiHeader, eventForm: MuiEventForm, moreEventsDialog: MuiMoreEventsDialog, recurrenceScopeDialog: MuiRecurrenceScopeDialog }}',
			],
		}
	}
	return { imports: [], preamble: [], propLines: [] }
}

const buildReactPropLines = (
	values: PlaygroundSettings,
	axisProps: string[],
	pluginCalls: string[]
): string[] => {
	const isResource = values.calendarType === 'resource'
	const bh = values.enableBusinessHours

	return [
		...axisProps,
		...collectLines([
			[true, 'events={events}'],
			[isResource, 'resources={resources}'],
			[
				isResource && values.orientation !== 'horizontal',
				`orientation="${values.orientation}"`,
			],
			[
				isResource && values.weekViewGranularity !== 'hourly',
				`weekViewGranularity="${values.weekViewGranularity}"`,
			],
			[pluginCalls.length > 0, `plugins={[${pluginCalls.join(', ')}]}`],
			[values.initialView !== 'month', `initialView="${values.initialView}"`],
			[values.locale !== 'en', `locale="${values.locale}"`],
			[Boolean(values.timezone), `timezone="${values.timezone}"`],
			[values.timeFormat !== '12-hour', `timeFormat="${values.timeFormat}"`],
			[
				values.firstDayOfWeek !== 'sunday',
				`firstDayOfWeek="${values.firstDayOfWeek}"`,
			],
			[values.nowIndicator, 'nowIndicator'],
			[values.scrollToNow, 'scrollToNow'],
			[!values.showEventTimes, 'displayEventTime={false}'],
			[values.showEventEnd, 'displayEventEnd'],
			[values.slotDuration !== 60, `slotDuration={${values.slotDuration}}`],
			[bh, `businessHours={${formatBusinessHoursLiteral(values)}}`],
			[bh && values.hideNonBusinessHours, 'hideNonBusinessHours'],
			[bh && values.disableNonBusinessHours, 'disableNonBusinessHours'],
		]),
	]
}

export const generateReactSnippet = (values: PlaygroundSettings): string => {
	const { imports: pluginImports, calls: pluginCalls } =
		buildPluginImportsAndList(values)
	const cssSetup = buildReactCssSetup(values)
	const compSetup = buildReactComponentSetup(values)
	const imports = [
		"import { IlamyCalendar } from '@ilamy/calendar/react'",
		cssImportPath(values.cssMode),
		...cssSetup.imports,
		...compSetup.imports,
		...pluginImports,
	]
	const props = buildReactPropLines(
		values,
		[...cssSetup.propLines, ...compSetup.propLines],
		pluginCalls
	)
	const preamble = [...cssSetup.preamble, ...compSetup.preamble]
	const preambleBlock =
		preamble.length > 0 ? `\n  ${preamble.join('\n  ')}\n` : ''

	if (values.calendarType === 'multi-zone') {
		const primaryProps = props.map((line) => `      ${line}`).join('\n')
		const secondaryProps = props
			.map((line) => {
				if (line.startsWith('timezone=')) {
					return `timezone="${values.secondaryTimezone}"`
				}
				return line
			})
			.map((line) => `      ${line}`)
			.join('\n')
		return `${imports.join('\n')}

export function MultiZoneDemo() {${preambleBlock}
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <IlamyCalendar
${primaryProps}
      />
      <IlamyCalendar
${secondaryProps}
      />
    </div>
  )
}`
	}

	return `${imports.join('\n')}

export function CalendarDemo() {${preambleBlock}
  return (
    <IlamyCalendar
${props.map((line) => `      ${line}`).join('\n')}
    />
  )
}`
}
