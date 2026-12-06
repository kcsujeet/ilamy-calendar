import { afterEach, describe, expect, it } from 'bun:test'
import { now, toOffsetIso } from '../../../utils/temporal'
import { agendaPlugin } from '../../plugins/agenda'
import { icalPlugin } from '../../plugins/ical'
import {
	createAngularCalendar,
	type IlamyCalendarElement,
	registerIlamyCalendarElement,
} from './index'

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

	it('registers and mounts <ilamy-calendar> custom element with property updates and CustomEvents', () => {
		registerIlamyCalendarElement()
		const el = document.createElement('ilamy-calendar') as IlamyCalendarElement
		el.options = {
			plugins: [agendaPlugin(), icalPlugin()],
			initialDate: '2026-11-19T09:00:00Z',
			initialView: 'month',
			timezone: 'UTC',
			events: [
				{
					id: 'ce-1',
					title: 'Angular Standalone Meeting',
					start: '2026-11-19T10:00:00Z',
					end: '2026-11-19T11:00:00Z',
				},
			],
		}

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
		expect(el.options.initialView).toBe('month')
		el.resources = [{ id: 'r1', title: 'Room A' }]
		el.initialView = 'week'
		el.initialDate = '2026-11-20T09:00:00Z'
		el.timezone = 'America/New_York'
		el.locale = 'en-US'
		el.unstyled = true
		el.slotProps = { root: { className: 'ng-custom' } }
		el.setView('day')
		el.nextPeriod()
		el.prevPeriod()
		el.today()
		expect(el.getController()).toBeDefined()

		el.remove()
		expect(el.querySelector('[data-testid="ilamy-calendar"]')).toBeNull()
	})

	it('renders slots and render props via options and reverts when omitted from replacement options', () => {
		registerIlamyCalendarElement()
		const todayIso = toOffsetIso(now('UTC'))
		const todayDatePart = todayIso.slice(0, 10)
		const el = document.createElement('ilamy-calendar') as IlamyCalendarElement

		el.options = {
			initialDate: todayIso,
			initialView: 'week',
			timezone: 'UTC',
			nowIndicator: true,
			events: [
				{
					id: 'ng-r-1',
					title: 'Angular Custom Event',
					start: `${todayDatePart}T09:00:00Z`,
					end: `${todayDatePart}T10:00:00Z`,
				},
			],
			slots: {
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
			},
			renderHour: (container, iso) => {
				const span = document.createElement('span')
				span.dataset.testid = 'angular-custom-hour'
				span.textContent = `NH:${iso.slice(11, 13)}`
				container.appendChild(span)
				return undefined
			},
			renderCurrentTimeIndicator: (container) => {
				const span = document.createElement('span')
				span.dataset.testid = 'angular-custom-now'
				span.textContent = 'NG-NOW'
				container.appendChild(span)
				return undefined
			},
			classesOverride: { disabledCell: 'angular-disabled-cell' },
			isCellDisabled: (cell) => cell.start.startsWith(todayDatePart),
		}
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

		el.options = {
			initialDate: todayIso,
			initialView: 'week',
			timezone: 'UTC',
			nowIndicator: true,
			events: [
				{
					id: 'ng-r-1',
					title: 'Angular Custom Event',
					start: `${todayDatePart}T09:00:00Z`,
					end: `${todayDatePart}T10:00:00Z`,
				},
			],
		}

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
})
