/** @jsxImportSource react */
import { afterEach, describe, expect, it } from 'bun:test'
import { resolve } from 'node:path'
import {
	act,
	createContext,
	createRef,
	StrictMode,
	useContext,
	useEffect,
	useState,
} from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { Frequency } from 'rrule'
import {
	createCalendarController,
	type HeaderSlotContext,
} from '../../../index'
import { recurrencePlugin } from '../../plugins/recurrence'
import { IlamyCalendar, useIlamyCalendarContext } from './index'
import { CalendarTestProvider } from './testing/index'
import type { IlamyCalendarApi } from './types'

const AppThemeContext = createContext('default')
let headerMountCalls = 0
let formSlotMountCalls = 0

const CustomHeader = ({ title, nextPeriod }: HeaderSlotContext) => {
	const theme = useContext(AppThemeContext)
	const api = useIlamyCalendarContext()
	const [draft, setDraft] = useState('')

	useEffect(() => {
		headerMountCalls += 1
	}, [])

	return (
		<div data-testid="react-custom-header">
			<span data-testid="header-theme">{theme}</span>
			<span data-testid="header-title">{title}</span>
			<span data-testid="header-api-date">{api.currentDate}</span>
			<input
				data-testid="header-search"
				onChange={(e) => setDraft(e.target.value)}
				value={draft}
			/>
			<button
				data-testid="header-next"
				onClick={() => nextPeriod()}
				type="button"
			>
				Next
			</button>
		</div>
	)
}

const TestProviderConsumer = () => {
	const api = useIlamyCalendarContext()
	return (
		<div>
			<span data-testid="tp-view">{api.view}</span>
			<button
				data-testid="tp-next"
				onClick={() => api.nextPeriod()}
				type="button"
			>
				Next
			</button>
		</div>
	)
}

