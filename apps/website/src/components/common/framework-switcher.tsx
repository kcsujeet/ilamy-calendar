import { Check, Copy } from 'lucide-react'
import { type KeyboardEvent, useRef, useState } from 'react'

interface CopyCommandProps {
	command?: string
	variant?: 'paper' | 'graphite'
}

export function CopyCommand({
	command = 'bun add @ilamy/calendar',
	variant = 'paper',
}: CopyCommandProps) {
	const [copied, setCopied] = useState(false)
	const timeoutRef = useRef<number | null>(null)

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(command)
			setCopied(true)
			if (timeoutRef.current !== null) {
				window.clearTimeout(timeoutRef.current)
			}
			timeoutRef.current = window.setTimeout(() => setCopied(false), 1800)
		} catch {
			// Clipboard API may be unavailable in non-secure contexts.
		}
	}

	const isGraphite = variant === 'graphite'

	return (
		<div
			className={
				isGraphite
					? 'hl-graphite inline-flex max-w-full items-center justify-between gap-3 border border-(--color-graphite-glyph-2) bg-(--color-graphite-2) px-3 py-2'
					: 'hl-cut inline-flex max-w-full items-center justify-between gap-3 px-3 py-2'
			}
		>
			<code className="hl-mono overflow-x-auto whitespace-nowrap text-sm">
				<span
					aria-hidden="true"
					className={
						isGraphite
							? 'mr-2 text-(--color-graphite-muted)'
							: 'mr-2 text-(--color-muted)'
					}
				>
					$
				</span>
				{command}
			</code>
			<button
				aria-label={copied ? 'Copied command' : 'Copy install command'}
				className={`hl-key hl-key--sm shrink-0 ${isGraphite ? 'hl-key--graphite' : ''}`}
				onClick={handleCopy}
				type="button"
			>
				{copied ? (
					<>
						<Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
						<span>Copied</span>
					</>
				) : (
					<>
						<Copy aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
						<span>Copy</span>
					</>
				)}
			</button>
			<span aria-live="polite" className="sr-only">
				{copied ? `Copied ${command}` : ''}
			</span>
		</div>
	)
}

interface FrameworkTarget {
	id: string
	label: string
	filename: string
	packagePath: string
	code: string
}

const targets: FrameworkTarget[] = [
	{
		id: 'react',
		label: 'React',
		filename: 'Calendar.tsx',
		packagePath: '@ilamy/calendar/react',
		code: `import '@ilamy/calendar/styles.css'
import { IlamyCalendar } from '@ilamy/calendar/react'
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'
import { recurrencePlugin } from '@ilamy/calendar/plugins/recurrence'

const plugins = [interactionPlugin({ dragToCreate: true }), recurrencePlugin()]

export function ScheduleCalendar({ events }) {
  return (
    <div style={{ height: '640px' }}>
      <IlamyCalendar
        events={events}
        plugins={plugins}
        timezone="America/New_York"
      />
    </div>
  )
}`,
	},
	{
		id: 'vue',
		label: 'Vue',
		filename: 'Calendar.vue',
		packagePath: '@ilamy/calendar/vue',
		code: `<script setup lang="ts">
import '@ilamy/calendar/styles.css'
import { IlamyCalendar } from '@ilamy/calendar/vue'
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'

const plugins = [interactionPlugin({ dragToCreate: true })]
defineProps<{ events: CalendarEvent[] }>()
</script>

<template>
  <div style="height: 640px">
    <IlamyCalendar :events="events" :plugins="plugins" timezone="America/New_York" />
  </div>
</template>`,
	},
	{
		id: 'svelte',
		label: 'Svelte',
		filename: 'Calendar.svelte',
		packagePath: '@ilamy/calendar/svelte',
		code: `<script lang="ts">
  import '@ilamy/calendar/styles.css'
  import { ilamyCalendar } from '@ilamy/calendar/svelte'
  import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'

  const plugins = [interactionPlugin({ dragToCreate: true })]
  let { events } = $props()
</script>

<div
  style="height: 640px"
  {@attach ilamyCalendar({ events, plugins, timezone: 'America/New_York' })}
/>`,
	},
	{
		id: 'solid',
		label: 'Solid',
		filename: 'Calendar.tsx',
		packagePath: '@ilamy/calendar/solid',
		code: `import '@ilamy/calendar/styles.css'
import { IlamyCalendar } from '@ilamy/calendar/solid'
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'

const plugins = [interactionPlugin({ dragToCreate: true })]

export function ScheduleCalendar(props) {
  return (
    <div style={{ height: '640px' }}>
      <IlamyCalendar
        events={props.events}
        plugins={plugins}
        timezone="America/New_York"
      />
    </div>
  )
}`,
	},
	{
		id: 'angular',
		label: 'Angular',
		filename: 'calendar.component.ts',
		packagePath: '@ilamy/calendar/angular',
		code: `import '@ilamy/calendar/styles.css'
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core'
import { registerIlamyCalendarElement } from '@ilamy/calendar/angular'
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'

registerIlamyCalendarElement()

@Component({
  selector: 'app-calendar',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ilamy-calendar
      style="height: 640px"
      [events]="events"
      [plugins]="plugins"
      timezone="America/New_York"
    ></ilamy-calendar>
  \`,
})
export class CalendarComponent {
  plugins = [interactionPlugin({ dragToCreate: true })]
  events = []
}`,
	},
	{
		id: 'headless',
		label: 'Headless',
		filename: 'controller.ts',
		packagePath: '@ilamy/calendar',
		code: `import {
  buildMonthViewModel,
  createCalendarController,
  now,
  parseDate,
} from '@ilamy/calendar'

const controller = createCalendarController({
  initialView: 'month',
  timezone: 'America/New_York',
  events: [],
})

const state = controller.getState()
const monthModel = buildMonthViewModel({
  currentDate: parseDate(state.currentDate, state.timezone) ?? now(state.timezone),
  events: state.events,
  firstDayOfWeek: state.firstDayOfWeek,
  locale: state.locale,
})`,
	},
]

