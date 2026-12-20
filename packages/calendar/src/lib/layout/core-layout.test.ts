import { describe, expect, it } from 'bun:test'
import { getDayHours, getWeekDays } from '@/utils/core-date-grid.utils'
import { parseDate } from '@/utils/temporal'
import { getHorizontalBarStyle } from './core-layout-geometry.utils'
import { layoutHorizontal } from './core-layout-horizontal.utils'
import { layoutVertical } from './core-layout-vertical.utils'

const at = (iso: string, tz = 'UTC') => {
	const d = parseDate(iso, tz)
	if (!d) throw new Error(`Invalid date: ${iso}`)
	return d
}

describe('core headless layout engines', () => {
	it('places multi-day and overflowing events in layoutHorizontal', () => {
		const days = getWeekDays(at('2026-03-04T00:00:00Z'), 0)
		const events = [
			{
				id: '1',
				title: 'Span',
				start: '2026-03-02T00:00:00Z',
				end: '2026-03-05T00:00:00Z',
				allDay: true,
			},
			{
				id: '2',
				title: 'Single',
				start: '2026-03-02T09:00:00Z',
				end: '2026-03-02T10:00:00Z',
			},
		]

		const { positionedEvents } = layoutHorizontal({
			days,
			events,
			dayMaxEvents: 4,
			gridType: 'day',
		})

		expect(positionedEvents.map((p) => p.event.id)).toEqual(['1', '2'])
		expect(positionedEvents.at(0)?.row).toBe(0)
		expect(positionedEvents.at(1)?.row).toBe(1)
	})

	it('places overlapping timed events across a DST transition on clock rows in layoutVertical', () => {
		// 2025-03-09 in America/New_York is spring-forward (23-hour day).
		// 09:00-11:00 still sits at row 9 (top = 9/24 * 100 = 37.5%, height = 2/24 * 100).
		const hours = getDayHours({
			referenceDate: at('2025-03-09T00:00', 'America/New_York'),
		})
		const events = [
			{
				id: '1',
				title: 'Morning',
				start: '2025-03-09T09:00:00-04:00',
				end: '2025-03-09T11:00:00-04:00',
			},
		]

		const placed = layoutVertical({
			days: hours,
			gridType: 'hour',
			events,
		})

		expect(placed).toHaveLength(1)
		expect(placed.at(0)?.top).toBeCloseTo(37.5, 4)
		expect(placed.at(0)?.height).toBeCloseTo((2 / 24) * 100, 4)
	})

	it('emits symmetric left and right horizontal bar insets in getHorizontalBarStyle', () => {
		const style = getHorizontalBarStyle(
			{
				kind: 'horizontal',
				event: {
					id: '1',
					title: 'Span',
					start: '2026-03-01T00:00:00Z',
					end: '2026-03-08T00:00:00Z',
				},
				left: 0,
				width: 100,
				row: 0,
				isTruncatedStart: true,
				isTruncatedEnd: true,
			},
			25,
			24
		)

		expect(style).toEqual({
			left: 'calc(0% + var(--spacing, 0.25rem) * 0.5)',
			width: 'calc(100% - var(--spacing, 0.25rem) * 1)',
			top: '25px',
			height: '24px',
		})
	})

	describe('layoutVertical minEventDurationUnits', () => {
		const hours = getDayHours({
			referenceDate: at('2026-03-10T00:00:00Z'),
		})

		it('expands a 5-minute event to minEventDurationUnits while keeping its true start time', () => {
			const placed = layoutVertical({
				days: hours,
				gridType: 'hour',
				minEventDurationUnits: 0.25,
				events: [
					{
						id: 'short-1',
						title: 'Quick check-in',
						start: '2026-03-10T09:00:00Z',
						end: '2026-03-10T09:05:00Z',
					},
				],
			})

			expect(placed).toHaveLength(1)
			expect(placed.at(0)?.top).toBeCloseTo((9 / 24) * 100, 4)
			expect(placed.at(0)?.height).toBeCloseTo((0.25 / 24) * 100, 4)
			expect(placed.at(0)?.left).toBe(0)
			expect(placed.at(0)?.width).toBe(100)
		})

		it('clusters back-to-back short events that overlap after applying minEventDurationUnits', () => {
			const placed = layoutVertical({
				days: hours,
				gridType: 'hour',
				minEventDurationUnits: 0.25,
				events: [
					{
						id: 's1',
						title: 'First 5m',
						start: '2026-03-10T09:00:00Z',
						end: '2026-03-10T09:05:00Z',
					},
					{
						id: 's2',
						title: 'Second 5m',
						start: '2026-03-10T09:05:00Z',
						end: '2026-03-10T09:10:00Z',
					},
				],
			})

			expect(placed).toHaveLength(2)
			const first = placed.find((p) => p.event.id === 's1')
			const second = placed.find((p) => p.event.id === 's2')
			expect(first?.left).toBe(0)
			expect(second?.left).toBe(25)
			expect(first?.zIndex).toBe(1)
			expect(second?.zIndex).toBe(2)
		})

		it('keeps non-colliding short events in separate full-width clusters', () => {
			const placed = layoutVertical({
				days: hours,
				gridType: 'hour',
				minEventDurationUnits: 0.25,
				events: [
					{
						id: 'a',
						title: 'A',
						start: '2026-03-10T09:00:00Z',
						end: '2026-03-10T09:05:00Z',
					},
					{
						id: 'b',
						title: 'B',
						start: '2026-03-10T09:15:00Z',
						end: '2026-03-10T09:20:00Z',
					},
				],
			})

			expect(placed).toHaveLength(2)
			expect(placed.every((p) => p.left === 0 && p.width === 100)).toBe(true)
		})

		it('keeps touching 20-minute events in separate full-width clusters without float drift', () => {
			const placed = layoutVertical({
				days: hours,
				gridType: 'hour',
				minEventDurationUnits: 0.25,
				events: [
					{
						id: 't1',
						title: '09:00-09:20',
						start: '2026-03-10T09:00:00Z',
						end: '2026-03-10T09:20:00Z',
					},
					{
						id: 't2',
						title: '09:20-09:40',
						start: '2026-03-10T09:20:00Z',
						end: '2026-03-10T09:40:00Z',
					},
				],
			})

			expect(placed).toHaveLength(2)
			expect(placed.every((p) => p.left === 0 && p.width === 100)).toBe(true)
		})

		it('clamps minEventDurationUnits at the column bottom without shifting top earlier', () => {
			const placed = layoutVertical({
				days: hours,
				gridType: 'hour',
				minEventDurationUnits: 0.25,
				events: [
					{
						id: 'late',
						title: 'Late ping',
						start: '2026-03-10T23:55:00Z',
						end: '2026-03-11T00:00:00Z',
					},
				],
			})

			expect(placed).toHaveLength(1)
			const item = placed.at(0)
			expect(item?.top).toBeCloseTo(((23 + 55 / 60) / 24) * 100, 4)
			expect(item?.height).toBeCloseTo((5 / 60 / 24) * 100, 4)
			expect((item?.top ?? 0) + (item?.height ?? 0)).toBeLessThanOrEqual(
				100.0001
			)
		})

		it('drops off-screen events instead of inflating them at top: 0', () => {
			const visibleHours = getDayHours({
				referenceDate: at('2026-03-10T00:00:00Z'),
			}).slice(9, 17)
			const placed = layoutVertical({
				days: visibleHours,
				gridType: 'hour',
				minEventDurationUnits: 0.25,
				events: [
					{
						id: 'early',
						title: 'Before grid',
						start: '2026-03-10T07:00:00Z',
						end: '2026-03-10T08:00:00Z',
					},
				],
			})

			expect(placed).toEqual([])
		})

		it('keeps exact proportional height when minEventDurationUnits is 0 or omitted', () => {
			const events = [
				{
					id: 's1',
					title: 'First 5m',
					start: '2026-03-10T09:00:00Z',
					end: '2026-03-10T09:05:00Z',
				},
				{
					id: 's2',
					title: 'Second 5m',
					start: '2026-03-10T09:05:00Z',
					end: '2026-03-10T09:10:00Z',
				},
			]

			for (const minEventDurationUnits of [0, undefined]) {
				const placed = layoutVertical({
					days: hours,
					gridType: 'hour',
					minEventDurationUnits,
					events,
				})
				expect(placed).toHaveLength(2)
				expect(placed.at(0)?.height).toBeCloseTo((5 / 60 / 24) * 100, 4)
				expect(placed.every((p) => p.left === 0 && p.width === 100)).toBe(true)
			}
		})

		it('ignores minEventDurationUnits on gridType day', () => {
			const days = getWeekDays(at('2026-03-10T00:00:00Z'), 0)
			const placed = layoutVertical({
				days,
				gridType: 'day',
				minEventDurationUnits: 3,
				events: [
					{
						id: 'one-day',
						title: 'One day',
						start: '2026-03-10T00:00:00Z',
						end: '2026-03-11T00:00:00Z',
					},
				],
			})

			expect(placed).toHaveLength(1)
			expect(placed.at(0)?.height).toBeCloseTo((1 / 7) * 100, 4)
		})
	})
})
