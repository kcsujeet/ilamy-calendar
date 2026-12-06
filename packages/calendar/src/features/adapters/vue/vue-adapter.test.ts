import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, h, nextTick, ref } from 'vue'
import { now, toOffsetIso } from '../../../utils/temporal'
import { IlamyCalendar, useIlamyCalendar } from './index'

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

	it('forwards render props and clears them cleanly when toggled off', async () => {
		const host = document.createElement('div')
		document.body.appendChild(host)

		const todayIso = toOffsetIso(now('UTC'))
		const todayDatePart = todayIso.slice(0, 10)
		const customOn = ref(true)
		const moreClicks: number[] = []

		const Root = {
			setup() {
				return () =>
					h(IlamyCalendar, {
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
						renderEvent: customOn.value
							? (container, ctx) => {
									const span = document.createElement('span')
									span.dataset.testid = 'vue-custom-ev'
									span.textContent = `Custom:${ctx.event.title}`
									container.appendChild(span)
									return undefined
								}
							: undefined,
						renderHour: customOn.value
							? (container, iso) => {
									const span = document.createElement('span')
									span.dataset.testid = 'vue-custom-hour'
									span.textContent = `HR:${iso.slice(11, 13)}`
									container.appendChild(span)
									return undefined
								}
							: undefined,
						renderCurrentTimeIndicator: customOn.value
							? (container) => {
									const span = document.createElement('span')
									span.dataset.testid = 'vue-custom-now'
									span.textContent = 'NOW-MARKER'
									container.appendChild(span)
									return undefined
								}
							: undefined,
						classesOverride: customOn.value
							? { disabledCell: 'vue-disabled-cell' }
							: undefined,
						isCellDisabled: customOn.value
							? (cell) => cell.start.startsWith(todayDatePart)
							: undefined,
						onMoreEventsClick: (_day, evs) => {
							moreClicks.push(evs.length)
						},
					})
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
		).toBe('NOW-MARKER')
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

	it('clears omitted keys when :options object is replaced', async () => {
		const host = document.createElement('div')
		document.body.appendChild(host)

		const todayIso = toOffsetIso(now('UTC'))
		const withCustom = ref(true)

		const Root = {
			setup() {
				return () =>
					h(IlamyCalendar, {
						options: withCustom.value
							? {
									initialDate: todayIso,
									initialView: 'week',
									timezone: 'UTC',
									renderHour: (container, iso) => {
										const span = document.createElement('span')
										span.dataset.testid = 'vue-opts-hour'
										span.textContent = `OPT:${iso.slice(11, 13)}`
										container.appendChild(span)
										return undefined
									},
								}
							: {
									initialDate: todayIso,
									initialView: 'week',
									timezone: 'UTC',
								},
					})
			},
		}

		const app = createApp(Root)
		app.mount(host)
		expect(
			host.querySelectorAll('[data-testid="vue-opts-hour"]').length
		).toBeGreaterThan(0)

		withCustom.value = false
		await nextTick()
		expect(host.querySelectorAll('[data-testid="vue-opts-hour"]').length).toBe(
			0
		)

		app.unmount()
	})
})
