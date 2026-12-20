import { afterEach, describe, expect, it, spyOn } from 'bun:test'
import { resolve } from 'node:path'
import { Frequency } from 'rrule'
import { agendaPlugin } from '@/features/plugins/agenda'
import { exportToICalendar, icalPlugin } from '@/features/plugins/ical'
import { interactionPlugin } from '@/features/plugins/interaction'
import { recurrencePlugin } from '@/features/plugins/recurrence'
import { yearPlugin } from '@/features/plugins/year'
import type {
	CalendarPlugin,
	EventFormSlotContext,
	EventsChange,
	HeaderSlotContext,
	Resource,
} from '@/'
import { now, parseDate, toOffsetIso } from '@/'
import { resolveCommittedDeltas } from './app/mount-calendar/mount-calendar-delta.utils'
import { keepEndAfterStart } from './features/dialogs/event-form/event-form.utils'
import { mountCalendar } from './'

const createContainer = (): HTMLDivElement => {
	const el = document.createElement('div')
	document.body.appendChild(el)
	return el
}

const flushPreact = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

afterEach(() => {
	document.body.innerHTML = ''
})

describe('lib/renderer Preact mountCalendar', () => {
	it('renders plugin-free core with 3 views and renders all 5 views when plugins are passed with zero Tailwind classes', () => {
		const bareContainer = createContainer()
		const bareCal = mountCalendar(bareContainer, {
			initialDate: '2026-11-19T09:00:00Z',
			timezone: 'UTC',
		})
		expect(
			bareContainer.querySelector('[data-testid="view-btn-agenda"]')
		).toBeNull()
		expect(
			bareContainer.querySelector('[data-testid="view-btn-year"]')
		).toBeNull()
		expect(
			bareContainer.querySelector('[data-testid="export-ical-btn"]')
		).toBeNull()
		bareCal.destroy()

		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [yearPlugin(), agendaPlugin({ window: 'week' }), icalPlugin()],
			events: [
				{
					id: 'e1',
					title: 'Launch Keynote',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:30:00Z',
				},
			],
		})

		expect(
			container.querySelector('[data-testid="dom-month-view"]')
		).not.toBeNull()
		expect(container.querySelector('[role="grid"]')).not.toBeNull()
		expect(
			container.querySelector('[data-testid="export-ical-btn"]')
		).not.toBeNull()
		expect(
			container.querySelector('[data-testid="calendar-event-e1"]')?.textContent
		).toContain('Launch Keynote')

		// Zero Tailwind utility classes on calendar structural DOM
		const allElements = Array.from(container.querySelectorAll('*'))
		for (const node of allElements) {
			const cls = node.getAttribute('class') ?? ''
			expect(cls).not.toMatch(
				/\b(flex|grid|bg-|text-|border-|rounded-|p-|px-|py-|m-|gap-|h-|w-)\b/
			)
		}

		container
			.querySelector<HTMLButtonElement>('[data-testid="view-btn-week"]')
			?.click()
		expect(
			container.querySelector('[data-testid="dom-week-view"]')
		).not.toBeNull()

		container
			.querySelector<HTMLButtonElement>('[data-testid="view-btn-day"]')
			?.click()
		expect(
			container.querySelector('[data-testid="dom-day-view"]')
		).not.toBeNull()

		container
			.querySelector<HTMLButtonElement>('[data-testid="view-btn-year"]')
			?.click()
		expect(container.querySelector('[data-testid="year-view"]')).not.toBeNull()

		container
			.querySelector<HTMLButtonElement>('[data-testid="view-btn-agenda"]')
			?.click()
		expect(
			container.querySelector('[data-testid="agenda-view"]')
		).not.toBeNull()
		expect(
			container.querySelector('[data-testid="agenda-event-e1"]')?.textContent
		).toContain('Launch Keynote')

		cal.destroy()
		expect(container.children.length).toBe(0)
	})

	it('supports resources, business hours, interactionPlugin resize modes, allDaySlot=false, and onMoreEventsClick', () => {
		const container = createContainer()
		let interceptedMoreDay = ''
		let interceptedMoreCount = 0

		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [interactionPlugin()],
			dayMaxEvents: 1,
			businessHours: {
				daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
				startTime: 9,
				endTime: 17,
			},
			resources: [
				{ id: 'room-a', title: 'Room A' },
				{ id: 'room-b', title: 'Room B' },
			],
			events: [
				{
					id: 'r1',
					title: 'Design Sync',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:00:00Z',
					resourceId: 'room-a',
				},
				{
					id: 'r2',
					title: 'Design Overflow',
					start: '2026-11-19T12:00:00Z',
					end: '2026-11-19T13:00:00Z',
					resourceId: 'room-a',
				},
			],
			onMoreEventsClick: (dayIso, dayEvents) => {
				interceptedMoreDay = dayIso
				interceptedMoreCount = dayEvents.length
			},
		})

		expect(
			container.querySelector('[data-testid="resource-header-room-a"]')
		).not.toBeNull()
		expect(
			container.querySelector('[data-testid="resource-header-room-b"]')
		).not.toBeNull()
		expect(
			container.querySelectorAll('[data-non-business="true"]').length
		).toBeGreaterThan(0)
		expect(
			container.querySelector('[data-testid="resize-handle-start-r1"]')
		).toBeNull()
		expect(
			container.querySelector('[data-testid="resize-handle-end-r1"]')
		).toBeNull()

		container
			.querySelector<HTMLButtonElement>(
				'[data-testid="more-events-2026-11-19"]'
			)
			?.click()
		expect(interceptedMoreDay).toContain('2026-11-19')
		expect(interceptedMoreCount).toBe(2)
		expect(
			container.querySelector('[data-testid="dom-overflow-dialog"]')
		).toBeNull()

		cal.update({
			allDaySlot: false,
			initialView: 'week',
			orientation: 'vertical',
		})
		expect(
			container.querySelector('[data-testid="resize-handle-start-r1"]')
		).toBeNull()
		expect(
			container.querySelector('[data-testid="resize-handle-end-r1"]')
		).not.toBeNull()
		expect(container.querySelector('[data-testid="all-day-row"]')).toBeNull()

		cal.update({
			plugins: [interactionPlugin({ resizableEvents: 'both' })],
		})
		expect(
			container.querySelector('[data-testid="resize-handle-start-r1"]')
		).not.toBeNull()
		expect(
			container.querySelector('[data-testid="resize-handle-end-r1"]')
		).not.toBeNull()

		cal.update({
			plugins: [interactionPlugin({ resizableEvents: 'start' })],
		})
		expect(
			container.querySelector('[data-testid="resize-handle-start-r1"]')
		).not.toBeNull()
		expect(
			container.querySelector('[data-testid="resize-handle-end-r1"]')
		).toBeNull()

		cal.update({
			plugins: [interactionPlugin({ resizableEvents: 'none' })],
		})
		expect(
			container.querySelector('[data-testid="resize-handle-start-r1"]')
		).toBeNull()
		expect(
			container.querySelector('[data-testid="resize-handle-end-r1"]')
		).toBeNull()

		cal.destroy()
	})

	it('keeps event clicks working and renders no drag/resize affordances when interactionPlugin is absent', async () => {
		const container = createContainer()
		const clickedEvents: string[] = []
		const clickedCells: string[] = []

		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			events: [
				{
					id: 'ro-1',
					title: 'Read Only Event',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:00:00Z',
				},
			],
			onEventClick: (ev) => clickedEvents.push(String(ev.id)),
			onCellClick: (cell) => clickedCells.push(cell.start),
		})

		const bar = container.querySelector<HTMLElement>(
			'[data-testid="calendar-event-ro-1"]'
		)
		expect(bar?.getAttribute('data-draggable')).toBe('false')
		expect(container.querySelector('[data-resize-handle]')).toBeNull()

		bar?.click()
		await flushPreact()

		expect(clickedEvents).toEqual(['ro-1'])
		expect(clickedCells).toEqual([])
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).toBeNull()

		cal.destroy()
	})

	it('mounts region slots once without remounting and evaluates functional slotProps(ownerState)', () => {
		const container = createContainer()
		let headerMountCount = 0
		let headerUpdateCount = 0
		let headerDestroyCount = 0
		let latestTitle = ''
		const mountedInputs: HTMLInputElement[] = []

		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			unstyled: true,
			slotProps: {
				root: (ownerState) => ({
					className: `owner-${ownerState.view}`,
					style: { '--owner-zone': ownerState.timezone },
				}),
			},
			slots: {
				header: {
					mount: (host, ctx: HeaderSlotContext) => {
						headerMountCount += 1
						latestTitle = ctx.title
						const wrap = document.createElement('div')
						const inp = document.createElement('input')
						inp.dataset.testid = 'slot-search-input'
						const next = document.createElement('button')
						next.dataset.testid = 'slot-next-btn'
						next.addEventListener('click', () => ctx.nextPeriod())
						wrap.append(inp, next)
						host.appendChild(wrap)
						mountedInputs.push(inp)
						return {
							update: (nextCtx) => {
								headerUpdateCount += 1
								latestTitle = nextCtx.title
							},
							destroy: () => {
								headerDestroyCount += 1
								wrap.remove()
							},
						}
					},
				},
			},
		})

		expect(headerMountCount).toBe(1)
		expect(headerDestroyCount).toBe(0)
		const rootEl = container.querySelector<HTMLElement>('[data-ilamy-root]')
		expect(rootEl?.classList.contains('owner-month')).toBe(true)
		expect(rootEl?.style.getPropertyValue('--owner-zone')).toBe('UTC')

		const inputEl = mountedInputs.at(0) ?? null
		expect(inputEl).not.toBeNull()
		inputEl?.focus()
		expect(document.activeElement).toBe(inputEl)

		cal.controller.nextPeriod()
		expect(headerMountCount).toBe(1)
		expect(headerUpdateCount).toBeGreaterThanOrEqual(1)
		expect(latestTitle).toContain('Dec 2026')
		expect(document.activeElement).toBe(inputEl)

		cal.controller.setView('week')
		expect(rootEl?.classList.contains('owner-week')).toBe(true)
		expect(headerMountCount).toBe(1)

		// Invoking initial openEventForm after period navigation reads live controller state (Dec 2026)
		let initialOpenEventForm: (() => void) | undefined
		const container2 = createContainer()
		const cal2 = mountCalendar(container2, {
			initialDate: '2026-11-19T09:00:00Z',
			timezone: 'UTC',
			slots: {
				header: {
					mount: (host, ctx) => {
						initialOpenEventForm = () => ctx.openEventForm()
						const el = document.createElement('div')
						host.appendChild(el)
						return { update: () => undefined, destroy: () => el.remove() }
					},
				},
			},
		})
		cal2.controller.nextPeriod()
		initialOpenEventForm?.()
		expect(container2.querySelector('#start-date')?.textContent).toContain(
			'Dec'
		)
		cal2.destroy()

		cal.destroy()
		expect(headerDestroyCount).toBe(1)
	})

	it('respects slots.header and slots.event mount/cleanup lifecycles', () => {
		const container = createContainer()
		let headerCleaned = 0
		let eventCleaned = 0

		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			timezone: 'UTC',
			events: [
				{
					id: 'e1',
					title: 'Custom Event',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:00:00Z',
				},
			],
			slots: {
				header: {
					mount: (el, ctx) => {
						el.textContent = `Custom Header: ${ctx.title}`
						return {
							update: (next) => {
								el.textContent = `Custom Header: ${next.title}`
							},
							destroy: () => {
								headerCleaned += 1
							},
						}
					},
				},
				event: {
					mount: (el, ctx) => {
						el.textContent = `Badge: ${ctx.event.title}`
						return {
							update: (next) => {
								el.textContent = `Badge: ${next.event.title}`
							},
							destroy: () => {
								eventCleaned += 1
							},
						}
					},
				},
			},
		})

		expect(container.textContent).toContain('Custom Header:')
		expect(container.textContent).toContain('Badge: Custom Event')

		cal.destroy()
		expect(headerCleaned).toBe(1)
		expect(eventCleaned).toBe(1)
	})

	it('expands recurring events, opens scope modal on edit/delete, creates/deletes non-recurring events, and reverts', async () => {
		const container = createContainer()
		let lastRevert: (() => void) | undefined
		const actions: string[] = []

		const cal = mountCalendar(container, {
			initialDate: '2026-11-02T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [recurrencePlugin()],
			events: [
				{
					id: 'standup',
					title: 'Daily Standup',
					start: '2026-11-02T09:00:00Z',
					end: '2026-11-02T09:30:00Z',
					rrule: {
						freq: Frequency.DAILY,
						count: 3,
						dtstart: new Date('2026-11-02T09:00:00Z'),
					},
				},
			],
			onEventsChange: (change) => {
				actions.push(change.action)
				lastRevert = change.revert
			},
		})

		expect(
			container.querySelectorAll('[data-event-id^="standup_"]').length
		).toBe(3)

		// Create new non-recurring event via dialog
		container
			.querySelector<HTMLButtonElement>('[data-testid="new-event-btn"]')
			?.click()
		const dialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		expect(dialog).not.toBeNull()
		const titleInput = dialog?.querySelector<HTMLInputElement>(
			'input[name="title"]'
		)
		if (titleInput) {
			titleInput.value = 'Created Via Preact Dialog'
			titleInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		const locInput = dialog?.querySelector<HTMLInputElement>(
			'input[name="location"]'
		)
		if (locInput) {
			locInput.value = 'Room 404'
			locInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await flushPreact()
		dialog
			?.querySelector('form')
			?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
		await flushPreact()

		expect(actions).toEqual(['add'])
		expect(container.textContent).toContain('Created Via Preact Dialog')
		const added = cal.controller
			.getState()
			.events.find((e) => e.title === 'Created Via Preact Dialog')
		expect(added?.location).toBe('Room 404')

		lastRevert?.()
		expect(container.textContent).not.toContain('Created Via Preact Dialog')

		// Updating a recurring event opens dedicated scope modal
		const recBar = container.querySelector<HTMLElement>(
			'[data-testid^="calendar-event-standup_"]'
		)
		recBar?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
		)
		const editDialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		editDialog
			?.querySelector('form')
			?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
		const scopeDialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="recurrence-edit-dialog"]'
		)
		expect(scopeDialog).not.toBeNull()
		scopeDialog
			?.querySelector<HTMLButtonElement>('[data-testid="dom-scope-all"]')
			?.click()
		expect(
			container.querySelector('[data-testid="recurrence-edit-dialog"]')
		).toBeNull()

		cal.destroy()
	})

	it('wires dialog aria-labelledby/describedby, announces navigation, and opens title date pickers', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-15T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [interactionPlugin()],
			events: [
				{
					id: 'a11y-1',
					title: 'Audit',
					start: '2026-11-15T09:00:00Z',
					end: '2026-11-15T10:00:00Z',
				},
			],
		})

		const liveRegion = container.querySelector(
			'[data-testid="calendar-live-region"]'
		)
		expect(liveRegion?.getAttribute('aria-live')).toBe('polite')
		expect(liveRegion?.textContent).toBe('')
		cal.controller.nextPeriod()
		expect(liveRegion?.textContent).toContain('December 2026')
		cal.controller.prevPeriod()

		// Title DatePicker switches month
		container
			.querySelector<HTMLButtonElement>('[data-testid="calendar-title"]')
			?.click()
		await flushPreact()
		const monthGrid = container.querySelector('[data-slot="month-grid"]')
		expect(monthGrid).not.toBeNull()
		const decBtn = Array.from(monthGrid?.querySelectorAll('button') ?? []).find(
			(b) => b.textContent === 'Dec'
		)
		decBtn?.click()
		await flushPreact()
		expect(cal.controller.getState().currentDate).toContain('2026-12-')
		expect(container.querySelector('[data-slot="month-grid"]')).toBeNull()

		cal.controller.prevPeriod()

		// Keyboard Space keyup opens edit dialog with aria-labelledby / aria-describedby
		const bar = container.querySelector<HTMLElement>(
			'[data-testid="calendar-event-a11y-1"]'
		)
		bar?.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: ' ',
				bubbles: true,
				cancelable: true,
			})
		)
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).toBeNull()
		bar?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }))
		const dialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		expect(dialog).not.toBeNull()
		const titleId = dialog?.getAttribute('aria-labelledby')
		expect(dialog?.querySelector(`#${titleId}`)?.textContent).toBe('Edit Event')
		expect(dialog?.getAttribute('aria-describedby')).toBeNull()
		expect(
			dialog?.querySelector('[data-ilamy-part="dialog-subtitle"]')
		).toBeNull()

		cal.destroy()
	})

	it('renders 500 resources in horizontal timeline within performance budget', () => {
		const container = createContainer()
		const resources: Resource[] = Array.from({ length: 500 }, (_, i) => ({
			id: `res-${i}`,
			title: `Room ${i}`,
		}))
		const events = Array.from({ length: 500 }, (_, i) => ({
			id: `ev-${i}`,
			title: `Event ${i}`,
			start: '2026-11-19T10:00:00Z',
			end: '2026-11-19T11:00:00Z',
			resourceId: `res-${i}`,
		}))

		const startedAt = performance.now()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'day',
			orientation: 'horizontal',
			timezone: 'UTC',
			resources,
			events,
		})
		const elapsedMs = performance.now() - startedAt
		expect(elapsedMs).toBeLessThan(3000)
		expect(
			container.querySelector('[data-testid="resource-header-res-499"]')
		).not.toBeNull()
		cal.destroy()
	})

	it('exports RFC 5545 iCalendar output with TZID', () => {
		const ics = exportToICalendar(
			[
				{
					id: 'ics-1',
					title: 'Board Review',
					start: '2026-11-19T14:00:00-05:00',
					end: '2026-11-19T15:00:00-05:00',
					timezone: 'America/New_York',
				},
			],
			() => [],
			{ timezone: 'America/New_York' }
		)
		expect(ics).toContain('BEGIN:VCALENDAR')
		expect(ics).toContain('DTSTART;TZID=America/New_York:20261119T140000')
		expect(ics).toContain('SUMMARY:Board Review')
	})

	it('nests every button and role=button inside a gridcell within month-view rows', () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			dayMaxEvents: 1,
			events: [
				{
					id: 'aria-1',
					title: 'Event 1',
					start: '2026-11-19T09:00:00Z',
					end: '2026-11-19T10:00:00Z',
				},
				{
					id: 'aria-2',
					title: 'Event 2',
					start: '2026-11-19T11:00:00Z',
					end: '2026-11-19T12:00:00Z',
				},
			],
		})

		const rows = container.querySelectorAll('[role="grid"] [role="row"]')
		expect(rows.length).toBeGreaterThan(1)
		for (const row of Array.from(rows)) {
			const interactive = row.querySelectorAll('button, [role="button"]')
			for (const el of Array.from(interactive)) {
				const cell = el.closest('[role="gridcell"]')
				expect(cell).not.toBeNull()
				expect(row.contains(cell)).toBe(true)
			}
		}
		cal.destroy()
	})

	it('closes an open popover before its parent dialog on sequential Escape presses', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
		})

		container
			.querySelector<HTMLElement>('[data-testid="day-cell-2026-11-19"]')
			?.click()
		await flushPreact()

		const dialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		expect(dialog).not.toBeNull()

		container.querySelector<HTMLButtonElement>('#start-date')?.click()
		await flushPreact()
		expect(
			container.querySelector('[data-ilamy-part="popover"]')
		).not.toBeNull()

		// First Escape closes only the popover; synthetic cancel does not close dialog
		document.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'Escape',
				bubbles: true,
				cancelable: true,
			})
		)
		dialog?.dispatchEvent(new Event('cancel', { cancelable: true }))
		await flushPreact()

		expect(container.querySelector('[data-ilamy-part="popover"]')).toBeNull()
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).not.toBeNull()

		document.dispatchEvent(
			new KeyboardEvent('keyup', {
				key: 'Escape',
				bubbles: true,
			})
		)
		await flushPreact()

		// Second Escape closes the dialog itself
		dialog?.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'Escape',
				bubbles: true,
				cancelable: true,
			})
		)
		await flushPreact()
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).toBeNull()

		cal.destroy()
	})

	it('emits data-start and data-end as UTC ISO strings ending with Z in month and week grids', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
		})
		await flushPreact()

		const monthCell = container.querySelector(
			'[data-testid="day-cell-2026-11-19"]'
		)
		expect(monthCell?.getAttribute('data-start')).toMatch(/Z$/)
		expect(monthCell?.getAttribute('data-end')).toMatch(/Z$/)

		cal.update({ initialView: 'week', initialDate: '2026-11-19T09:00:00Z' })
		await flushPreact()

		const weekSlot = container.querySelector(
			'[data-testid="time-slot-2026-11-19-9-0"]'
		)
		expect(weekSlot?.getAttribute('data-start')).toBe(
			'2026-11-19T09:00:00.000Z'
		)
		expect(weekSlot?.getAttribute('data-end')).toBe('2026-11-19T10:00:00.000Z')

		cal.destroy()
	})

	it('preserves base series id and rrule when editing a recurring occurrence with all scope via form', async () => {
		const updatedEvents: Array<{
			id: string | number
			title: string
			rrule?: unknown
		}> = []
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [recurrencePlugin()],
			events: [
				{
					id: 'standup',
					title: 'Daily stand-up',
					start: '2026-11-18T09:00:00Z',
					end: '2026-11-18T09:30:00Z',
					rrule: {
						freq: Frequency.DAILY,
						dtstart: new Date('2026-11-18T09:00:00Z'),
					},
				},
			],
			onEventUpdate: (evt) => updatedEvents.push(evt),
		})
		await flushPreact()

		const occurrenceBar = container.querySelector<HTMLElement>(
			'[data-testid^="calendar-event-standup_"]'
		)
		expect(occurrenceBar).not.toBeNull()
		occurrenceBar?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
		)
		await flushPreact()

		const dialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		const titleInput = dialog?.querySelector<HTMLInputElement>(
			'input[name="title"]'
		)
		expect(titleInput).not.toBeNull()
		if (titleInput) {
			titleInput.value = 'Stand-up renamed'
			titleInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await flushPreact()

		dialog
			?.querySelector('form')
			?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
		await flushPreact()

		container
			.querySelector<HTMLButtonElement>('[data-testid="dom-scope-all"]')
			?.click()
		await flushPreact()

		expect(updatedEvents).toHaveLength(1)
		expect(updatedEvents[0]?.id).toBe('standup')
		expect(updatedEvents[0]?.title).toBe('Stand-up renamed')
		expect(updatedEvents[0]?.rrule).toBeDefined()

		cal.destroy()
	})

	it('wires Stage 5A parity contracts: refetchResources, snapshot, spacing, week-number, today badge, sticky insets, and form ARIA', async () => {
		const container = createContainer()
		let resourceFetchCount = 0
		const renderedHours: string[] = []
		const renderedNow: number[] = []
		const changes: Array<{ delta?: { days: number; milliseconds: number } }> =
			[]

		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [interactionPlugin()],
			nowIndicator: true,
			weekNumbers: true,
			eventHeight: 32,
			eventSpacing: 4,
			slotProps: {
				header: { className: 'custom-cal-header' },
				viewHeader: { className: 'custom-view-header' },
				cellDisabled: { className: 'custom-disabled-cell' },
			},
			isCellDisabled: (cell) => cell.start.startsWith('2025-03-13'),
			resources: async () => {
				resourceFetchCount += 1
				return [{ id: 'r1', title: 'Room 1' }]
			},
			events: [
				{
					id: 'ev1',
					title: 'Parity Event',
					start: '2025-03-12T10:00:00Z',
					end: '2025-03-12T11:00:00Z',
					resourceId: 'r1',
				},
			],
			onEventsChange: (c) => changes.push(c),
			slots: {
				hour: {
					mount: (el, ctx) => {
						el.textContent = `H:${ctx.date.slice(11, 13)}`
						renderedHours.push(ctx.date)
						return {
							update: (next) => {
								el.textContent = `H:${next.date.slice(11, 13)}`
							},
							destroy: () => undefined,
						}
					},
				},
				currentTimeIndicator: {
					mount: (el, ctx) => {
						el.textContent = `NOW:${Math.round(ctx.progress)}`
						renderedNow.push(ctx.progress)
						return {
							update: (next) => {
								el.textContent = `NOW:${Math.round(next.progress)}`
							},
							destroy: () => undefined,
						}
					},
				},
			},
		})
		await flushPreact()

		expect(
			container.querySelector('[data-testid="ilamy-calendar"]')
		).not.toBeNull()
		expect(
			container
				.querySelector('[data-testid="calendar-header"]')
				?.classList.contains('custom-cal-header')
		).toBe(true)
		expect(
			container
				.querySelector('[data-ilamy-slot="grid-header"]')
				?.classList.contains('custom-view-header')
		).toBe(true)
		expect(
			container.querySelector('[data-testid="resource-header-r1"]')
		).not.toBeNull()
		expect(
			container
				.querySelector('[data-testid="day-cell-2025-03-13"]')
				?.classList.contains('custom-disabled-cell')
		).toBe(true)

		// refetchResources & snapshot subscriptions work
		const beforeFetch = resourceFetchCount
		cal.refetchResources()
		await flushPreact()
		expect(resourceFetchCount).toBe(beforeFetch + 1)

		let snapCount = 0
		const unsubSnap = cal.subscribeSnapshot(() => {
			snapCount += 1
		})
		cal.updateEvent('ev1', { title: 'Renamed Event' })
		expect(snapCount).toBeGreaterThanOrEqual(1)
		expect(changes.at(-1)?.delta).toEqual({ days: 0, milliseconds: 0 })
		unsubSnap()

		// Clear resources -> regular month view shows month-header & 6 week numbers; then switch to week
		cal.update({ resources: undefined, initialView: 'month' })
		await flushPreact()
		expect(
			container
				.querySelector('[data-testid="month-header"]')
				?.classList.contains('custom-view-header')
		).toBe(true)
		expect(
			container.querySelectorAll('[data-testid="week-number"]').length
		).toBe(6)

		// Switch to week view and check week-number ('local' default = 11), sticky vars, and renderHour
		cal.update({ resources: undefined, initialView: 'week' })
		await flushPreact()
		expect(
			container.querySelector('[data-testid="week-number"]')?.textContent
		).toBe('11')
		expect(renderedHours.length).toBe(24)
		const scrollVp = container.querySelector<HTMLElement>(
			'[data-ilamy-slot="grid-scroll"]'
		)
		expect(scrollVp?.style.getPropertyValue('--ilamy-sticky-left')).not.toBe('')
		expect(scrollVp?.style.getPropertyValue('--ilamy-sticky-top')).not.toBe('')

		// Form dialog searchable time-picker & mini-calendar ARIA contracts
		cal.openEventForm()
		await flushPreact()
		expect(cal.getSnapshot().isEventFormOpen).toBe(true)
		const startTimeBtn = container.querySelector<HTMLButtonElement>(
			'[data-testid="time-picker-start-time"]'
		)
		expect(startTimeBtn?.getAttribute('role')).toBe('combobox')
		expect(startTimeBtn?.getAttribute('aria-controls')).toBeNull()
		expect(startTimeBtn?.getAttribute('aria-expanded')).toBe('false')
		startTimeBtn?.click()
		await flushPreact()
		expect(startTimeBtn?.getAttribute('aria-expanded')).toBe('true')
		const searchInput = container.querySelector<HTMLInputElement>(
			'[data-ilamy-part="time-picker-search"] input'
		)
		expect(searchInput?.getAttribute('placeholder')).toBe('Search time...')
		expect(
			container.querySelectorAll('[data-ilamy-part="time-picker-list"] button')
				.length
		).toBe(96)
		if (searchInput) {
			searchInput.value = '4:00 PM'
			searchInput.dispatchEvent(new Event('input', { bubbles: true }))
			await flushPreact()
			const filtered = container.querySelectorAll(
				'[data-ilamy-part="time-picker-list"] button'
			)
			expect(filtered.length).toBe(1)
			expect(filtered[0]?.textContent).toBe('4:00 PM')

			searchInput.value = 'zzz'
			searchInput.dispatchEvent(new Event('input', { bubbles: true }))
			await flushPreact()
			expect(
				container.querySelector('[data-ilamy-part="time-picker-empty"]')
					?.textContent
			).toBe('N/A')
		}

		const startDateBtn = container.querySelector<HTMLButtonElement>(
			'[data-testid="date-picker-start-date"]'
		)
		startDateBtn?.click()
		await flushPreact()
		const calPopup = container.querySelector('[data-slot="calendar"]')
		expect(calPopup?.querySelector('[role="grid"]')).not.toBeNull()
		const dayBtn = calPopup?.querySelector<HTMLButtonElement>(
			'button[data-day-key="2025-03-12"]'
		)
		expect(dayBtn?.getAttribute('aria-label')).toMatch(/2025/)
		dayBtn?.focus()
		dayBtn?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
		)
		expect(document.activeElement?.getAttribute('data-day-key')).toBe(
			'2025-03-13'
		)

		cal.closeEventForm()
		expect(cal.getSnapshot().isEventFormOpen).toBe(false)
		expect(renderedNow.length).toBeGreaterThanOrEqual(0)
		cal.destroy()
	})

	it('keeps end after start across edges/midnight and preserves untouched all-day ranges on edit', async () => {
		const start = parseDate('2025-03-12T00:00:00Z', 'UTC')!
		const sameDayMovedEnd = keepEndAfterStart(
			{
				allDay: false,
				startDate: start,
				endDate: start,
				startTime: { hour: 9, minute: 0 },
				endTime: { hour: 8, minute: 0 },
			},
			'end',
			60,
			'UTC'
		)
		expect(sameDayMovedEnd.startTime).toEqual({ hour: 7, minute: 0 })
		expect(sameDayMovedEnd.endTime).toEqual({ hour: 8, minute: 0 })

		const crossMidnight = keepEndAfterStart(
			{
				allDay: false,
				startDate: start,
				endDate: start,
				startTime: { hour: 23, minute: 30 },
				endTime: { hour: 10, minute: 0 },
			},
			'start',
			60,
			'UTC'
		)
		expect(crossMidnight.endDate.day).toBe(13)
		expect(crossMidnight.endTime).toEqual({ hour: 0, minute: 30 })

		const allDayPull = keepEndAfterStart(
			{
				allDay: true,
				startDate: parseDate('2025-03-20T00:00:00Z', 'UTC')!,
				endDate: start,
				startTime: { hour: 0, minute: 0 },
				endTime: { hour: 0, minute: 0 },
			},
			'start',
			60,
			'UTC'
		)
		expect(allDayPull.endDate.day).toBe(20)

		const container = createContainer()
		const updatedRows: Array<{ start: string; end: string; title: string }> = []
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'month',
			timezone: 'America/New_York',
			events: [
				{
					id: 'holiday-1',
					title: 'Public holiday',
					start: '2025-03-12T00:00:00.000Z',
					end: '2025-03-13T00:00:00.000Z',
					allDay: true,
				},
			],
			onEventUpdate: (ev) => {
				updatedRows.push({ start: ev.start, end: ev.end, title: ev.title })
			},
		})
		await flushPreact()
		const before = cal.getSnapshot().rawEvents[0]!
		cal.openEventForm({ id: 'holiday-1' })
		await flushPreact()
		const titleInput = container.querySelector<HTMLInputElement>(
			'form input[name="title"]'
		)
		if (titleInput) {
			titleInput.value = 'Retreat'
			titleInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await flushPreact()
		container
			.querySelector<HTMLButtonElement>('[data-testid="dom-event-save-btn"]')
			?.click()
		await flushPreact()
		expect(updatedRows).toEqual([
			{
				title: 'Retreat',
				start: before.start,
				end: before.end,
			},
		])
		cal.destroy()
	})

	it('derives delta and endDelta from appliedUpdates when recurrence all-scope overrides drag day shift', () => {
		const targetEvent = {
			id: 'W_2025-03-12',
			title: 'Weekly',
			start: '2025-03-12T09:00:00.000Z',
			end: '2025-03-12T09:30:00.000Z',
		}
		const primary = {
			id: 'W',
			title: 'Weekly',
			start: '2025-03-05T10:00:00.000Z',
			end: '2025-03-05T10:30:00.000Z',
		}
		const result = resolveCommittedDeltas({
			event: targetEvent,
			primary,
			appliedUpdates: {
				start: '2025-03-12T10:00:00.000Z',
				end: '2025-03-12T10:30:00.000Z',
			},
			deltas: {
				delta: { days: 1, milliseconds: 3_600_000 },
				endDelta: { days: 1, milliseconds: 3_600_000 },
			},
			timezone: 'UTC',
		})
		expect(result).toEqual({
			delta: { days: 0, milliseconds: 3_600_000 },
			endDelta: { days: 0, milliseconds: 3_600_000 },
		})
	})

	it('deduplicates resourcesSet, shares combined loading, and preserves resource layout while pending', async () => {
		const container = createContainer()
		const reportedSets: string[][] = []
		const loadingFlips: boolean[] = []
		let resolveRes!: (rows: Resource[]) => void
		let resolveEv!: (
			rows: Array<{ id: string; title: string; start: string; end: string }>
		) => void

		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			orientation: 'vertical',
			loading: (next) => loadingFlips.push(next),
			resourcesSet: (rows) => reportedSets.push(rows.map((r) => String(r.id))),
			events: () =>
				new Promise((resolve) => {
					resolveEv = resolve
				}),
			resources: () =>
				new Promise((resolve) => {
					resolveRes = resolve
				}),
		})

		expect(loadingFlips).toEqual([true])
		expect(reportedSets).toEqual([])
		expect(
			container.querySelector('[data-testid="week-view-header"]')
		).toBeNull()
		expect(container.querySelector('[data-time-column="true"]')).toBeNull()

		resolveRes([
			{ id: 'r1', title: 'Room A' },
			{ id: 'r2', title: 'Room B' },
		])
		await flushPreact()
		expect(loadingFlips).toEqual([true])
		expect(reportedSets).toEqual([['r1', 'r2']])
		expect(
			container.querySelectorAll('[data-testid="resource-header-r1"]').length
		).toBe(1)

		resolveEv([])
		await flushPreact()
		expect(loadingFlips).toEqual([true, false])

		cal.update({
			events: [],
			resources: [
				{ id: 'r1', title: 'Room A' },
				{ id: 'r2', title: 'Room B' },
			],
		})
		await flushPreact()
		expect(reportedSets).toEqual([['r1', 'r2']])

		cal.update({
			resources: [{ id: 'r1', title: 'Room A' }],
		})
		await flushPreact()
		expect(reportedSets).toEqual([['r1', 'r2'], ['r1']])
		cal.destroy()
	})

	it('groups horizontal hourly resource week rows into per-day events-layer containers and wraps default bar content', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			orientation: 'horizontal',
			weekViewGranularity: 'hourly',
			resources: [{ id: 'r1', title: 'Room A' }],
			events: [
				{
					id: 'short-w',
					title: 'Quick check',
					start: '2025-03-12T09:00:00.000Z',
					end: '2025-03-12T09:01:00.000Z',
					resourceId: 'r1',
				},
			],
		})
		await flushPreact()
		const row = container.querySelector('[data-ilamy-part="res-h-row"]')
		const layers =
			row?.querySelectorAll('[data-ilamy-part="events-layer"]') ?? []
		expect(layers.length).toBe(7)
		const bar = container.querySelector(
			'[data-testid="calendar-event-short-w"]'
		)
		expect(
			bar?.querySelector('[data-ilamy-part="event-bar-content"]')
		).not.toBeNull()
		expect(bar?.querySelector('[data-ilamy-part="event-label"]')).not.toBeNull()
		expect(Number(bar?.getAttribute('data-width'))).toBeCloseTo(
			(0.4 / 24) * 100,
			6
		)
		cal.destroy()
	})

	it('renders a multi-day all-day event spanning hidden days as a single overlay bar in week view', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			firstDayOfWeek: 'monday',
			hiddenDays: ['thursday'],
			events: [
				{
					id: 'all-day-span',
					title: 'Midweek Offsite',
					start: '2025-03-12T00:00:00.000Z',
					end: '2025-03-15T00:00:00.000Z',
					allDay: true,
				},
			],
		})
		await flushPreact()
		const overlayBars = container.querySelectorAll(
			'[data-ilamy-part="all-day-events-overlay"] [data-testid="calendar-event-all-day-span"]'
		)
		expect(overlayBars.length).toBe(1)
		// 6 visible days in the week (Thursday hidden); Wednesday + Friday = 2 of 6 columns
		expect(Number(overlayBars[0]?.getAttribute('data-width'))).toBeCloseTo(
			(2 / 6) * 100,
			5
		)
		cal.destroy()
	})

	it('renders vertical daily resource week as a multi-day daily grid and hourly resource headers with sticky day labels', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			orientation: 'vertical',
			weekViewGranularity: 'daily',
			resources: [
				{ id: 'r1', title: 'Room A' },
				{ id: 'r2', title: 'Room B' },
			],
			events: [
				{
					id: 'survey',
					title: 'Site survey',
					start: '2025-03-09T00:00:00.000Z',
					end: '2025-03-13T00:00:00.000Z',
					allDay: true,
					resourceId: 'r1',
				},
			],
		})
		await flushPreact()
		expect(
			container.querySelector('[data-testid="dom-week-view"]')
		).not.toBeNull()
		expect(container.querySelector('[data-testid="all-day-row"]')).toBeNull()
		expect(
			container.querySelectorAll('[data-testid="calendar-event-survey"]').length
		).toBe(1)

		cal.update({
			orientation: 'horizontal',
			weekViewGranularity: 'hourly',
		})
		await flushPreact()
		expect(
			container.querySelectorAll('[data-ilamy-part="res-h-day-label"]').length
		).toBe(7)
		cal.destroy()
	})

	it('preserves resourceIds and leaves resourceId unset when renaming a cross-resource event without changing resource', async () => {
		const container = createContainer()
		const updates: Array<{
			resourceId?: string | number
			resourceIds?: Array<string | number>
			title: string
		}> = []
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			resources: [
				{ id: 'v1', title: 'R1' },
				{ id: 'v3', title: 'R3' },
				{ id: 'v28', title: 'R28' },
			],
			events: [
				{
					id: 'multi-1',
					title: 'Multi',
					start: '2025-03-12T09:00:00.000Z',
					end: '2025-03-12T10:00:00.000Z',
					resourceIds: ['v1', 'v3', 'v28'],
				},
			],
			onEventUpdate: (ev) => {
				updates.push({
					title: ev.title,
					resourceId: ev.resourceId,
					resourceIds: ev.resourceIds,
				})
			},
		})
		await flushPreact()
		cal.openEventForm({ id: 'multi-1' })
		await flushPreact()
		const titleInput = container.querySelector<HTMLInputElement>(
			'form input[name="title"]'
		)
		if (titleInput) {
			titleInput.value = 'Multi renamed'
			titleInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await flushPreact()
		container
			.querySelector<HTMLButtonElement>('[data-testid="dom-event-save-btn"]')
			?.click()
		await flushPreact()
		expect(updates).toEqual([
			{
				title: 'Multi renamed',
				resourceId: undefined,
				resourceIds: ['v1', 'v3', 'v28'],
			},
		])
		cal.destroy()
	})

	it('emits zero endDelta when resolveCommittedDeltas runs on appliedUpdates without pointer deltas and sizes month cells compactly', async () => {
		const targetEvent = {
			id: 'series_2025-03-12',
			title: 'Stand-up',
			start: '2025-03-12T09:00:00.000Z',
			end: '2025-03-12T10:00:00.000Z',
		}
		const primary = {
			id: 'series',
			title: 'Team sync',
			start: '2025-03-10T09:00:00.000Z',
			end: '2025-03-10T10:00:00.000Z',
		}
		expect(
			resolveCommittedDeltas({
				event: targetEvent,
				primary,
				appliedUpdates: {
					start: '2025-03-12T09:00:00.000Z',
					end: '2025-03-12T10:00:00.000Z',
				},
				deltas: undefined,
				timezone: 'UTC',
			})
		).toEqual({
			delta: { days: 0, milliseconds: 0 },
			endDelta: { days: 0, milliseconds: 0 },
		})

		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			events: [],
		})
		await flushPreact()
		const cell = container.querySelector<HTMLElement>(
			'[data-testid="day-cell-2025-03-24"]'
		)
		expect(cell?.style.minHeight).toBe('60px')
		cal.destroy()
	})

	it('clears both inline slot backgroundColor and color when event uses Tailwind color classes', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			slotProps: {
				eventBar: {
					style: {
						backgroundColor: '#f1f5f9',
						color: '#0f172a',
					},
				},
			},
			events: [
				{
					id: 'rose-class-event',
					title: 'Urgent review',
					start: '2025-03-12T09:00:00.000Z',
					end: '2025-03-12T10:00:00.000Z',
					backgroundColor: 'bg-rose-600',
					color: 'text-white',
				},
			],
		})
		await flushPreact()
		const bar = container.querySelector<HTMLElement>(
			'[data-testid="calendar-event-rose-class-event"]'
		)
		expect(bar?.className).toContain('bg-rose-600')
		expect(bar?.className).toContain('text-white')
		expect(bar?.style.backgroundColor).toBe('')
		expect(bar?.style.color).toBe('')
		cal.destroy()
	})

	it('applies slotProps.navButton to new-event-btn and restricts viewButtonActive to active view tabs', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			slotProps: {
				navButton: { className: 'custom-nav-btn' },
				viewButton: { className: 'custom-view-btn' },
				viewButtonActive: { className: 'custom-active-view-btn' },
			},
		})
		await flushPreact()

		const newBtn = container.querySelector<HTMLElement>(
			'[data-testid="new-event-btn"]'
		)
		const activeViewBtn = container.querySelector<HTMLElement>(
			'[data-testid="view-btn-month"]'
		)
		const inactiveViewBtn = container.querySelector<HTMLElement>(
			'[data-testid="view-btn-week"]'
		)

		expect(newBtn?.className).toContain('custom-nav-btn')
		expect(newBtn?.className).not.toContain('custom-active-view-btn')
		expect(activeViewBtn?.className).toContain('custom-active-view-btn')
		expect(inactiveViewBtn?.className).toContain('custom-view-btn')
		expect(inactiveViewBtn?.className).not.toContain('custom-active-view-btn')
		cal.destroy()
	})

	it('routes slots.eventForm onUpdate and onDelete on recurring events through slots.recurrenceScopeDialog', async () => {
		const container = createContainer()
		let latestFormCtx: EventFormSlotContext | null = null
		const scopePrompts: Array<{ open: boolean; operation: string }> = []

		const cal = mountCalendar(container, {
			initialDate: '2025-03-12T00:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [recurrencePlugin()],
			events: [
				{
					id: 'series-1',
					title: 'Daily Standup',
					start: '2025-03-10T09:00:00.000Z',
					end: '2025-03-10T10:00:00.000Z',
					rrule: {
						freq: Frequency.DAILY,
						interval: 1,
						dtstart: new Date('2025-03-10T09:00:00.000Z'),
					},
				},
			],
			slots: {
				eventForm: {
					mount: (_host, props) => {
						latestFormCtx = props
						return {
							update: (nextProps) => {
								latestFormCtx = nextProps
							},
							destroy: () => {
								latestFormCtx = null
							},
						}
					},
				},
				recurrenceScopeDialog: {
					mount: (_host, props) => {
						if (props.open) {
							scopePrompts.push({
								open: props.open,
								operation: props.operation,
							})
						}
						return {
							update: (nextProps) => {
								if (nextProps.open) {
									scopePrompts.push({
										open: nextProps.open,
										operation: nextProps.operation,
									})
								}
							},
							destroy: () => {},
						}
					},
				},
			},
		})
		await flushPreact()

		const bar = container.querySelector<HTMLElement>(
			'[data-testid^="calendar-event-"]'
		)
		bar?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
		)
		await flushPreact()
		const formCtx = latestFormCtx as EventFormSlotContext | null
		expect(formCtx?.open).toBe(true)
		const targetId = formCtx?.event?.id
		expect(targetId).toBeTruthy()

		if (targetId !== undefined) {
			formCtx?.onUpdate(targetId, { title: 'Updated Standup' })
			formCtx?.onClose()
		}
		await flushPreact()

		expect(scopePrompts.some((p) => p.operation === 'edit')).toBe(true)
		cal.destroy()
	})

	it('marks week rows with data-week-hover and data-selected-week only when highlightedWeek is active', async () => {
		const container = document.createElement('div')
		const cal = mountCalendar(container, {
			initialView: 'week',
			initialDate: '2025-03-12T12:00:00.000Z',
			timezone: 'UTC',
		})
		await flushPreact()

		container
			.querySelector<HTMLButtonElement>('[data-testid="calendar-title"]')
			?.click()
		await flushPreact()

		const weekRows = Array.from(
			container.querySelectorAll<HTMLTableRowElement>(
				'[data-slot="calendar"] tbody tr[data-ilamy-part="picker-week"]'
			)
		)
		expect(weekRows).toHaveLength(6)
		expect(
			weekRows.every((row) => row.getAttribute('data-week-hover') === 'true')
		).toBe(true)
		const selectedWeekRows = weekRows.filter(
			(row) => row.getAttribute('data-selected-week') === 'true'
		)
		expect(selectedWeekRows).toHaveLength(1)
		expect(
			selectedWeekRows[0]?.querySelector('button[data-day-key="2025-03-12"]')
		).not.toBeNull()

		document.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
		)
		cal.controller.setView('day')
		await flushPreact()

		container
			.querySelector<HTMLButtonElement>('[data-testid="calendar-title"]')
			?.click()
		await flushPreact()

		const dayRows = Array.from(
			container.querySelectorAll<HTMLTableRowElement>(
				'[data-slot="calendar"] tbody tr[data-ilamy-part="picker-week"]'
			)
		)
		expect(dayRows).toHaveLength(6)
		expect(
			dayRows.every((row) => row.getAttribute('data-week-hover') === null)
		).toBe(true)
		expect(
			dayRows.every((row) => row.getAttribute('data-selected-week') === null)
		).toBe(true)

		cal.destroy()
	})

	it('renders horizontal resource month without per-row day numbers and vertical resource day with colored headers and no date sublabels', async () => {
		const todayIso = new Date().toISOString()
		const resources = [
			{
				id: 'room-a',
				title: 'Conference Room A',
				backgroundColor: '#dbeafe',
				color: '#1e3a8a',
			},
			{
				id: 'room-b',
				title: 'Conference Room B',
				backgroundColor: '#dcfce7',
				color: '#166534',
			},
		]
		const hContainer = document.createElement('div')
		const hCal = mountCalendar(hContainer, {
			initialView: 'month',
			initialDate: todayIso,
			timezone: 'UTC',
			orientation: 'horizontal',
			resources,
		})
		await flushPreact()

		expect(
			hContainer.querySelector('[data-ilamy-part="header-corner"]')?.textContent
		).toBe('Resources')
		expect(
			hContainer.querySelectorAll('[data-ilamy-part="cell-day-num"]').length
		).toBe(0)
		expect(
			hContainer.querySelectorAll('[data-testid="day-number-today"]').length
		).toBe(1)
		expect(
			hContainer.querySelectorAll('[data-ilamy-part="res-h-frame"]').length
		).toBe(1)
		hCal.destroy()

		const vContainer = document.createElement('div')
		const vCal = mountCalendar(vContainer, {
			initialView: 'day',
			initialDate: todayIso,
			timezone: 'UTC',
			orientation: 'vertical',
			resources,
		})
		await flushPreact()

		const headerA = vContainer.querySelector<HTMLElement>(
			'[data-testid="resource-header-room-a"]'
		)
		expect(headerA?.style.backgroundColor).toBeTruthy()
		expect(headerA?.style.color).toBeTruthy()
		expect(
			headerA?.querySelector('[data-testid="day-number-today"]')
		).toBeNull()
		vCal.destroy()
	})

	it('renders a floating overlay scrollbar when grid-scroll overflows and updates scrollTop on thumb drag', async () => {
		const origRo = globalThis.ResizeObserver
		let roCallback: (() => void) | undefined
		globalThis.ResizeObserver = class {
			constructor(cb: () => void) {
				roCallback = cb
			}
			observe() {}
			disconnect() {}
			unobserve() {}
		} as unknown as typeof ResizeObserver

		try {
			const container = document.createElement('div')
			const cal = mountCalendar(container, {
				initialView: 'week',
				initialDate: new Date().toISOString(),
				timezone: 'UTC',
			})
			await flushPreact()

			const gridBody = container.querySelector<HTMLElement>(
				'[data-ilamy-slot="grid"]'
			)
			const viewport = container.querySelector<HTMLElement>(
				'[data-ilamy-slot="grid-scroll"]'
			)
			expect(gridBody).not.toBeNull()
			expect(viewport).not.toBeNull()

			if (gridBody && viewport) {
				Object.defineProperty(viewport, 'clientHeight', {
					configurable: true,
					value: 300,
				})
				Object.defineProperty(viewport, 'scrollHeight', {
					configurable: true,
					value: 1200,
				})
				Object.defineProperty(viewport, 'clientWidth', {
					configurable: true,
					value: 800,
				})
				Object.defineProperty(viewport, 'scrollWidth', {
					configurable: true,
					value: 800,
				})
				viewport.scrollTop = 0
				roCallback?.()
				await flushPreact()

				const scrollbar = gridBody.querySelector<HTMLElement>(
					'[data-ilamy-part="floating-scrollbar"][data-orientation="vertical"]'
				)
				const thumb = scrollbar?.querySelector<HTMLElement>(
					'[data-ilamy-part="floating-scrollbar-thumb"]'
				)
				expect(scrollbar).not.toBeNull()
				expect(thumb).not.toBeNull()

				thumb?.dispatchEvent(
					new PointerEvent('pointerdown', {
						bubbles: true,
						pointerId: 1,
						clientY: 10,
					})
				)
				thumb?.dispatchEvent(
					new PointerEvent('pointermove', {
						bubbles: true,
						pointerId: 1,
						clientY: 110,
					})
				)
				thumb?.dispatchEvent(
					new PointerEvent('pointerup', {
						bubbles: true,
						pointerId: 1,
						clientY: 110,
					})
				)
				expect(viewport.scrollTop).toBeGreaterThan(0)
			}

			cal.destroy()
		} finally {
			globalThis.ResizeObserver = origRo
		}
	})

	it('hides plugin views without supportsResources from ViewSwitcher and ViewMenu when resources are present', async () => {
		const container = createContainer()
		const customResourceViewPlugin: CalendarPlugin = {
			name: 'custom-timeline',
			views: [
				{
					name: 'timeline',
					label: 'Timeline',
					supportsResources: true,
					range: (date) => ({ start: date, end: date }),
				},
			],
		}
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			timezone: 'UTC',
			resources: [{ id: 'r1', title: 'Room A' }],
			plugins: [yearPlugin(), agendaPlugin(), customResourceViewPlugin],
		})

		expect(
			container.querySelector('[data-testid="view-btn-day"]') !== null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-btn-week"]') !== null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-btn-month"]') !== null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-btn-timeline"]') !== null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-btn-year"]') === null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-btn-agenda"]') === null
		).toBe(true)

		const menuBtn = container.querySelector<HTMLButtonElement>(
			'[data-testid="view-menu-btn"]'
		)
		menuBtn?.click()
		await flushPreact()
		expect(
			container.querySelector('[data-testid="view-menu-item-timeline"]') !==
				null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-menu-item-year"]') === null
		).toBe(true)
		expect(
			container.querySelector('[data-testid="view-menu-item-agenda"]') === null
		).toBe(true)

		cal.destroy()
	})

	it('does not scroll away from 00:00 when neither scrollTime nor scrollToNow is provided', async () => {
		const origRect = Element.prototype.getBoundingClientRect
		Element.prototype.getBoundingClientRect = function () {
			const hourAttr = this.getAttribute('data-hour')
			if (hourAttr !== null) {
				const hour = Number(hourAttr)
				const pos = hour * 60
				return {
					top: pos,
					left: pos,
					width: 60,
					height: 60,
					right: pos + 60,
					bottom: pos + 60,
					x: pos,
					y: pos,
					toJSON: () => ({}),
				} as DOMRect
			}
			return origRect.call(this)
		}

		try {
			const weekContainer = createContainer()
			const weekCal = mountCalendar(weekContainer, {
				initialDate: '2026-11-19T09:00:00Z',
				initialView: 'week',
				timezone: 'UTC',
			})
			await flushPreact()
			const weekVp = weekContainer.querySelector<HTMLElement>(
				'[data-ilamy-slot="grid-scroll"]'
			)
			expect(weekVp).not.toBeNull()
			expect(weekVp?.scrollTop ?? -1).toBe(0)
			weekCal.destroy()

			const resContainer = createContainer()
			const resCal = mountCalendar(resContainer, {
				initialDate: '2026-11-19T09:00:00Z',
				initialView: 'day',
				orientation: 'horizontal',
				resources: [{ id: 'r1', title: 'Room A' }],
				timezone: 'UTC',
			})
			await flushPreact()
			const resVp = resContainer.querySelector<HTMLElement>(
				'[data-ilamy-slot="grid-scroll"]'
			)
			expect(resVp).not.toBeNull()
			expect(resVp?.scrollLeft ?? -1).toBe(0)
			resCal.destroy()
		} finally {
			Element.prototype.getBoundingClientRect = origRect
		}
	})

	it('marks single-day banner with data-last-col so day-header separator rules never double the right border', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-12-01T09:00:00Z',
			initialView: 'day',
			timezone: 'UTC',
		})
		await flushPreact()
		const banner = container.querySelector('[data-ilamy-part="day-banner"]')
		expect(banner).not.toBeNull()
		expect(banner?.getAttribute('data-last-col')).toBe('true')
		cal.destroy()
	})

	it('renders continuation stripes on truncated horizontal segments even when unstyled is true', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-18T00:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			unstyled: true,
			events: [
				{
					id: 'span-unstyled',
					title: 'Multi-week event',
					start: '2026-11-12T00:00:00Z',
					end: '2026-11-17T00:00:00Z',
					allDay: true,
				},
				{
					id: 'single-unstyled',
					title: 'Single day event',
					start: '2026-11-19T00:00:00Z',
					end: '2026-11-20T00:00:00Z',
					allDay: true,
				},
			],
		})
		await flushPreact()

		const spanBars = container.querySelectorAll(
			'[data-testid="calendar-event-span-unstyled"]'
		)
		expect(spanBars.length).toBe(2)

		const firstSeg = spanBars[0]
		const secondSeg = spanBars[1]
		expect(
			firstSeg?.querySelector(
				'[data-ilamy-part="continuation-stripe"][data-edge="end"]'
			)
		).not.toBeNull()
		expect(
			firstSeg?.querySelector(
				'[data-ilamy-part="continuation-stripe"][data-edge="start"]'
			)
		).toBeNull()
		expect(
			firstSeg
				?.querySelector('[data-ilamy-part="event-bar-content"]')
				?.getAttribute('data-has-end-stripe')
		).toBe('true')

		expect(
			secondSeg?.querySelector(
				'[data-ilamy-part="continuation-stripe"][data-edge="start"]'
			)
		).not.toBeNull()
		expect(
			secondSeg?.querySelector(
				'[data-ilamy-part="continuation-stripe"][data-edge="end"]'
			)
		).toBeNull()
		expect(
			secondSeg
				?.querySelector('[data-ilamy-part="event-bar-content"]')
				?.getAttribute('data-has-start-stripe')
		).toBe('true')

		const singleBar = container.querySelector(
			'[data-testid="calendar-event-single-unstyled"]'
		)
		expect(singleBar).not.toBeNull()
		expect(
			singleBar?.querySelectorAll('[data-ilamy-part="continuation-stripe"]')
				.length
		).toBe(0)

		cal.destroy()
	})

	it('renders slots.hour in horizontal resource hourly view and reverts when cleared', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'week',
			orientation: 'horizontal',
			weekViewGranularity: 'hourly',
			timezone: 'UTC',
			resources: [{ id: 'r1', title: 'Room 1' }],
			slots: {
				hour: {
					mount: (el, ctx) => {
						const span = document.createElement('span')
						span.dataset.testid = 'res-custom-hour'
						span.textContent = `RH:${ctx.date.slice(11, 13)}`
						el.appendChild(span)
						return {
							update: (next) => {
								span.textContent = `RH:${next.date.slice(11, 13)}`
							},
							destroy: () => span.remove(),
						}
					},
				},
			},
		})
		await flushPreact()

		expect(
			container.querySelectorAll('[data-testid="res-custom-hour"]').length
		).toBeGreaterThan(0)
		expect(
			container.querySelector('[data-testid="res-custom-hour"]')?.textContent
		).toMatch(/^RH:\d{2}$/)

		cal.update({ slots: undefined })
		await flushPreact()

		expect(
			container.querySelectorAll('[data-testid="res-custom-hour"]').length
		).toBe(0)
		cal.destroy()
	})

	it('suppresses default edit/create dialogs when onEventClick or onCellClick is provided across views and keyboard/more-events (A1)', async () => {
		const clickedEvents: string[] = []
		const clickedCells: string[] = []

		// 1. Keyboard + mouse on EventBar with onEventClick -> no dialog
		const c1 = createContainer()
		const cal1 = mountCalendar(c1, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			dayMaxEvents: 1,
			events: [
				{
					id: 'ev-a1-1',
					title: 'First Event',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:00:00Z',
				},
				{
					id: 'ev-a1-2',
					title: 'Second Event',
					start: '2026-11-19T12:00:00Z',
					end: '2026-11-19T13:00:00Z',
				},
			],
			onEventClick: (ev) => clickedEvents.push(String(ev.id)),
			onCellClick: (cell) => clickedCells.push(cell.start),
		})
		await flushPreact()

		const bar = c1.querySelector<HTMLElement>(
			'[data-testid="calendar-event-ev-a1-1"]'
		)
		bar?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
		)
		await flushPreact()
		expect(clickedEvents).toEqual(['ev-a1-1'])
		expect(c1.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()

		const dayCell = c1.querySelector<HTMLElement>(
			'[data-testid="day-cell-2026-11-20"]'
		)
		dayCell?.click()
		await flushPreact()
		expect(clickedCells).toHaveLength(1)
		expect(c1.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()

		// Open MoreEventsDialog and click a pill -> onEventClick suppresses form
		const moreBtn = c1.querySelector<HTMLButtonElement>(
			'[data-testid="more-events-2026-11-19"]'
		)
		moreBtn?.click()
		await flushPreact()
		const dialogPill = c1.querySelector<HTMLElement>(
			'[data-testid="dom-overflow-dialog"] [data-testid="all-events-dialog-event-ev-a1-2"]'
		)
		dialogPill?.click()
		await flushPreact()
		expect(clickedEvents).toEqual(['ev-a1-1', 'ev-a1-2'])
		expect(c1.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()
		cal1.destroy()

		// 2. Week all-day & timed slots with onCellClick -> no dialog
		const weekCells: string[] = []
		const c2 = createContainer()
		const cal2 = mountCalendar(c2, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			onCellClick: (cell) => weekCells.push(cell.start),
		})
		await flushPreact()
		c2.querySelector<HTMLElement>('[data-ilamy-part="all-day-cell"]')?.click()
		await flushPreact()
		expect(weekCells).toHaveLength(1)
		expect(c2.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()
		c2.querySelector<HTMLElement>('[data-ilamy-part="time-slot"]')?.click()
		await flushPreact()
		expect(weekCells).toHaveLength(2)
		expect(c2.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()
		cal2.destroy()

		// 3. Without onEventClick / onCellClick -> dialog opens normally
		const c3 = createContainer()
		const cal3 = mountCalendar(c3, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			events: [
				{
					id: 'ev-open',
					title: 'Open Default',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:00:00Z',
				},
			],
		})
		await flushPreact()
		c3.querySelector<HTMLElement>(
			'[data-testid="calendar-event-ev-open"]'
		)?.click()
		await flushPreact()
		expect(c3.querySelector('[data-testid="dom-event-dialog"]')).not.toBeNull()
		cal3.destroy()
	})

	it('keeps + New button visible and working when disableCellClick is true (A12)', async () => {
		const container = createContainer()
		const clickedCells: string[] = []
		const cal = mountCalendar(container, {
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			disableCellClick: true,
			onCellClick: (cell) => clickedCells.push(cell.start),
		})
		await flushPreact()

		container
			.querySelector<HTMLElement>('[data-testid="day-cell-2026-11-19"]')
			?.click()
		await flushPreact()
		expect(clickedCells).toEqual([])
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).toBeNull()

		const newBtn = container.querySelector<HTMLButtonElement>(
			'[data-testid="new-event-btn"]'
		)
		expect(newBtn).not.toBeNull()
		newBtn?.click()
		await flushPreact()
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).not.toBeNull()
		cal.destroy()
	})

	it('applies C1 fixes: getCellClassName on DailyResourceDayCell & AllDayRow, disabled/nonBusiness on AllDayRow, dayHeaderFormat & segment on VerticalResourceDayGrid, and slotProps.nowIndicator on HorizontalNowLine', async () => {
		// 1. VerticalResourceDayGrid: getCellClassName, dayHeaderFormat, segment truncation
		const c1 = createContainer()
		const seenSegments: Array<{
			id: string
			isStart: boolean
			isEnd: boolean
		}> = []
		const cal1 = mountCalendar(c1, {
			initialDate: '2026-03-04T09:00:00Z',
			initialView: 'week',
			orientation: 'vertical',
			timezone: 'UTC',
			locale: 'en',
			dayHeaderFormat: { weekday: 'long' },
			resources: [{ id: 'r1', title: 'Room 1' }],
			events: [
				{
					id: 'trunc-ev',
					title: 'Truncated Start',
					start: '2026-02-25T00:00:00Z',
					end: '2026-03-04T00:00:00Z',
					allDay: true,
					resourceId: 'r1',
				},
			],
			getCellClassName: (cell) =>
				cell.start.startsWith('2026-03-04') ? 'custom-day-res-cell' : undefined,
			slots: {
				event: {
					mount: (containerEl, ctx) => {
						seenSegments.push({
							id: String(ctx.event.id),
							isStart: ctx.segment.isStart,
							isEnd: ctx.segment.isEnd,
						})
						containerEl.textContent = ctx.event.title
						return {
							update: (next) => {
								containerEl.textContent = next.event.title
							},
							destroy: () => containerEl.replaceChildren(),
						}
					},
				},
			},
		})
		await flushPreact()

		expect(c1.querySelectorAll('.custom-day-res-cell').length).toBeGreaterThan(
			0
		)
		expect(c1.textContent).toContain('Wednesday')
		expect(seenSegments.find((s) => s.id === 'trunc-ev')).toEqual({
			id: 'trunc-ev',
			isStart: false,
			isEnd: true,
		})
		cal1.destroy()

		// 2. TimeGridAllDayRow: isCellDisabled, businessHours, getCellClassName, slotProps
		const c2 = createContainer()
		const cal2 = mountCalendar(c2, {
			initialDate: '2026-03-04T09:00:00Z',
			initialView: 'week',
			timezone: 'UTC',
			businessHours: {
				daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
				startTime: 9,
				endTime: 17,
			},
			isCellDisabled: (cell) =>
				Boolean(cell.allDay && cell.start.startsWith('2026-03-04')),
			getCellClassName: (cell) =>
				cell.allDay ? 'custom-allday-cell' : undefined,
			slotProps: {
				cellDisabled: { className: 'slot-allday-disabled' },
				cellNonBusiness: { className: 'slot-allday-nonbiz' },
			},
		})
		await flushPreact()

		const allDayCells = Array.from(
			c2.querySelectorAll<HTMLElement>('[data-ilamy-part="all-day-cell"]')
		)
		expect(
			allDayCells.every((el) => el.classList.contains('custom-allday-cell'))
		).toBe(true)
		const wedCell = allDayCells.find((el) => el.dataset.date === '2026-03-04')
		const satCell = allDayCells.find((el) => el.dataset.date === '2026-03-07')
		expect(wedCell?.dataset.disabled).toBe('true')
		expect(wedCell?.classList.contains('slot-allday-disabled')).toBe(true)
		expect(satCell?.dataset.nonBusiness).toBe('true')
		expect(satCell?.classList.contains('slot-allday-nonbiz')).toBe(true)
		cal2.destroy()

		// 3. HorizontalNowLine: applies slotProps.nowIndicator
		const c3 = createContainer()
		const cal3 = mountCalendar(c3, {
			initialView: 'day',
			orientation: 'horizontal',
			resources: [{ id: 'r1', title: 'Room 1' }],
			nowIndicator: true,
			slotProps: {
				nowIndicator: {
					className: 'custom-horizontal-now',
					style: { opacity: '0.5' },
				},
			},
		})
		await flushPreact()

		const nowEl = c3.querySelector<HTMLElement>(
			'[data-ilamy-slot="now-indicator"]'
		)
		expect(nowEl?.classList.contains('custom-horizontal-now')).toBe(true)
		expect(nowEl?.style.opacity).toBe('0.5')
		cal3.destroy()
	})

	it('emits dev warnings for orientation without resources and onRangeSelect without dragToCreate (C2)', async () => {
		const warnSpy = spyOn(console, 'warn').mockImplementation(() => {})
		try {
			const c1 = createContainer()
			const cal1 = mountCalendar(c1, {
				initialDate: '2026-03-04T09:00:00Z',
				initialView: 'week',
				timezone: 'UTC',
				orientation: 'vertical',
				onRangeSelect: () => {},
			})
			await flushPreact()

			const warnings = warnSpy.mock.calls.map((args) => String(args.at(0)))
			expect(warnings.some((msg) => msg.includes('orientation'))).toBe(true)
			expect(warnings.some((msg) => msg.includes('dragToCreate'))).toBe(true)
			cal1.destroy()

			warnSpy.mockClear()
			const c2 = createContainer()
			const cal2 = mountCalendar(c2, {
				initialDate: '2026-03-04T09:00:00Z',
				initialView: 'week',
				timezone: 'UTC',
				resources: [{ id: 'r1', title: 'Room 1' }],
				orientation: 'vertical',
				plugins: [interactionPlugin({ dragToCreate: true })],
				onRangeSelect: () => {},
			})
			await flushPreact()

			const cleanWarnings = warnSpy.mock.calls.map((args) => String(args.at(0)))
			expect(
				cleanWarnings.some(
					(msg) => msg.includes('orientation') || msg.includes('dragToCreate')
				)
			).toBe(false)
			cal2.destroy()
		} finally {
			warnSpy.mockRestore()
		}
	})

	it('anchors offset-less initial events in system zone when timezone is omitted (A4)', () => {
		const repoRoot = resolve(import.meta.dir, '../../../..')
		const mountPath = resolve(import.meta.dir, './index.ts')
		const proc = Bun.spawnSync(
			[
				'bun',
				'-e',
				`
import { GlobalRegistrator } from '@happy-dom/global-registrator';
GlobalRegistrator.register();
const { mountCalendar } = await import(${JSON.stringify(mountPath)});
const el = document.createElement('div');
document.body.appendChild(el);
const cal = mountCalendar(el, {
  initialDate: '2026-06-15T09:00',
  events: [{ id: 'sys-1', title: 'Local Event', start: '2026-06-15T09:00', end: '2026-06-15T10:00' }],
});
console.log(JSON.stringify({ tz: cal.controller.getState().timezone, start: cal.controller.getState().events[0]?.start }));
cal.destroy();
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

	it('updates and deletes recurring series directly via updateEvent/deleteEvent while keeping applyScopedEdit scoped (A9)', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-11-02T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			plugins: [recurrencePlugin()],
			events: [
				{
					id: 'series-1',
					title: 'Weekly Sync',
					start: '2026-11-02T09:00:00Z',
					end: '2026-11-02T10:00:00Z',
					rrule: {
						freq: Frequency.WEEKLY,
						count: 3,
						dtstart: new Date('2026-11-02T09:00:00Z'),
					},
				},
			],
		})
		await flushPreact()

		cal.updateEvent('series-1', { title: 'Renamed Series' })
		await flushPreact()
		const rawAfterUpdate = cal.getSnapshot().rawEvents
		expect(rawAfterUpdate).toHaveLength(1)
		expect(rawAfterUpdate.at(0)?.id).toBe('series-1')
		expect(rawAfterUpdate.at(0)?.title).toBe('Renamed Series')

		const occurrence = cal.getSnapshot().visibleEvents.at(0)
		expect(occurrence).toBeDefined()
		if (occurrence) {
			cal.applyScopedEdit(occurrence, { title: 'Only First' }, 'this')
			await flushPreact()
			expect(cal.getSnapshot().rawEvents).toHaveLength(2)
		}

		cal.deleteEvent('series-1')
		await flushPreact()
		expect(cal.getSnapshot().rawEvents.some((e) => e.id === 'series-1')).toBe(
			false
		)
		cal.destroy()
	})

	it('sets pre-update change.event, undefined scope for plain events, and selectively reverts without wiping later edits (A11)', async () => {
		const container = createContainer()
		const changes: EventsChange[] = []
		const cal = mountCalendar(container, {
			initialDate: '2026-11-10T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			events: [
				{
					id: 'e1',
					title: 'One',
					start: '2026-11-10T09:00:00Z',
					end: '2026-11-10T10:00:00Z',
				},
			],
			onEventsChange: (c) => changes.push(c),
		})
		await flushPreact()

		// 1. Add e2 then e3, selectively revert e2 only; calling revert twice is a no-op
		cal.addEvent({
			id: 'e2',
			title: 'Two',
			start: '2026-11-11T09:00:00Z',
			end: '2026-11-11T10:00:00Z',
		})
		const addE2Change = changes.at(-1)
		expect(addE2Change?.scope).toBeUndefined()

		cal.addEvent({
			id: 'e3',
			title: 'Three',
			start: '2026-11-12T09:00:00Z',
			end: '2026-11-12T10:00:00Z',
		})

		addE2Change?.revert()
		expect(cal.getSnapshot().rawEvents.map((e) => e.id)).toEqual(['e1', 'e3'])
		addE2Change?.revert()
		expect(cal.getSnapshot().rawEvents.map((e) => e.id)).toEqual(['e1', 'e3'])

		// 2. Edit e1 then edit e3: change.event is pre-update 'One', scope undefined, selective revert keeps e3 edit
		cal.updateEvent('e1', { title: 'One Edited' })
		const editE1Change = changes.at(-1)
		expect(editE1Change?.action).toBe('update')
		expect(editE1Change?.event.title).toBe('One')
		expect(editE1Change?.updated.at(0)?.title).toBe('One Edited')
		expect(editE1Change?.scope).toBeUndefined()

		cal.updateEvent('e3', { title: 'Three Edited' })
		editE1Change?.revert()
		expect(cal.getSnapshot().rawEvents.find((e) => e.id === 'e1')?.title).toBe(
			'One'
		)
		expect(cal.getSnapshot().rawEvents.find((e) => e.id === 'e3')?.title).toBe(
			'Three Edited'
		)

		// 3. Delete e1 (index 0) then add e4: scope undefined, selective revert puts e1 back at index 0 keeping e3 & e4
		cal.deleteEvent('e1')
		const delE1Change = changes.at(-1)
		expect(delE1Change?.action).toBe('delete')
		expect(delE1Change?.scope).toBeUndefined()

		cal.addEvent({
			id: 'e4',
			title: 'Four',
			start: '2026-11-13T09:00:00Z',
			end: '2026-11-13T10:00:00Z',
		})
		delE1Change?.revert()
		expect(cal.getSnapshot().rawEvents.map((e) => e.id)).toEqual([
			'e1',
			'e3',
			'e4',
		])
		cal.destroy()
	})

	it('updates both view and date when initialView and initialDate change simultaneously in update() (C2)', () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialView: 'month',
			initialDate: '2026-03-10T09:00:00Z',
			timezone: 'UTC',
		})

		cal.update({
			initialView: 'day',
			initialDate: '2026-06-15T10:00:00Z',
		})
		expect(cal.controller.getState().view).toBe('day')
		expect(cal.controller.getState().currentDate).toBe(
			'2026-06-15T10:00:00+00:00'
		)
		cal.destroy()
	})

	it('populates CellInfo.isOutsideMonth, emits data-theme, accepts TranslatorFunction in translations, renders slots.currentTimeIndicator in horizontal/vertical grids, and enforces disableNonBusinessHours in form (Phase 2A)', async () => {
		const container = createContainer()
		const cal = mountCalendar(container, {
			initialDate: '2026-03-04T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			theme: 'dark',
			translations: (key) => `tr:${key}`,
			businessHours: { startTime: 9, endTime: 17 },
			disableNonBusinessHours: true,
			getCellClassName: (cell) =>
				cell.isOutsideMonth ? 'cell-outside' : 'cell-inside',
			slotProps: {
				viewHeader: { className: 'phase2-view-header' },
			},
		})
		await flushPreact()

		const root = container.querySelector<HTMLElement>('[data-ilamy-root]')
		expect(root?.getAttribute('data-theme')).toBe('dark')
		expect(root?.textContent).toContain('tr:today')
		expect(
			container
				.querySelector('[data-ilamy-slot="month-header"]')
				?.classList.contains('phase2-view-header')
		).toBe(true)
		expect(
			container
				.querySelector('[data-testid="day-cell-2026-04-01"]')
				?.classList.contains('cell-outside')
		).toBe(true)
		expect(
			container
				.querySelector('[data-testid="day-cell-2026-03-10"]')
				?.classList.contains('cell-inside')
		).toBe(true)

		// Opening create dialog at 07:00-08:00 (outside 9-17) with disableNonBusinessHours refuses save
		cal.openEventForm({
			start: '2026-03-04T07:00:00+00:00',
			end: '2026-03-04T08:00:00+00:00',
		})
		await flushPreact()
		const dialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		const titleInput = dialog?.querySelector<HTMLInputElement>(
			'input[name="title"]'
		)
		if (titleInput) {
			titleInput.value = 'Blocked Early'
			titleInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		dialog
			?.querySelector('form')
			?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
		await flushPreact()
		expect(cal.getSnapshot().rawEvents).toHaveLength(0)

		// slots.currentTimeIndicator in horizontal resource day view
		const todayIso = toOffsetIso(now('UTC'))
		cal.update({
			initialDate: todayIso,
			initialView: 'day',
			orientation: 'horizontal',
			nowIndicator: true,
			resources: [{ id: 'r1', title: 'Room 1' }],
			slots: {
				currentTimeIndicator: {
					mount: (el, ctx) => {
						const span = document.createElement('span')
						span.dataset.testid = 'phase2-h-now'
						span.textContent = `HNOW:${ctx.axis}`
						el.appendChild(span)
						return {
							update: () => undefined,
							destroy: () => span.remove(),
						}
					},
				},
			},
		})
		await flushPreact()
		expect(
			container.querySelector('[data-testid="phase2-h-now"]')?.textContent
		).toBe('HNOW:horizontal')
		cal.destroy()
	})

	it('emits Phase 3 markup hooks (event-title, MoreEventsDialog eventHeight, day-view data-today, day-num attr, sub-hour data-slot-divider) and 14-swatch custom hex EventForm picker', async () => {
		const container = document.createElement('div')
		const todayZoned = now('UTC')
		const todayIso = toOffsetIso(todayZoned)
		const todayStart = `${todayIso.slice(0, 10)}T09:00:00+00:00`
		const todayEnd = `${todayIso.slice(0, 10)}T10:00:00+00:00`

		const cal = mountCalendar(container, {
			initialView: 'day',
			initialDate: todayIso,
			timezone: 'UTC',
			slotDuration: 30,
			events: [
				{
					id: 'evt-p3-1',
					title: 'Design Sync',
					start: todayStart,
					end: todayEnd,
				},
				{
					id: 'evt-p3-2',
					title: 'Overflow Two',
					start: todayStart,
					end: todayEnd,
				},
			],
		})
		await flushPreact()

		// 1. event-label contains time span and event title directly (no extra inner title wrapper)
		const labelSpan = container.querySelector(
			'[data-testid="calendar-event-evt-p3-1"] [data-ilamy-part="event-label"]'
		)
		expect(labelSpan?.textContent).toContain('Design Sync')
		expect(
			labelSpan?.querySelector('[data-ilamy-part="event-time"]')
		).not.toBeNull()
		expect(
			labelSpan?.querySelector('[data-ilamy-part="event-title"]')
		).toBeNull()

		// 2. Day view header data-today="true" when viewing today
		const dayHeader = container.querySelector('[data-testid="day-view-header"]')
		expect(dayHeader?.getAttribute('data-today')).toBe('true')

		// 3. Sub-hour data-slot-divider on slotDuration: 30
		const halfHourSlot = container.querySelector(
			'[data-ilamy-part="time-slot"][data-minute="0"]'
		)
		const hourEndSlot = container.querySelector(
			'[data-ilamy-part="time-slot"][data-hour-end="true"]'
		)
		expect(halfHourSlot?.getAttribute('data-slot-divider')).toBe('true')
		expect(hourEndSlot?.hasAttribute('data-slot-divider')).toBe(false)

		// Switch to a non-today date -> Day view header omits data-today, and slotDuration: 60 omits data-slot-divider
		cal.update({
			initialDate: '2026-03-10T09:00:00+00:00',
			slotDuration: 60,
		})
		await flushPreact()
		expect(
			container
				.querySelector('[data-testid="day-view-header"]')
				?.hasAttribute('data-today')
		).toBe(false)
		expect(container.querySelector('[data-slot-divider="true"]')).toBeNull()

		// 4. Week view day-num attribute on day numbers
		cal.update({ initialView: 'week' })
		await flushPreact()
		const weekDayNumLabels = container.querySelectorAll(
			'[data-ilamy-part="time-col-header"] [data-ilamy-part="col-header-label"][data-day-num="true"]'
		)
		expect(weekDayNumLabels.length).toBe(7)

		// 5. MoreEventsDialog honors options.eventHeight
		cal.update({
			initialView: 'month',
			initialDate: todayIso,
			dayMaxEvents: 1,
			eventHeight: 32,
		})
		await flushPreact()
		const moreBtn = container.querySelector<HTMLButtonElement>(
			'[data-ilamy-slot="more-link"]'
		)
		moreBtn?.click()
		await flushPreact()
		const overflowItem = container.querySelector<HTMLElement>(
			'[data-ilamy-part="overflow-list"] > div'
		)
		expect(overflowItem?.style.height).toBe('32px')
		container
			.querySelector<HTMLButtonElement>(
				'[data-testid="dom-overflow-dialog"] [data-ilamy-part="dialog-close"]'
			)
			?.click()
		await flushPreact()

		// 6. EventForm 14 preset swatches + native picker + hex input saving { backgroundColor, color }
		cal.openEventForm({
			start: '2026-03-10T11:00:00+00:00',
			end: '2026-03-10T12:00:00+00:00',
		})
		await flushPreact()
		const dialog = container.querySelector<HTMLDialogElement>(
			'[data-testid="dom-event-dialog"]'
		)
		expect(
			dialog?.querySelectorAll('[data-ilamy-part="color-swatch"]').length
		).toBe(14)
		expect(
			dialog?.querySelector('[data-testid="event-color-picker"]')
		).not.toBeNull()
		const hexInput = dialog?.querySelector<HTMLInputElement>(
			'[data-testid="event-color-hex-input"]'
		)
		expect(hexInput).not.toBeNull()
		if (hexInput) {
			hexInput.value = '#1d4ed8'
			hexInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await flushPreact()
		const titleInput = dialog?.querySelector<HTMLInputElement>(
			'input[name="title"]'
		)
		if (titleInput) {
			titleInput.value = 'Custom Hex Event'
			titleInput.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await flushPreact()
		dialog
			?.querySelector('form')
			?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
		await flushPreact()

		const created = cal
			.getSnapshot()
			.rawEvents.find((evt) => evt.title === 'Custom Hex Event')
		expect(created?.backgroundColor).toBe('#1d4ed8')
		expect(created?.color).toBe('#ffffff')

		cal.destroy()
	})

	it('applies verticalEventMinHeight in vertical day and week views before overlap clustering', async () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		const events = [
			{
				id: 'short-1',
				title: 'First 5m',
				start: '2026-03-10T09:00:00+00:00',
				end: '2026-03-10T09:05:00+00:00',
			},
			{
				id: 'short-2',
				title: 'Second 5m',
				start: '2026-03-10T09:05:00+00:00',
				end: '2026-03-10T09:10:00+00:00',
			},
		]

		const cal = mountCalendar(container, {
			events,
			initialDate: '2026-03-10T09:00:00+00:00',
			initialView: 'week',
			timezone: 'UTC',
		})
		await flushPreact()

		const barWrapper = (id: string) =>
			container.querySelector<HTMLElement>(`[data-event-id="${id}"]`)

		// Default: 15px floor => (0.25 / 24) * 100%, back-to-back 5m events offset horizontally
		const defaultFirst = barWrapper('short-1')
		const defaultSecond = barWrapper('short-2')
		expect(Number.parseFloat(defaultFirst?.style.height ?? '')).toBeCloseTo(
			(0.25 / 24) * 100,
			4
		)
		expect(Number.parseFloat(defaultFirst?.style.left ?? '')).toBe(0)
		expect(Number.parseFloat(defaultSecond?.style.left ?? '')).toBe(25)

		// Custom override: 24px floor => (24 / 60 / 24) * 100%
		cal.update({ verticalEventMinHeight: 24, initialView: 'day' })
		await flushPreact()
		expect(
			Number.parseFloat(barWrapper('short-1')?.style.height ?? '')
		).toBeCloseTo((24 / 60 / 24) * 100, 4)

		// Disable floor: 0 => exact proportional 5m height, no overlap offset
		cal.update({ verticalEventMinHeight: 0 })
		await flushPreact()
		expect(
			Number.parseFloat(barWrapper('short-1')?.style.height ?? '')
		).toBeCloseTo((5 / 60 / 24) * 100, 4)
		expect(Number.parseFloat(barWrapper('short-1')?.style.left ?? '')).toBe(0)
		expect(Number.parseFloat(barWrapper('short-2')?.style.left ?? '')).toBe(0)

		cal.destroy()
	})

	it('scales vertical hour row heights for finer slotDuration divisors with a 15px slot floor', async () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		const events = [
			{
				id: 'five-min',
				title: '5m check',
				start: '2026-03-10T09:00:00+00:00',
				end: '2026-03-10T09:05:00+00:00',
			},
		]

		const cal = mountCalendar(container, {
			events,
			initialDate: '2026-03-10T09:00:00+00:00',
			initialView: 'day',
			slotDuration: 5,
			timezone: 'UTC',
		})
		await flushPreact()

		const hourSlots = container.querySelectorAll<HTMLElement>(
			'[data-ilamy-part="time-slot"][data-hour="09"]'
		)
		expect(hourSlots.length).toBe(12)
		expect(hourSlots[0]?.style.height).toBe('15px')
		expect(
			container.querySelector<HTMLElement>('[data-ilamy-part="time-axis-hour"]')
				?.style.height
		).toBe('180px')
		expect(
			container.querySelector<HTMLElement>('[data-time-column="true"]')?.style
				.height
		).toBe('4320px')
		expect(
			Number.parseFloat(
				container.querySelector<HTMLElement>('[data-event-id="five-min"]')
					?.style.height ?? ''
			)
		).toBeCloseTo((5 / 60 / 24) * 100, 4)

		cal.update({ slotDuration: 10 })
		await flushPreact()
		expect(
			container.querySelectorAll(
				'[data-ilamy-part="time-slot"][data-hour="09"]'
			).length
		).toBe(6)
		expect(
			container.querySelector<HTMLElement>('[data-ilamy-part="time-axis-hour"]')
				?.style.height
		).toBe('90px')

		cal.update({ slotDuration: 20 })
		await flushPreact()
		expect(
			container.querySelectorAll(
				'[data-ilamy-part="time-slot"][data-hour="09"]'
			).length
		).toBe(3)
		expect(
			container.querySelector<HTMLElement>(
				'[data-ilamy-part="time-slot"][data-hour="09"]'
			)?.style.height
		).toBe('20px')
		expect(
			container.querySelector<HTMLElement>('[data-ilamy-part="time-axis-hour"]')
				?.style.height
		).toBe('60px')

		for (const slotDuration of [15, 30, 60] as const) {
			cal.update({ slotDuration })
			await flushPreact()
			expect(
				container.querySelector<HTMLElement>(
					'[data-ilamy-part="time-axis-hour"]'
				)?.style.height
			).toBe('60px')
		}

		cal.destroy()
	})

	it('supports roving tabindex, full-date aria-labels, arrow navigation, period flips, and Enter activation across month, week, day, and resource views (#393)', async () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		const keyEvent = (el: Element, key: string) => {
			el.dispatchEvent(
				new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
			)
		}

		// 1. Month view
		const cal = mountCalendar(container, {
			events: [],
			initialDate: '2026-03-10T09:00:00+00:00',
			initialView: 'month',
			timezone: 'UTC',
			locale: 'en-US',
		})
		await flushPreact()

		const monthCells = () =>
			Array.from(container.querySelectorAll<HTMLElement>('[data-cell="true"]'))
		expect(monthCells().filter((c) => c.tabIndex === 0).length).toBe(1)
		const activeMonthCell = monthCells().find((c) => c.tabIndex === 0)
		expect(activeMonthCell?.getAttribute('data-date')).toBe('2026-03-10')
		expect(activeMonthCell?.textContent).toContain('March 10, 2026')
		expect(
			container.querySelectorAll('[data-cell="true"] [data-ilamy-sr-only]')
				.length
		).toBeGreaterThan(0)
		expect(
			container.querySelectorAll('[data-ilamy-part="sr-only"]').length
		).toBe(0)

		activeMonthCell?.focus()
		if (activeMonthCell) keyEvent(activeMonthCell, 'ArrowRight')
		await flushPreact()
		expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-11')

		if (document.activeElement) keyEvent(document.activeElement, 'ArrowDown')
		await flushPreact()
		expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-18')

		if (document.activeElement) keyEvent(document.activeElement, 'Home')
		await flushPreact()
		expect(document.activeElement?.getAttribute('data-grid-col')).toBe('0')

		// Flip from last cell of month to next month
		const lastCell = monthCells().at(-1)
		lastCell?.focus()
		await flushPreact()
		if (lastCell) keyEvent(lastCell, 'ArrowRight')
		await flushPreact()
		expect(cal.controller.getState().currentDate.startsWith('2026-04')).toBe(
			true
		)

		// Enter opens event form
		if (document.activeElement) keyEvent(document.activeElement, 'Enter')
		await flushPreact()
		expect(
			container.querySelector('[data-testid="dom-event-dialog"]')
		).not.toBeNull()
		keyEvent(document.body, 'Escape')
		await flushPreact()

		// 2. Week view with scrollTime landing on 09:00
		cal.update({
			initialView: 'week',
			initialDate: '2026-03-11T09:00:00+00:00',
			scrollTime: '09:00',
		})
		await flushPreact()
		const weekFocusables = Array.from(
			container.querySelectorAll<HTMLElement>('[data-cell="true"]')
		).filter((c) => c.tabIndex === 0)
		expect(weekFocusables.length).toBe(1)
		expect(weekFocusables[0]?.getAttribute('data-hour')).toBe('09')
		expect(weekFocusables[0]?.getAttribute('aria-label')).toContain(
			'March 11, 2026'
		)
		expect(weekFocusables[0]?.getAttribute('aria-label')).toContain('9:00')

		// 3. Day view ArrowRight flips to next day
		cal.update({ initialView: 'day' })
		await flushPreact()
		const dayCell = Array.from(
			container.querySelectorAll<HTMLElement>('[data-cell="true"]')
		).find((c) => c.tabIndex === 0)
		dayCell?.focus()
		await flushPreact()
		if (dayCell) keyEvent(dayCell, 'ArrowRight')
		await flushPreact()
		expect(cal.controller.getState().currentDate.startsWith('2026-03-12')).toBe(
			true
		)

		// 4. Horizontal resource week view announces resource title + date
		cal.update({
			initialView: 'week',
			orientation: 'horizontal',
			resources: [
				{ id: 'r1', title: 'Room A' },
				{ id: 'r2', title: 'Room B' },
			],
		})
		await flushPreact()
		const resCell = Array.from(
			container.querySelectorAll<HTMLElement>('[data-cell="true"]')
		).find((c) => c.tabIndex === 0)
		expect(resCell?.getAttribute('aria-label')).toContain('Room A')
		expect(resCell?.getAttribute('aria-label')).toContain('2026')

		cal.destroy()
	})
})
