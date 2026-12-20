import { afterEach, describe, expect, it } from 'bun:test'
import { now, toOffsetIso } from '@/utils/temporal/temporal.utils'
import { agendaPlugin } from '@/features/plugins/agenda'
import { icalPlugin } from '@/features/plugins/ical'
import {
	createAngularCalendar,
	type IlamyCalendarElement,
	registerIlamyCalendarElement,
} from './'

afterEach(() => {
	document.body.innerHTML = ''
})

describe('@ilamy/adapter-angular (Angular 22)', () => {
	it('exposes Angular 22 signals via createAngularCalendar and cleans up on destroy', () => {
		const cal = createAngularCalendar({
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
		})

		expect(cal.view()).toBe('month')
		cal.setView('day')
		expect(cal.view()).toBe('day')

		cal.addEvent({
			id: 'ng-1',
			title: 'Angular 22 Signals Review',
			start: '2026-11-19T14:00:00Z',
			end: '2026-11-19T15:00:00Z',
		})
		expect(cal.events()).toHaveLength(1)
		expect(cal.events().at(0)?.title).toBe('Angular 22 Signals Review')

		cal.destroy()
	})

	it('registers and mounts <ilamy-calendar> custom element with direct property updates and CustomEvents', () => {
		registerIlamyCalendarElement()
		const el = document.createElement('ilamy-calendar') as IlamyCalendarElement
		el.plugins = [agendaPlugin(), icalPlugin()]
		el.initialDate = '2026-11-19T09:00:00Z'
		el.initialView = 'month'
		el.timezone = 'UTC'
		el.events = [
			{
				id: 'ce-1',
				title: 'Angular Standalone Meeting',
				start: '2026-11-19T10:00:00Z',
				end: '2026-11-19T11:00:00Z',
			},
		]

		const viewChanges: string[] = []
		el.addEventListener('viewChange', (evt) => {
			if (evt instanceof CustomEvent && typeof evt.detail === 'string') {
				viewChanges.push(evt.detail)
			}
		})

		document.body.appendChild(el)
		expect(el.dataset.ilamyFramework).toBe('angular')
		expect(el.textContent).toContain('Angular Standalone Meeting')

		el.events = [
			{
				id: 'ce-1',
				title: 'Angular Updated Event',
				start: '2026-11-19T10:00:00Z',
				end: '2026-11-19T11:00:00Z',
			},
		]
		expect(el.textContent).toContain('Angular Updated Event')

		el.querySelector<HTMLButtonElement>(
			'[data-testid="view-btn-agenda"]'
		)?.click()
		expect(viewChanges).toEqual(['agenda'])

		// Exercise custom-element property setters, getters, and imperative methods
		expect(el.initialView).toBe('month')
		el.resources = [{ id: 'r1', title: 'Room A' }]
		el.initialView = 'week'
		el.initialDate = '2026-11-20T09:00:00Z'
		el.timezone = 'America/New_York'
		el.locale = 'en-US'
		el.unstyled = true
		el.theme = 'dark'
		el.disableNonBusinessHours = true
		el.translations = (k) => `ng:${k}`
		el.className = 'ng-cal-class'
		el.slotProps = { root: { className: 'ng-custom' } }
		expect(
			el.querySelector('[data-ilamy-root]')?.getAttribute('data-theme')
		).toBe('dark')
		expect(
			el.querySelector('[data-ilamy-root]')?.classList.contains('ng-cal-class')
		).toBe(true)
		expect(el.textContent).toContain('ng:today')
		el.setView('day')
		el.nextPeriod()
		el.prevPeriod()
		el.today()
		expect(el.getController()).toBeDefined()

		el.remove()
		expect(el.querySelector('[data-testid="ilamy-calendar"]')).toBeNull()
	})

	it('renders all region slots and slotProps via direct properties and reverts when cleared', () => {
		registerIlamyCalendarElement()
		const todayIso = toOffsetIso(now('UTC'))
		const todayDatePart = todayIso.slice(0, 10)
		const el = document.createElement('ilamy-calendar') as IlamyCalendarElement

		el.initialDate = todayIso
		el.initialView = 'week'
		el.timezone = 'UTC'
		el.nowIndicator = true
		el.events = [
			{
				id: 'ng-r-1',
				title: 'Angular Custom Event',
				start: `${todayDatePart}T09:00:00Z`,
				end: `${todayDatePart}T10:00:00Z`,
			},
		]
		el.slots = {
			event: {
				mount: (host, ctx) => {
					const span = document.createElement('span')
					span.dataset.testid = 'angular-slot-ev'
					span.textContent = `NG:${ctx.event.title}`
					host.appendChild(span)
					return {
						update: (next) => {
							span.textContent = `NG:${next.event.title}`
						},
						destroy: () => span.remove(),
					}
				},
			},
			hour: {
				mount: (host, ctx) => {
					const span = document.createElement('span')
					span.dataset.testid = 'angular-custom-hour'
					span.textContent = `NH:${ctx.date.slice(11, 13)}`
					host.appendChild(span)
					return {
						update: () => undefined,
						destroy: () => span.remove(),
					}
				},
			},
			currentTimeIndicator: {
				mount: (host) => {
					const span = document.createElement('span')
					span.dataset.testid = 'angular-custom-now'
					span.textContent = 'NG-NOW'
					host.appendChild(span)
					return {
						update: () => undefined,
						destroy: () => span.remove(),
					}
				},
			},
		}
		el.slotProps = { cellDisabled: { className: 'angular-disabled-cell' } }
		el.isCellDisabled = (cell) => cell.start.startsWith(todayDatePart)
		document.body.appendChild(el)

		expect(
			el.querySelector('[data-testid="angular-slot-ev"]')?.textContent
		).toBe('NG:Angular Custom Event')
		expect(
			el.querySelectorAll('[data-testid="angular-custom-hour"]').length
		).toBeGreaterThan(0)
		expect(
			el.querySelector('[data-testid="angular-custom-now"]')?.textContent
		).toBe('NG-NOW')
		expect(
			el.querySelectorAll('.angular-disabled-cell').length
		).toBeGreaterThan(0)

		el.slots = undefined
		el.slotProps = undefined
		el.isCellDisabled = undefined

		expect(el.querySelectorAll('[data-testid="angular-slot-ev"]').length).toBe(
			0
		)
		expect(
			el.querySelectorAll('[data-testid="angular-custom-hour"]').length
		).toBe(0)
		expect(
			el.querySelectorAll('[data-testid="angular-custom-now"]').length
		).toBe(0)
		expect(el.querySelectorAll('.angular-disabled-cell').length).toBe(0)
		expect(el.textContent).toContain('Angular Custom Event')

		el.remove()
	})

	it('opens default form without eventClick/cellClick listeners and suppresses once bound (A1)', async () => {
		registerIlamyCalendarElement()
		const el = document.createElement('ilamy-calendar') as IlamyCalendarElement
		el.initialDate = '2026-11-19T09:00:00Z'
		el.initialView = 'month'
		el.timezone = 'UTC'
		el.events = [
			{
				id: 'ng-ev-1',
				title: 'Angular Click Test',
				start: '2026-11-19T10:00:00Z',
				end: '2026-11-19T11:00:00Z',
			},
		]
		document.body.appendChild(el)
		await new Promise((r) => setTimeout(r, 0))

		const clicked: string[] = []
		const handler = (evt: Event) => {
			const detail = (evt as CustomEvent<{ id: string | number }>).detail
			clicked.push(String(detail.id))
		}
		el.addEventListener('eventClick', handler)
		el.querySelector<HTMLElement>(
			'[data-testid="calendar-event-ng-ev-1"]'
		)?.click()
		await new Promise((r) => setTimeout(r, 0))
		expect(clicked).toEqual(['ng-ev-1'])
		expect(el.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()

		el.removeEventListener('eventClick', handler)
		el.querySelector<HTMLElement>(
			'[data-testid="calendar-event-ng-ev-1"]'
		)?.click()
		await new Promise((r) => setTimeout(r, 0))
		expect(el.querySelector('[data-testid="dom-event-dialog"]')).not.toBeNull()

		el.remove()
	})

	it('supports setView(view, date) and selectDate(date) on <ilamy-calendar> (C2)', async () => {
		registerIlamyCalendarElement()
		const el = document.createElement('ilamy-calendar') as IlamyCalendarElement
		el.initialDate = '2026-11-19T09:00:00Z'
		el.initialView = 'month'
		el.timezone = 'UTC'
		document.body.appendChild(el)
		await new Promise((r) => setTimeout(r, 0))

		const dates: string[] = []
		el.addEventListener('dateChange', (evt) => {
			const detail = (evt as CustomEvent<{ date: string }>).detail
			dates.push(detail.date)
		})
		el.setView('day', '2026-11-25T10:00:00Z')
		expect(el.getController()?.getState().view).toBe('day')
		expect(el.getController()?.getState().currentDate).toBe(
			'2026-11-25T10:00:00+00:00'
		)
		expect(dates.at(-1)).toBe('2026-11-25T10:00:00+00:00')

		;(el as unknown as { selectDate: (d: string) => void }).selectDate(
			'2026-11-28T09:00:00Z'
		)
		expect(el.getController()?.getState().currentDate).toBe(
			'2026-11-28T09:00:00+00:00'
		)
		expect(dates.at(-1)).toBe('2026-11-28T09:00:00+00:00')
		el.remove()
	})
})
