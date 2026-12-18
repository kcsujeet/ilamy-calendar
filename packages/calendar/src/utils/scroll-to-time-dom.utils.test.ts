import { afterEach, describe, expect, it, setSystemTime } from 'bun:test'
import { applyInitialScrollIfNeeded } from './scroll-to-time-dom.utils'

afterEach(() => setSystemTime())

const ROW_HEIGHT = 60
const COL_WIDTH = 64

const mockRect = (el: HTMLElement, rect: Partial<DOMRect>) => {
	const full = {
		top: 0,
		left: 0,
		width: 0,
		height: 0,
		right: 0,
		bottom: 0,
		x: 0,
		y: 0,
		toJSON: () => ({}),
		...rect,
	} as DOMRect
	el.getBoundingClientRect = () => full
}

const makeViewport = () => {
	const calls: ScrollToOptions[] = []
	const viewport = document.createElement('div')
	viewport.scrollTo = ((options?: ScrollToOptions | number, y?: number) => {
		if (typeof options === 'object' && options !== null) {
			calls.push(options)
		} else if (typeof options === 'number') {
			calls.push({ left: options, top: y })
		}
	}) as HTMLElement['scrollTo']
	return { viewport, calls }
}

const appendHourRow = (
	parent: HTMLElement,
	{
		hour,
		part,
		date,
		index,
		axis,
	}: {
		hour: number
		part?: string
		date?: string
		index: number
		axis: 'vertical' | 'horizontal'
	}
) => {
	const el = document.createElement('div')
	el.setAttribute('data-hour', String(hour).padStart(2, '0'))
	if (part) el.setAttribute('data-ilamy-part', part)
	if (date) el.setAttribute('data-date', date)
	mockRect(
		el,
		axis === 'vertical'
			? { top: index * ROW_HEIGHT, height: ROW_HEIGHT }
			: { left: index * COL_WIDTH, width: COL_WIDTH }
	)
	parent.appendChild(el)
	return el
}