describe('Thin React 19 IlamyCalendar adapter', () => {
	let container: HTMLDivElement | null = null
	let root: Root | null = null

	afterEach(() => {
		if (root) {
			act(() => {
				root?.unmount()
			})
		}
		root = null
		container?.remove()
		container = null
	})

	it('mounts region slots once without remounting, keeps focus/state, and works under StrictMode', async () => {
		headerMountCalls = 0
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)

		act(() => {
			root?.render(
				<StrictMode>
					<AppThemeContext.Provider value="indigo">
						<IlamyCalendar
							initialDate="2025-03-12T09:00:00Z"
							slots={{ header: CustomHeader }}
							timezone="UTC"
						/>
					</AppThemeContext.Provider>
				</StrictMode>
			)
		})

		const initialMounts = headerMountCalls
		expect(initialMounts).toBeGreaterThanOrEqual(1)
		expect(
			container.querySelector('[data-testid="header-theme"]')?.textContent
		).toBe('indigo')
		expect(
			container.querySelector('[data-testid="header-title"]')?.textContent
		).toBe('Mar 2025')

		const input = container.querySelector<HTMLInputElement>(
			'[data-testid="header-search"]'
		)
		expect(input).toBeInstanceOf(HTMLInputElement)
		input?.focus()
		await act(async () => {
			container
				?.querySelector<HTMLButtonElement>('[data-testid="header-next"]')
				?.click()
			await new Promise((r) => setTimeout(r, 0))
		})

		expect(
			container.querySelector('[data-testid="header-title"]')?.textContent
		).toBe('Apr 2025')
		expect(headerMountCalls).toBe(initialMounts)
		expect(document.activeElement).toBe(input)
	})

	it('exposes live getters on ref.current across navigation without parent re-renders', async () => {
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		const calRef = createRef<IlamyCalendarApi>()
		let resourceFetches = 0

		act(() => {
			root?.render(
				<IlamyCalendar
					initialDate="2025-03-12T09:00:00Z"
					initialView="month"
					ref={calRef}
					resources={async () => {
						resourceFetches += 1
						return [{ id: 'r1', title: 'Room 1' }]
					}}
					timezone="UTC"
				/>
			)
		})

		expect(calRef.current?.view).toBe('month')
		expect(calRef.current?.currentDate).toContain('2025-03-')

		await act(async () => {
			calRef.current?.setView('week')
			calRef.current?.nextPeriod()
			calRef.current?.refetchResources()
			await new Promise((r) => setTimeout(r, 0))
		})

		expect(calRef.current?.view).toBe('week')
		expect(calRef.current?.currentDate).toContain('2025-03-19')
		expect(resourceFetches).toBeGreaterThanOrEqual(2)
	})

	it('mounts slots.header, slots.event, slots.hour, slots.currentTimeIndicator, and slots.eventForm through React portals', async () => {
		formSlotMountCalls = 0
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		const calRef = createRef<IlamyCalendarApi>()
		const todayIso = new Date().toISOString().slice(0, 10)

		const SlotFormComponent = ({
			open,
			event,
			onAdd,
			onClose,
		}: {
			open: boolean
			event: { title?: string } | null
			onAdd: (evt: {
				id: string
				title: string
				start: string
				end: string
			}) => void
			onClose: () => void
		}) => {
			useEffect(() => {
				formSlotMountCalls += 1
			}, [])
			if (!open) return null
			return (
				<div data-testid="slot-form-modal">
					<span data-testid="slot-form-title">{event?.title ?? 'new'}</span>
					<button
						data-testid="slot-form-save"
						onClick={() => {
							onAdd({
								id: 'added-1',
								title: 'Added via Slot Form',
								start: `${todayIso}T10:00:00+00:00`,
								end: `${todayIso}T11:00:00+00:00`,
							})
							onClose()
						}}
						type="button"
					>
						Save
					</button>
				</div>
			)
		}

		act(() => {
			root?.render(
				<IlamyCalendar
					events={[
						{
							id: 'e1',
							title: 'Slot Portal Event',
							start: `${todayIso}T10:00:00Z`,
							end: `${todayIso}T11:00:00Z`,
						},
					]}
					initialDate={`${todayIso}T09:00:00Z`}
					initialView="week"
					nowIndicator
					ref={calRef}
					slots={{
						header: ({ view }) => (
							<div data-testid="slot-header-element">
								<span data-testid="slot-header-view">{view}</span>
							</div>
						),
						event: ({ event }) => (
							<span data-testid={`slot-evt-${event.id}`}>{event.title}</span>
						),
						hour: ({ date }) => (
							<span data-testid={`hr-${date.slice(11, 13)}`}>H</span>
						),
						currentTimeIndicator: ({ axis }) => (
							<span data-testid="slot-now-indicator">{axis}</span>
						),
						eventForm: (formProps) => <SlotFormComponent {...formProps} />,
					}}
					timezone="UTC"
				/>
			)
		})

		expect(
			container.querySelector('[data-testid="slot-header-view"]')?.textContent
		).toBe('week')
		expect(
			container.querySelector('[data-testid="slot-evt-e1"]')?.textContent
		).toBe('Slot Portal Event')
		expect(container.querySelector('[data-testid="hr-09"]')?.textContent).toBe(
			'H'
		)
		expect(
			container.querySelector('[data-testid="slot-now-indicator"]')?.textContent
		).toBe('vertical')

		await act(async () => {
			calRef.current?.openEventForm()
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(
			container.querySelector('[data-testid="slot-form-modal"]')
		).not.toBeNull()
		expect(formSlotMountCalls).toBe(1)

		await act(async () => {
			container
				?.querySelector<HTMLButtonElement>('[data-testid="slot-form-save"]')
				?.click()
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(calRef.current?.events.some((e) => e.id === 'added-1')).toBe(true)
	})

	it('renders safely in SSR and provides CalendarTestProvider context', () => {
		const html = renderToString(
			<IlamyCalendar initialDate="2025-03-12T09:00:00Z" timezone="UTC" />
		)
		expect(html).toContain('data-ilamy-framework="react"')

		const repoRoot = resolve(import.meta.dir, '../../../../..')
		const modulePath = resolve(import.meta.dir, './index.ts')
		const proc = Bun.spawnSync(
			[
				'bun',
				'-e',
				`
if (typeof window !== 'undefined' || typeof document !== 'undefined') {
  throw new Error('Expected zero DOM globals');
}
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { IlamyCalendar } from ${JSON.stringify(modulePath)};
console.log(renderToString(createElement(IlamyCalendar, { initialDate: '2025-03-12T09:00:00Z', timezone: 'UTC' })));
`,
			],
			{ cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' }
		)
		expect(proc.exitCode, proc.stderr.toString('utf8')).toBe(0)
		expect(proc.stdout.toString('utf8')).toContain(
			'data-ilamy-framework="react"'
		)

		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		act(() => {
			root?.render(
				<CalendarTestProvider
					initialDate="2025-03-12T09:00:00Z"
					initialView="day"
					timezone="UTC"
				>
					<TestProviderConsumer />
				</CalendarTestProvider>
			)
		})
		expect(
			container.querySelector('[data-testid="tp-view"]')?.textContent
		).toBe('day')
	})

	it('toggles slots.hour on and off in day view without React portal removeChild errors', async () => {
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		const HourSlot = ({ date }: { date: string }) => (
			<span data-testid={`custom-hr-${date.slice(11, 13)}`}>
				{date.slice(11, 13)}h
			</span>
		)

		await act(async () => {
			root?.render(
				<IlamyCalendar
					initialDate="2025-03-12T09:00:00Z"
					initialView="day"
					timezone="UTC"
				/>
			)
		})
		expect(container.querySelector('[data-testid="custom-hr-09"]')).toBeNull()

		await act(async () => {
			root?.render(
				<IlamyCalendar
					initialDate="2025-03-12T09:00:00Z"
					initialView="day"
					slots={{ hour: HourSlot }}
					timezone="UTC"
				/>
			)
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(
			container.querySelector('[data-testid="custom-hr-09"]')?.textContent
		).toBe('09h')

		await act(async () => {
			root?.render(
				<IlamyCalendar
					initialDate="2025-03-12T09:00:00Z"
					initialView="day"
					timezone="UTC"
				/>
			)
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(container.querySelector('[data-testid="custom-hr-09"]')).toBeNull()
	})

	it('clears omitted props on React re-render (A5)', async () => {
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		const clicks: string[] = []

		await act(async () => {
			root?.render(
				<IlamyCalendar
					events={[
						{
							id: 'p-1',
							title: 'Prop Remove',
							start: '2025-03-12T10:00:00Z',
							end: '2025-03-12T11:00:00Z',
						},
					]}
					initialDate="2025-03-12T09:00:00Z"
					initialView="month"
					isCellDisabled={(cell) => cell.start.startsWith('2025-03-13')}
					onEventClick={(ev) => clicks.push(String(ev.id))}
					timezone="UTC"
				/>
			)
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(
			container
				.querySelector('[data-testid="day-cell-2025-03-13"]')
				?.getAttribute('data-disabled')
		).toBe('true')
		await act(async () => {
			container
				?.querySelector<HTMLElement>('[data-testid="calendar-event-p-1"]')
				?.click()
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(clicks).toEqual(['p-1'])
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).toBeNull()

		// Remove isCellDisabled and onEventClick from props
		await act(async () => {
			root?.render(
				<IlamyCalendar
					events={[
						{
							id: 'p-1',
							title: 'Prop Remove',
							start: '2025-03-12T10:00:00Z',
							end: '2025-03-12T11:00:00Z',
						},
					]}
					initialDate="2025-03-12T09:00:00Z"
					initialView="month"
					timezone="UTC"
				/>
			)
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(
			container
				.querySelector('[data-testid="day-cell-2025-03-13"]')
				?.getAttribute('data-disabled')
		).toBe('false')
		await act(async () => {
			container
				?.querySelector<HTMLElement>('[data-testid="calendar-event-p-1"]')
				?.click()
			await new Promise((r) => setTimeout(r, 0))
		})
		expect(clicks).toEqual(['p-1'])
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).not.toBeNull()
	})

	it('expands recurring events in getEventsForDateRange, detects async hasResourceAxis, and opens form on api.onEventClick fallback (A10, C2)', async () => {
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		const calRef = createRef<IlamyCalendarApi>()

		await act(async () => {
			root?.render(
				<IlamyCalendar
					events={[
						{
							id: 'rec-range',
							title: 'Monthly Sync',
							start: '2025-03-12T10:00:00Z',
							end: '2025-03-12T11:00:00Z',
							rrule: {
								freq: Frequency.MONTHLY,
								count: 4,
								dtstart: new Date('2025-03-12T10:00:00Z'),
							},
						},
					]}
					initialDate="2025-03-12T09:00:00Z"
					initialView="month"
					plugins={[recurrencePlugin()]}
					ref={calRef}
					resources={() => Promise.resolve([])}
					timezone="UTC"
				/>
			)
			await new Promise((r) => setTimeout(r, 0))
		})

		expect(calRef.current?.hasResourceAxis).toBe(true)
		const mayEvents = calRef.current?.getEventsForDateRange(
			'2025-05-01T00:00:00Z',
			'2025-05-31T23:59:59Z'
		)
		expect(mayEvents).toHaveLength(1)
		expect(mayEvents?.at(0)?.start).toBe('2025-05-12T10:00:00+00:00')

		const ev = mayEvents?.at(0)
		expect(ev).toBeDefined()
		if (ev) {
			await act(async () => {
				calRef.current?.onEventClick(ev)
				await new Promise((r) => setTimeout(r, 0))
			})
			expect(calRef.current?.isEventFormOpen).toBe(true)
			expect(calRef.current?.selectedEvent?.id).toBe(ev.id)
		}
	})

	it('wires real form, event CRUD, callbacks, and recurrence range expansion inside CalendarTestProvider (A14)', () => {
		let capturedApi: IlamyCalendarApi | undefined
		const addedTitles: string[] = []
		const changes: string[] = []

		const Capture = () => {
			capturedApi = useIlamyCalendarContext()
			return (
				<span data-testid="tp-open">{String(capturedApi.isEventFormOpen)}</span>
			)
		}

		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		act(() => {
			root?.render(
				<CalendarTestProvider
					events={[
						{
							id: 'tp-rec',
							title: 'Provider Recurring',
							start: '2025-03-12T09:00:00Z',
							end: '2025-03-12T10:00:00Z',
							rrule: {
								freq: Frequency.MONTHLY,
								count: 3,
								dtstart: new Date('2025-03-12T09:00:00Z'),
							},
						},
					]}
					initialDate="2025-03-12T09:00:00Z"
					initialView="month"
					onEventAdd={(ev) => addedTitles.push(ev.title)}
					onEventsChange={(c) => changes.push(c.action)}
					plugins={[recurrencePlugin()]}
					timezone="UTC"
				>
					<Capture />
				</CalendarTestProvider>
			)
		})

		expect(capturedApi?.isEventFormOpen).toBe(false)
		act(() => {
			capturedApi?.openEventForm({ start: '2025-03-15T10:00:00Z' })
		})
		expect(capturedApi?.isEventFormOpen).toBe(true)
		expect(capturedApi?.selectedDate).toBe('2025-03-15T10:00:00Z')
		expect(
			container.querySelector('[data-testid="tp-open"]')?.textContent
		).toBe('true')

		act(() => {
			capturedApi?.closeEventForm()
		})
		expect(capturedApi?.isEventFormOpen).toBe(false)

		act(() => {
			capturedApi?.addEvent({
				id: 'tp-added',
				title: 'Added In Provider',
				start: '2025-03-16T09:00:00Z',
				end: '2025-03-16T10:00:00Z',
			})
		})
		expect(addedTitles).toEqual(['Added In Provider'])
		expect(changes).toEqual(['add'])

		const april = capturedApi?.getEventsForDateRange(
			'2025-04-01T00:00:00Z',
			'2025-04-30T23:59:59Z'
		)
		expect(april).toHaveLength(1)
	})

	it('anchors offset-less React initial events in system timezone when timezone is omitted (A4)', () => {
		const repoRoot = resolve(import.meta.dir, '../../../../..')
		const modulePath = resolve(import.meta.dir, './index.ts')
		const proc = Bun.spawnSync(
			[
				'bun',
				'-e',
				`
import { GlobalRegistrator } from '@happy-dom/global-registrator';
GlobalRegistrator.register();
const { createElement, createRef, act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { IlamyCalendar } = await import(${JSON.stringify(modulePath)});
const div = document.createElement('div');
document.body.appendChild(div);
const ref = createRef();
const root = createRoot(div);
await act(async () => {
  root.render(createElement(IlamyCalendar, {
    ref,
    initialDate: '2026-06-15T09:00',
    events: [{ id: 'r-sys', title: 'React Local', start: '2026-06-15T09:00', end: '2026-06-15T10:00' }],
  }));
  await new Promise((r) => setTimeout(r, 0));
});
console.log(JSON.stringify({ tz: ref.current?.timezone, start: ref.current?.rawEvents[0]?.start }));
`,
			],
			{
				cwd: repoRoot,
				env: { ...process.env, TZ: 'America/New_York' },
				stdout: 'pipe',
				stderr: 'pipe',
			}
		)
		expect(proc.exitCode, proc.stderr.toString('utf8')).toBe(0)
		const parsed = JSON.parse(proc.stdout.toString('utf8').trim()) as {
			tz: string
			start: string
		}
		expect(parsed.tz).toBe('America/New_York')
		expect(parsed.start).toBe('2026-06-15T09:00:00-04:00')
	})

	it('keeps inline arrow slot components mounted without losing state or input focus across parent re-renders (Phase 2B)', async () => {
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		let inlineMounts = 0

		const InlineInput = () => {
			const [text, setText] = useState('')
			useEffect(() => {
				inlineMounts += 1
			}, [])
			return (
				<input
					data-testid="inline-slot-input"
					onChange={(e) => setText(e.target.value)}
					value={text}
				/>
			)
		}

		const Host = () => {
			const [tick, setTick] = useState(0)
			return (
				<div>
					<button
						data-testid="parent-rerender-btn"
						onClick={() => setTick((t) => t + 1)}
						type="button"
					>
						{tick}
					</button>
					<IlamyCalendar
						initialDate="2025-03-12T09:00:00Z"
						initialView="month"
						slots={{
							header: () => <InlineInput />,
						}}
						timezone="UTC"
					/>
				</div>
			)
		}

		await act(async () => {
			root?.render(<Host />)
			await new Promise((r) => setTimeout(r, 0))
		})

		const inputEl = container.querySelector<HTMLInputElement>(
			'[data-testid="inline-slot-input"]'
		)
		expect(inputEl).not.toBeNull()
		inputEl?.focus()
		expect(document.activeElement).toBe(inputEl)

		await act(async () => {
			container
				?.querySelector<HTMLButtonElement>(
					'[data-testid="parent-rerender-btn"]'
				)
				?.click()
			await new Promise((r) => setTimeout(r, 0))
		})

		expect(inlineMounts).toBe(1)
		expect(container.querySelector('[data-testid="inline-slot-input"]')).toBe(
			inputEl
		)
		expect(document.activeElement).toBe(inputEl)
	})

	it('accepts external controller, theme prop, and disableNonBusinessHours on React <IlamyCalendar /> (Phase 2B)', async () => {
		container = document.createElement('div')
		document.body.appendChild(container)
		root = createRoot(container)
		const calRef = createRef<IlamyCalendarApi>()
		const controller = createCalendarController({
			initialDate: '2025-03-12T09:00:00Z',
			initialView: 'day',
			timezone: 'UTC',
		})

		await act(async () => {
			root?.render(
				<IlamyCalendar
					controller={controller}
					disableNonBusinessHours
					ref={calRef}
					theme="dark"
					translations={(key) => `react:${key}`}
				/>
			)
			await new Promise((r) => setTimeout(r, 0))
		})

		expect(calRef.current?.view).toBe('day')
		expect(calRef.current?.disableNonBusinessHours).toBe(true)
		expect(calRef.current?.t('today')).toBe('react:today')
		expect(
			container.querySelector('[data-ilamy-root]')?.getAttribute('data-theme')
		).toBe('dark')

		act(() => {
			controller.setView('week')
		})
		expect(calRef.current?.view).toBe('week')
	})
})