export function FrameworkSwitcher() {
	const [activeId, setActiveId] = useState<string>('react')
	const [copiedId, setCopiedId] = useState<string | null>(null)
	const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
	const timeoutRef = useRef<number | null>(null)

	const activeTarget =
		targets.find((item) => item.id === activeId) ?? targets[0]

	const handleKeyDown = (
		event: KeyboardEvent<HTMLButtonElement>,
		index: number
	) => {
		let nextIndex = index
		if (event.key === 'ArrowRight') {
			nextIndex = (index + 1) % targets.length
		} else if (event.key === 'ArrowLeft') {
			nextIndex = (index - 1 + targets.length) % targets.length
		} else if (event.key === 'Home') {
			nextIndex = 0
		} else if (event.key === 'End') {
			nextIndex = targets.length - 1
		} else {
			return
		}

		event.preventDefault()
		const nextTarget = targets[nextIndex]
		if (nextTarget) {
			setActiveId(nextTarget.id)
			tabRefs.current[nextIndex]?.focus()
		}
	}

	const handleCopyCode = async () => {
		try {
			await navigator.clipboard.writeText(activeTarget.code)
			setCopiedId(activeTarget.id)
			if (timeoutRef.current !== null) {
				window.clearTimeout(timeoutRef.current)
			}
			timeoutRef.current = window.setTimeout(() => setCopiedId(null), 1800)
		} catch {
			// Ignore clipboard failures in restricted browsing modes.
		}
	}

	const isCopied = copiedId === activeTarget.id

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div aria-label="Framework targets" className="hl-tray" role="tablist">
					{targets.map((target, index) => {
						const isSelected = target.id === activeId
						return (
							<button
								aria-controls={`panel-${target.id}`}
								aria-selected={isSelected}
								className="hl-tray-tab"
								id={`tab-${target.id}`}
								key={target.id}
								onClick={() => setActiveId(target.id)}
								onKeyDown={(event) => handleKeyDown(event, index)}
								ref={(node) => {
									tabRefs.current[index] = node
								}}
								role="tab"
								tabIndex={isSelected ? 0 : -1}
								type="button"
							>
								{target.label}
							</button>
						)
					})}
				</div>

				<p className="hl-mono m-0 text-sm text-(--color-muted)">
					{activeTarget.packagePath}
				</p>
			</div>

			<div className="hl-graphite overflow-hidden">
				<div className="flex items-center justify-between gap-4 border-b border-(--color-graphite-glyph-1) bg-(--color-graphite-2) px-5 py-3">
					<span className="hl-mono text-sm text-(--color-graphite-muted)">
						{activeTarget.filename}
					</span>
					<button
						aria-label={`Copy ${activeTarget.label} snippet`}
						className="hl-key hl-key--sm hl-key--graphite"
						onClick={handleCopyCode}
						type="button"
					>
						{isCopied ? (
							<>
								<Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
								<span>Copied</span>
							</>
						) : (
							<>
								<Copy aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
								<span>Copy</span>
							</>
						)}
					</button>
				</div>

				{targets.map((target) => {
					const isSelected = target.id === activeId
					return (
						<div
							aria-labelledby={`tab-${target.id}`}
							hidden={!isSelected}
							id={`panel-${target.id}`}
							key={target.id}
							role="tabpanel"
						>
							<pre className="hl-mono m-0 overflow-x-auto p-5 text-sm leading-relaxed text-(--color-graphite-ink)">
								<code>{target.code}</code>
							</pre>
						</div>
					)
				})}
			</div>
		</div>
	)
}
