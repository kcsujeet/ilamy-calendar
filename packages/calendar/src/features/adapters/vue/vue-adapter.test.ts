import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, h, nextTick, ref } from 'vue'
import { now, toOffsetIso } from '@/utils/temporal/temporal.utils'
import { IlamyCalendar, useIlamyCalendar } from './'

afterEach(() => {
	document.body.innerHTML = ''
})

describe('@ilamy/adapter-vue', () => {
	it('provides reactive state via useIlamyCalendar composable and cleans up on scope dispose', () => {
		const scope = effectScope()
		let handle: ReturnType<typeof useIlamyCalendar> | undefined

		scope.run(() => {
			handle = useIlamyCalendar({
				initialDate: '2026-11-19T09:00:00Z',
				initialView: 'day',
				timezone: 'UTC',
			})
		})

		expect(handle?.view.value).toBe('day')
		expect(handle?.currentDate.value).toBe('2026-11-19T09:00:00+00:00')

		handle?.nextPeriod()
		expect(handle?.currentDate.value).toBe('2026-11-20T09:00:00+00:00')

		scope.stop()
		handle?.nextPeriod()
		// After scope disposal, Vue shallowRef no longer receives updates
		expect(handle?.currentDate.value).toBe('2026-11-20T09:00:00+00:00')
	})

	it('mounts IlamyCalendar component with reactive props, Vue scoped slots, and emits', async () => {
		const host = document.createElement('div')
		document.body.appendChild(host)

		const titleRef = ref('Vue Sprint Demo')
		const viewedChanges: string[] = []

		const Root = {
			setup() {
				return () =>
					h(
						IlamyCalendar,
						{
							initialDate: '2026-11-19T09:00:00Z',
							initialView: 'month',
							timezone: 'UTC',
							events: [
								{
									id: 'v1',
									title: titleRef.value,
									start: '2026-11-19T10:00:00Z',
									end: '2026-11-19T11:00:00Z',
								},
							],
							onViewChange: (v: string) => viewedChanges.push(v),
						},
						{
							event: ({ event }: { event: { title: string } }) => [
								h(
									'span',
									{ class: 'vue-slot-badge' },
									`VueSlot:${event.title}`
								),
							],
						}
					)
			},
		}

		const app = createApp(Root)
		app.mount(host)

		expect(host.querySelector('[data-ilamy-framework="vue"]')).not.toBeNull()
		const initialSlotHost = host.querySelector('[data-ilamy-slot-host]')
		expect(host.querySelector('.vue-slot-badge')?.textContent).toBe(
			'VueSlot:Vue Sprint Demo'
		)

		titleRef.value = 'Updated Vue Event'
		await nextTick()
		expect(host.querySelector('.vue-slot-badge')?.textContent).toBe(
			'VueSlot:Updated Vue Event'
		)
		expect(host.querySelector('[data-ilamy-slot-host]')).toBe(initialSlotHost)

		host
			.querySelector<HTMLButtonElement>('[data-testid="view-btn-week"]')
			?.click()
		expect(viewedChanges).toEqual(['week'])

		app.unmount()
		expect(host.querySelector('[data-testid="ilamy-calendar"]')).toBeNull()
	})

	it('renders Vue scoped slots (#event, #hour, #current-time-indicator) and slotProps.cellDisabled, clearing them when toggled off', async () => {
		const host = document.createElement('div')
		document.body.appendChild(host)

		const todayIso = toOffsetIso(now('UTC'))
		const todayDatePart = todayIso.slice(0, 10)
		const customOn = ref(true)
		const moreClicks: number[] = []

		const Root = {
			setup() {
				return () =>
					h(
						IlamyCalendar,
						{
							initialDate: todayIso,
							initialView: 'week',
							timezone: 'UTC',
							nowIndicator: true,
							events: [
								{
									id: 'v-render-1',
									title: 'Vue Render Event',
									start: `${todayDatePart}T09:00:00Z`,
									end: `${todayDatePart}T10:00:00Z`,
								},
							],
							slotProps: customOn.value
								? { cellDisabled: { className: 'vue-disabled-cell' } }
								: undefined,
							isCellDisabled: customOn.value
								? (cell) => cell.start.startsWith(todayDatePart)
								: undefined,
							onMoreEventsClick: (_day, evs) => {
								moreClicks.push(evs.length)
							},
						},
						customOn.value
							? {
									event: ({ event }: { event: { title: string } }) => [
										h(
											'span',
											{ 'data-testid': 'vue-custom-ev' },
											`Custom:${event.title}`
										),
									],
									hour: ({ date }: { date: string }) => [
										h(
											'span',
											{ 'data-testid': 'vue-custom-hour' },
											`HR:${date.slice(11, 13)}`
										),
									],
									'current-time-indicator': ({ axis }: { axis?: string }) => [
										h(
											'span',
											{ 'data-testid': 'vue-custom-now' },
											`NOW:${axis}`
										),
									],
								}
							: undefined
					)
			},
		}

		const app = createApp(Root)
		app.mount(host)

		expect(
			host.querySelector('[data-testid="vue-custom-ev"]')?.textContent
		).toBe('Custom:Vue Render Event')
		expect(
			host.querySelectorAll('[data-testid="vue-custom-hour"]').length
		).toBeGreaterThan(0)
		expect(
			host.querySelector('[data-testid="vue-custom-now"]')?.textContent
		).toBe('NOW:vertical')
		expect(host.querySelectorAll('.vue-disabled-cell').length).toBeGreaterThan(
			0
		)

		customOn.value = false
		await nextTick()

		expect(host.querySelectorAll('[data-testid="vue-custom-ev"]').length).toBe(
			0
		)
		expect(
			host.querySelectorAll('[data-testid="vue-custom-hour"]').length
		).toBe(0)
		expect(host.querySelectorAll('[data-testid="vue-custom-now"]').length).toBe(
			0
		)
		expect(host.querySelectorAll('.vue-disabled-cell').length).toBe(0)
		expect(host.textContent).toContain('Vue Render Event')

		app.unmount()
	})

	it('forwards className, theme, disableNonBusinessHours, and function translations as direct Vue props and clears omitted props', async () => {
		const host = document.createElement('div')
		document.body.appendChild(host)

		const todayIso = toOffsetIso(now('UTC'))
		const withCustom = ref(true)

		const Root = {
			setup() {
				return () =>
					h(
						IlamyCalendar,
						withCustom.value
							? {
									initialDate: todayIso,
									initialView: 'week',
									timezone: 'UTC',
									className: 'vue-direct-root',
									theme: 'dark',
									disableNonBusinessHours: true,
									translations: (key: string) => `vue:${key}`,
									isCellDisabled: () => true,
								}
							: {
									initialDate: todayIso,
									initialView: 'week',
									timezone: 'UTC',
								}
					)
			},
		}

		const app = createApp(Root)
		app.mount(host)
		const rootEl = host.querySelector('[data-ilamy-root]')
		expect(rootEl?.classList.contains('vue-direct-root')).toBe(true)
		expect(rootEl?.getAttribute('data-theme')).toBe('dark')
		expect(rootEl?.textContent).toContain('vue:today')
		expect(
			host.querySelectorAll('[data-disabled="true"]').length
		).toBeGreaterThan(0)

		withCustom.value = false
		await nextTick()
		expect(rootEl?.classList.contains('vue-direct-root')).toBe(false)
		expect(rootEl?.hasAttribute('data-theme')).toBe(false)
		expect(host.querySelectorAll('[data-disabled="true"]').length).toBe(0)

		app.unmount()
	})

	it('opens default form when no click listener is bound, and suppresses form + fires once when @event-click/@cell-click is bound (A1)', async () => {
		const host1 = document.createElement('div')
		document.body.appendChild(host1)
		const app1 = createApp({
			render: () =>
				h(IlamyCalendar, {
					initialDate: '2026-11-19T09:00:00Z',
					initialView: 'month',
					timezone: 'UTC',
					events: [
						{
							id: 'v-1',
							title: 'Vue Default Dialog',
							start: '2026-11-19T10:00:00Z',
							end: '2026-11-19T11:00:00Z',
						},
					],
				}),
		})
		app1.mount(host1)
		await nextTick()
		host1
			.querySelector<HTMLElement>('[data-testid="calendar-event-v-1"]')
			?.click()
		await nextTick()
		expect(
			host1.querySelector('[data-testid="dom-event-dialog"]')
		).not.toBeNull()
		app1.unmount()

		const host2 = document.createElement('div')
		document.body.appendChild(host2)
		const eventClicks: string[] = []
		const cellClicks: string[] = []
		const app2 = createApp({
			render: () =>
				h(IlamyCalendar, {
					initialDate: '2026-11-19T09:00:00Z',
					initialView: 'month',
					timezone: 'UTC',
					events: [
						{
							id: 'v-2',
							title: 'Vue Listener Event',
							start: '2026-11-19T10:00:00Z',
							end: '2026-11-19T11:00:00Z',
						},
					],
					onEventClick: (ev: { id: string | number }) => {
						eventClicks.push(String(ev.id))
					},
					onCellClick: (cell: { start: string }) => {
						cellClicks.push(cell.start)
					},
				}),
		})
		app2.mount(host2)
		await nextTick()
		host2
			.querySelector<HTMLElement>('[data-testid="calendar-event-v-2"]')
			?.click()
		await nextTick()
		host2
			.querySelector<HTMLElement>('[data-testid="day-cell-2026-11-20"]')
			?.click()
		await nextTick()
		expect(eventClicks).toEqual(['v-2'])
		expect(cellClicks).toHaveLength(1)
		expect(host2.querySelector('[data-testid="dom-event-dialog"]')).toBeNull()
		app2.unmount()
	})

	it('forwards second date argument on exposed setView(view, date) (C2)', async () => {
		const host = document.createElement('div')
		document.body.appendChild(host)
		const calRef = ref<InstanceType<typeof IlamyCalendar> | null>(null)
		const dateChanges: string[] = []
		const app = createApp({
			render: () =>
				h(IlamyCalendar, {
					ref: calRef,
					initialDate: '2026-11-19T09:00:00Z',
					initialView: 'month',
					timezone: 'UTC',
					onDateChange: (d: string) => dateChanges.push(d),
				}),
		})
		app.mount(host)
		await nextTick()
		;(
			calRef.value as unknown as { setView: (v: string, d?: string) => void }
		)?.setView('day', '2026-11-25T10:00:00Z')
		await nextTick()
		expect(dateChanges.at(-1)).toBe('2026-11-25T10:00:00+00:00')
		app.unmount()
	})
})