describe('scroll-to-time-dom.utils', () => {
	const springHours = [
		0, 1, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
		21, 22, 23,
	]

	it('scrolls spring-forward DST vertical axis [00, 01, 03, 03, 04..23] to 08:00 instead of truncating at duplicate 03', () => {
		const { viewport, calls } = makeViewport()
		springHours.forEach((hour, index) => {
			appendHourRow(viewport, {
				hour,
				part: 'time-axis-hour',
				index,
				axis: 'vertical',
			})
		})

		const lastScrolledKeyRef = { current: null as string | null }
		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef,
			scrollKey: 'week:2025-03-09',
			scrollTime: '08:00',
			scrollToNow: false,
			axis: 'vertical',
			enabled: true,
		})

		expect(calls).toEqual([{ top: 8 * ROW_HEIGHT, behavior: 'auto' }])
		expect(lastScrolledKeyRef.current).toBe('week:2025-03-09|08:00|false')
	})

	it('lands on the first 03:00 row with fraction 0 when scrolling to spring-skipped 02:30', () => {
		const { viewport, calls } = makeViewport()
		springHours.forEach((hour, index) => {
			appendHourRow(viewport, {
				hour,
				part: 'time-axis-hour',
				index,
				axis: 'vertical',
			})
		})

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'day:2025-03-09',
			scrollTime: '02:30',
			scrollToNow: false,
			axis: 'vertical',
			enabled: true,
		})

		expect(calls).toEqual([{ top: 2 * ROW_HEIGHT, behavior: 'auto' }])
	})

	it('ignores time-slot [data-hour] elements when time-axis-hour exists', () => {
		const { viewport, calls } = makeViewport()
		// Add a stray early [data-hour="08"] time-slot with wrong top before time-axis-hour
		appendHourRow(viewport, {
			hour: 8,
			part: 'time-slot',
			index: 99,
			axis: 'vertical',
		})
		for (let h = 0; h < 24; h++) {
			appendHourRow(viewport, {
				hour: h,
				part: 'time-axis-hour',
				index: h,
				axis: 'vertical',
			})
		}

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'week:ordinary',
			scrollTime: '08:00',
			scrollToNow: false,
			axis: 'vertical',
			enabled: true,
		})

		expect(calls).toEqual([{ top: 8 * ROW_HEIGHT, behavior: 'auto' }])
	})

	it('stays on day 0 in horizontal 1-hour-per-day grids using data-date when target hour exceeds visible window', () => {
		const { viewport, calls } = makeViewport()
		;['2025-03-10', '2025-03-11', '2025-03-12'].forEach((date, index) => {
			appendHourRow(viewport, {
				hour: 8,
				part: 'res-h-hour-cell',
				date,
				index,
				axis: 'horizontal',
			})
		})

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'res-h:week',
			scrollTime: '10:00',
			scrollToNow: false,
			axis: 'horizontal',
			enabled: true,
		})

		expect(calls).toEqual([{ left: 0, behavior: 'auto' }])
	})

	it('falls back to generic [data-hour] without data-date across spring DST and multi-day wrap', () => {
		const { viewport, calls } = makeViewport()
		springHours.forEach((hour, index) => {
			appendHourRow(viewport, { hour, index, axis: 'vertical' })
		})
		for (let h = 0; h < 24; h++) {
			appendHourRow(viewport, { hour: h, index: 24 + h, axis: 'vertical' })
		}

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'fallback-spring',
			scrollTime: '23:30',
			scrollToNow: false,
			axis: 'vertical',
			enabled: true,
		})

		expect(calls).toEqual([{ top: 23.5 * ROW_HEIGHT, behavior: 'auto' }])
	})

	const appendTimedCell = (
		parent: HTMLElement,
		{
			startIso,
			endIso,
			hour,
			minute,
			date,
			resourceId,
			allDay = false,
			offsetPx,
			sizePx,
			axis,
		}: {
			startIso: string
			endIso: string
			hour: number
			minute?: number
			date: string
			resourceId?: string
			allDay?: boolean
			offsetPx: number
			sizePx: number
			axis: 'vertical' | 'horizontal'
		}
	) => {
		const el = document.createElement('div')
		el.dataset.start = startIso
		el.dataset.end = endIso
		el.dataset.hour = String(hour).padStart(2, '0')
		if (minute !== undefined) el.dataset.minute = String(minute)
		el.dataset.date = date
		if (resourceId !== undefined) el.dataset.resourceId = resourceId
		el.dataset.allDay = String(allDay)
		mockRect(
			el,
			axis === 'vertical'
				? { top: offsetPx, height: sizePx }
				: { left: offsetPx, width: sizePx }
		)
		parent.appendChild(el)
		return el
	}

	it('scrollToNow lands at the start of the current hour in a vertical 60-minute grid', () => {
		setSystemTime(new Date('2025-03-12T14:40:00.000Z'))
		const { viewport, calls } = makeViewport()
		for (let h = 0; h < 24; h++) {
			const startIso = `2025-03-12T${String(h).padStart(2, '0')}:00:00.000Z`
			const nextHour = (h + 1) % 24
			const endDate = h === 23 ? '2025-03-13' : '2025-03-12'
			const endIso = `${endDate}T${String(nextHour).padStart(2, '0')}:00:00.000Z`
			appendTimedCell(viewport, {
				startIso,
				endIso,
				hour: h,
				minute: 0,
				date: '2025-03-12',
				offsetPx: h * ROW_HEIGHT,
				sizePx: ROW_HEIGHT,
				axis: 'vertical',
			})
		}

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'week:now-60m',
			scrollToNow: true,
			axis: 'vertical',
			enabled: true,
		})

		expect(calls).toEqual([{ top: 14 * ROW_HEIGHT, behavior: 'auto' }])
	})

	it('scrollToNow walks back to the :00 slot of the current hour in a 15-minute grid', () => {
		setSystemTime(new Date('2025-03-12T14:40:00.000Z'))
		const { viewport, calls } = makeViewport()
		const slotHeight = ROW_HEIGHT / 4
		let index = 0
		for (let h = 0; h < 24; h++) {
			for (let m = 0; m < 60; m += 15) {
				const startIso = `2025-03-12T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000Z`
				const nextTotalMin = h * 60 + m + 15
				const endHour = Math.floor(nextTotalMin / 60) % 24
				const endMin = nextTotalMin % 60
				const endDate = nextTotalMin >= 24 * 60 ? '2025-03-13' : '2025-03-12'
				const endIso = `${endDate}T${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}:00.000Z`
				appendTimedCell(viewport, {
					startIso,
					endIso,
					hour: h,
					minute: m,
					date: '2025-03-12',
					offsetPx: index * slotHeight,
					sizePx: slotHeight,
					axis: 'vertical',
				})
				index += 1
			}
		}

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'week:now-15m',
			scrollToNow: true,
			axis: 'vertical',
			enabled: true,
		})

		expect(calls).toEqual([{ top: 14 * ROW_HEIGHT, behavior: 'auto' }])
	})

	it('scrollToNow stops at the second occurrence of a fall-back DST duplicate hour', () => {
		// Second 01:00..01:45 (EST, UTC 06:00..07:00) at 01:35 EST
		setSystemTime(new Date('2025-11-02T06:35:00.000Z'))
		const { viewport, calls } = makeViewport()
		const slotHeight = ROW_HEIGHT / 4
		const slots = [
			{ utcHour: 5, min: 0 },
			{ utcHour: 5, min: 15 },
			{ utcHour: 5, min: 30 },
			{ utcHour: 5, min: 45 },
			{ utcHour: 6, min: 0 },
			{ utcHour: 6, min: 15 },
			{ utcHour: 6, min: 30 },
			{ utcHour: 6, min: 45 },
		]
		slots.forEach(({ utcHour, min }, index) => {
			const startIso = `2025-11-02T0${utcHour}:${String(min).padStart(2, '0')}:00.000Z`
			const endUtcMin = utcHour * 60 + min + 15
			const endHour = Math.floor(endUtcMin / 60)
			const endMin = endUtcMin % 60
			const endIso = `2025-11-02T0${endHour}:${String(endMin).padStart(2, '0')}:00.000Z`
			appendTimedCell(viewport, {
				startIso,
				endIso,
				hour: 1,
				minute: min,
				date: '2025-11-02',
				offsetPx: index * slotHeight,
				sizePx: slotHeight,
				axis: 'vertical',
			})
		})

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'dst-fallback-15m',
			scrollToNow: true,
			axis: 'vertical',
			enabled: true,
		})

		// Second 01:00 starts at index 4 (= 1 * ROW_HEIGHT), not index 0
		expect(calls).toEqual([{ top: ROW_HEIGHT, behavior: 'auto' }])
	})

	it('scrollToNow lands at the start of the current hour column in a horizontal timeline', () => {
		setSystemTime(new Date('2025-03-12T14:40:00.000Z'))
		const { viewport, calls } = makeViewport()
		for (let h = 0; h < 24; h++) {
			const startIso = `2025-03-12T${String(h).padStart(2, '0')}:00:00.000Z`
			const nextHour = (h + 1) % 24
			const endDate = h === 23 ? '2025-03-13' : '2025-03-12'
			const endIso = `${endDate}T${String(nextHour).padStart(2, '0')}:00:00.000Z`
			appendTimedCell(viewport, {
				startIso,
				endIso,
				hour: h,
				date: '2025-03-12',
				resourceId: 'r1',
				offsetPx: h * COL_WIDTH,
				sizePx: COL_WIDTH,
				axis: 'horizontal',
			})
		}

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'res-h:now',
			scrollToNow: true,
			axis: 'horizontal',
			enabled: true,
		})

		expect(calls).toEqual([{ left: 14 * COL_WIDTH, behavior: 'auto' }])
	})

	it('scrollToNow lands at the start of today in a day-only resource month grid', () => {
		setSystemTime(new Date('2025-03-12T14:40:00.000Z'))
		const { viewport, calls } = makeViewport()
		;['2025-03-10', '2025-03-11', '2025-03-12', '2025-03-13'].forEach(
			(date, index) => {
				const dayNum = Number.parseInt(date.slice(8), 10)
				const endIso = `2025-03-${String(dayNum + 1).padStart(2, '0')}T00:00:00.000Z`
				appendTimedCell(viewport, {
					startIso: `${date}T00:00:00.000Z`,
					endIso,
					hour: 0,
					date,
					resourceId: 'r1',
					allDay: true,
					offsetPx: index * COL_WIDTH,
					sizePx: COL_WIDTH,
					axis: 'horizontal',
				})
			}
		)

		applyInitialScrollIfNeeded({
			viewport,
			lastScrolledKeyRef: { current: null },
			scrollKey: 'res-month:now',
			scrollToNow: true,
			axis: 'horizontal',
			enabled: true,
		})

		expect(calls).toEqual([{ left: 2 * COL_WIDTH, behavior: 'auto' }])
	})
})
