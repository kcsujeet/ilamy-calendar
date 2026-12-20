/** @jsxImportSource preact */
import { afterEach, describe, expect, it } from 'bun:test'
import {
	type AgendaWindow,
	type CalendarEvent,
	createTranslator,
	type EventSegment,
	type PluginViewContext,
} from '@ilamy/calendar'
import { fireEvent, screen } from '@testing-library/react'
import { render as preactRender } from 'preact'
import { act } from 'preact/test-utils'
import { createCalendarController } from '@/lib/controller/core-calendar-controller'
import { createAgendaView } from '../utils/create-agenda-view'
import { AgendaView } from './agenda-view'

const mkEvent = (
	id: string,
	title: string,
	start: string,
	end: string,
	extra: Partial<CalendarEvent> = {}
): CalendarEvent => ({
	id,
	title,
	start,
	end,
	...extra,
})

const seed = [
	mkEvent('m', 'Meeting', '2026-06-13T09:00:00', '2026-06-13T10:00:00'),
	mkEvent('t', 'Trip', '2026-06-20T00:00:00', '2026-06-22T23:59:59', {
		allDay: true,
	}),
]

describe('AgendaView', () => {
	const containers: HTMLElement[] = []

	afterEach(() => {
		for (const el of containers.splice(0)) {
			preactRender(null, el)
			el.remove()
		}
	})

	const renderAgenda = (
		events: CalendarEvent[],
		window: AgendaWindow = 'month',
		initialDate = '2026-06-13',
		overrides: Partial<PluginViewContext> = {}
	) => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		containers.push(container)

		const controller = createCalendarController({
			initialDate,
			initialView: 'agenda',
			timezone: 'UTC',
			pluginViews: [createAgendaView({ window })],
		})
		const state = controller.getState()
		const opened: CalendarEvent[] = []
		const ctx: PluginViewContext = {
			controller,
			state,
			events,
			ownerState: {
				view: 'agenda',
				currentDate: state.currentDate,
				timezone: state.timezone,
				locale: state.locale,
				unstyled: false,
				hasResourceAxis: false,
				orientation: 'horizontal',
			},
			t: createTranslator(),
			firstDayOfWeek: state.firstDayOfWeek,
			timezone: state.timezone,
			locale: state.locale,
			openEventForm: (input) => {
				if (input) opened.push(input as CalendarEvent)
			},
			...overrides,
		}
		act(() => {
			preactRender(<AgendaView context={ctx} window={window} />, container)
		})
		return { container, opened }
	}

	it('renders day groups in chronological order, skipping empty days', () => {
		const { container } = renderAgenda(seed)
		expect(screen.getByTestId('agenda-view')).toBeInTheDocument()
		const keys = Array.from(
			container.querySelectorAll('[data-testid^="agenda-day-"]')
		).map((el) => el.getAttribute('data-testid'))
		expect(keys).toEqual([
			'agenda-day-2026-06-13',
			'agenda-day-2026-06-20',
			'agenda-day-2026-06-21',
			'agenda-day-2026-06-22',
		])
	})

	it('repeats a multi-day event under each spanned day with a Day N/M indicator', () => {
		renderAgenda(seed)
		expect(screen.getAllByText('Trip')).toHaveLength(3)
		expect(screen.getByText('(Day 1/3)')).toBeInTheDocument()
		expect(screen.getByText('(Day 2/3)')).toBeInTheDocument()
		expect(screen.getByText('(Day 3/3)')).toBeInTheDocument()
	})

	it('counts days from the last covered day when the end is exclusive', () => {
		const exclusiveTrip = [
			mkEvent('t', 'Trip', '2026-06-20T00:00:00', '2026-06-23T00:00:00', {
				allDay: true,
			}),
		]
		renderAgenda(exclusiveTrip)

		expect(screen.getByText('(Day 1/3)')).toBeInTheDocument()
		expect(screen.getByText('(Day 3/3)')).toBeInTheDocument()
		expect(screen.queryByText('(Day 1/4)')).not.toBeInTheDocument()
	})

	it('shows no day counter for a one-day all-day event ending at the next midnight', () => {
		const oneDay = [
			mkEvent('h', 'Holiday', '2026-06-20T00:00:00', '2026-06-21T00:00:00', {
				allDay: true,
			}),
		]
		renderAgenda(oneDay)

		expect(screen.getByText('Holiday')).toBeInTheDocument()
		expect(screen.queryByText('(Day 1/2)')).not.toBeInTheDocument()
	})

	it('draws a single-day row as time, dot and title, with no counter slot', () => {
		renderAgenda(seed)

		const meetingRow = screen.getByRole('button', { name: /Meeting/ })
		expect(meetingRow.children).toHaveLength(3)
	})

	it('labels all-day events and shows no indicator for single-day events', () => {
		renderAgenda(seed)
		expect(screen.getAllByText('All day')).toHaveLength(3)
		expect(screen.queryByText('Day 1/1')).not.toBeInTheDocument()
	})

	it('labels a timed multi-day event by start time, All day, then end time', () => {
		renderAgenda([
			mkEvent('c', 'Camp', '2026-06-13T09:00:00', '2026-06-15T17:30:00'),
		])

		expect(screen.getAllByText('Camp')).toHaveLength(3)
		expect(screen.getByText('9:00 AM')).toBeInTheDocument()
		expect(screen.getByText('All day')).toBeInTheDocument()
		expect(screen.getByText('5:30 PM')).toBeInTheDocument()
		expect(screen.getByText('(Day 1/3)')).toBeInTheDocument()
		expect(screen.getByText('(Day 3/3)')).toBeInTheDocument()
	})

	it('opens the clicked event for editing', () => {
		const { opened } = renderAgenda(seed)
		act(() => {
			fireEvent.click(screen.getByRole('button', { name: /Meeting/ }))
		})
		expect(opened.map((e) => e.id)).toEqual(['m'])
	})

	it('scopes events to the window: a day window drops events on other days', () => {
		const { container } = renderAgenda(seed, 'day')
		const keys = Array.from(
			container.querySelectorAll('[data-testid^="agenda-day-"]')
		).map((el) => el.getAttribute('data-testid'))
		expect(keys).toEqual(['agenda-day-2026-06-13'])
		expect(screen.queryByText('Trip')).not.toBeInTheDocument()
	})

	it('shows the empty state when no events fall in the window', () => {
		renderAgenda([])
		expect(screen.getByTestId('agenda-empty')).toBeInTheDocument()
		expect(screen.getByText('No upcoming events')).toBeInTheDocument()
	})

	describe('slots.event and slots.currentTimeIndicator (Phase 2)', () => {
		const segmentSlot = {
			mount: (
				container: HTMLElement,
				ctx: { event: CalendarEvent; segment: EventSegment }
			) => {
				const span = document.createElement('span')
				const renderText = (next: {
					event: CalendarEvent
					segment: EventSegment
				}) => {
					span.textContent = `${next.event.title} start:${next.segment.isStart} end:${next.segment.isEnd}`
				}
				renderText(ctx)
				container.appendChild(span)
				return {
					update: renderText,
					destroy: () => {
						span.remove()
					},
				}
			},
		}

		it('draws the title through slots.event, keeping the time label', () => {
			renderAgenda(
				[mkEvent('m', 'Meeting', '2026-06-13T09:00:00', '2026-06-13T10:00:00')],
				'month',
				'2026-06-13',
				{ eventSlot: segmentSlot }
			)

			expect(
				screen.getByText('Meeting start:true end:true')
			).toBeInTheDocument()
			expect(screen.queryByText('Meeting')).not.toBeInTheDocument()
			expect(screen.getByText('9:00 AM')).toBeInTheDocument()
		})

		it('tells the slot which day of a multi-day event it draws, replacing the day counter', () => {
			renderAgenda(
				[mkEvent('c', 'Camp', '2026-06-13T09:00:00', '2026-06-15T17:30:00')],
				'month',
				'2026-06-13',
				{ eventSlot: segmentSlot }
			)

			expect(
				screen.getAllByText(/^Camp start:/).map((row) => row.textContent)
			).toEqual([
				'Camp start:true end:false',
				'Camp start:false end:false',
				'Camp start:false end:true',
			])
			expect(screen.queryByText('(Day 1/3)')).not.toBeInTheDocument()
		})

		it('tells the slot a zero-length event at midnight both starts and ends that day', () => {
			renderAgenda(
				[mkEvent('z', 'Launch', '2026-06-14T00:00:00', '2026-06-14T00:00:00')],
				'month',
				'2026-06-13',
				{ eventSlot: segmentSlot }
			)

			expect(screen.getByText('Launch start:true end:true')).toBeInTheDocument()
		})

		it('mounts currentTimeIndicatorSlot inside AgendaView when today is shown', () => {
			const todayStr = new Date().toISOString().slice(0, 10)
			renderAgenda(
				[
					mkEvent(
						'today-ev',
						'Today Sync',
						`${todayStr}T09:00:00`,
						`${todayStr}T10:00:00`
					),
				],
				'month',
				todayStr,
				{
					nowIndicator: true,
					currentTimeIndicatorSlot: {
						mount: (target, ctx) => {
							const marker = document.createElement('span')
							marker.dataset.testid = 'agenda-custom-now'
							marker.textContent = `AGENDA-NOW:${ctx.view}`
							target.appendChild(marker)
							return {
								update: () => undefined,
								destroy: () => marker.remove(),
							}
						},
					},
				}
			)

			expect(screen.getByTestId('agenda-custom-now').textContent).toBe(
				'AGENDA-NOW:agenda'
			)
		})

		it('places now-indicator inline in DOM order between earlier and later timed events without percentage top offset', () => {
			const nowDate = new Date()
			const pad = (n: number) => String(n).padStart(2, '0')
			const todayStr = `${nowDate.getFullYear()}-${pad(nowDate.getMonth() + 1)}-${pad(nowDate.getDate())}`
			const early = mkEvent(
				'early-ev',
				'Earlier Meeting',
				`${todayStr}T00:01:00`,
				`${todayStr}T00:05:00`
			)
			const late = mkEvent(
				'late-ev',
				'Later Meeting',
				`${todayStr}T23:55:00`,
				`${todayStr}T23:59:00`
			)
			const { container } = renderAgenda([early, late], 'month', todayStr, {
				nowIndicator: true,
			})
			const col = container.querySelector(
				'[data-ilamy-part="agenda-events-col"]'
			)
			const order = Array.from(col?.children ?? []).map(
				(el) => el.getAttribute('data-testid') ?? el.tagName
			)
			const earlyIdx = order.indexOf('agenda-event-early-ev')
			const nowIdx = order.indexOf('now-indicator')
			const lateIdx = order.indexOf('agenda-event-late-ev')
			expect(earlyIdx).toBeGreaterThanOrEqual(0)
			expect(nowIdx).toBeGreaterThan(earlyIdx)
			expect(lateIdx).toBeGreaterThan(nowIdx)
			const indicator = screen.getByTestId('now-indicator')
			expect(indicator.style.top).toBe('')
		})

		it('calls onEventClick and suppresses openEventForm when provided, including slots.event onClick (A1)', () => {
			const clicked: CalendarEvent[] = []
			const first = renderAgenda(seed, 'month', '2026-06-13', {
				onEventClick: (ev) => clicked.push(ev),
			})
			fireEvent.click(screen.getByTestId('agenda-event-m'))
			expect(clicked).toHaveLength(1)
			expect(clicked.at(0)?.id).toBe('m')
			expect(first.opened).toHaveLength(0)

			const slotClicked: CalendarEvent[] = []
			const second = renderAgenda(seed, 'month', '2026-06-13', {
				onEventClick: (ev) => slotClicked.push(ev),
				eventSlot: {
					mount: (target, ctx) => {
						const btn = document.createElement('button')
						btn.textContent = `Slot-${ctx.event.title}`
						btn.addEventListener('click', (evt) => {
							evt.stopPropagation()
							ctx.onClick?.()
						})
						target.appendChild(btn)
						return {
							update: () => undefined,
							destroy: () => btn.remove(),
						}
					},
				},
			})
			fireEvent.click(screen.getByText('Slot-Meeting'))
			expect(slotClicked).toHaveLength(1)
			expect(slotClicked.at(0)?.id).toBe('m')
			expect(second.opened).toHaveLength(0)
		})
	})
})
