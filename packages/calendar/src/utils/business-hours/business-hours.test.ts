import { describe, expect, it } from 'bun:test'
import {
	isBusinessDay,
	isBusinessHour,
	isRangeWithinBusinessHours,
} from './business-hours.utils'
import { isSelectionAllowed } from './business-hours-range.utils'
import { parseDate } from '../temporal/temporal.utils'

const at = (iso: string, tz = 'UTC') => {
	const d = parseDate(iso, tz)
	if (!d) throw new Error(`Invalid date: ${iso}`)
	return d
}

describe('core business hours (all-7-days default when daysOfWeek omitted)', () => {
	it('defaults omitted daysOfWeek on a single object to all 7 days (A6)', () => {
		const mon = at('2026-03-02T10:00:00Z') // Monday
		const sat = at('2026-03-07T10:00:00Z') // Saturday
		const sun = at('2026-03-08T10:00:00Z') // Sunday
		const bh = { startTime: 9, endTime: 17 }

		expect(isBusinessDay(mon, bh)).toBe(true)
		expect(isBusinessDay(sat, bh)).toBe(true)
		expect(isBusinessDay(sun, bh)).toBe(true)
	})

	it('applies an array entry whose daysOfWeek is omitted to all 7 days and respects explicit empty array (A6)', () => {
		const mon = at('2026-03-02T10:00:00Z')
		const tue = at('2026-03-03T10:00:00Z')
		const sat = at('2026-03-07T10:00:00Z')
		const bh = [
			{ startTime: 9, endTime: 17 },
			{ daysOfWeek: ['tuesday' as const], startTime: 10, endTime: 14 },
		]

		expect(isBusinessDay(mon, bh)).toBe(true)
		expect(isBusinessDay(tue, bh)).toBe(true)
		expect(isBusinessDay(sat, bh)).toBe(true)
		expect(isBusinessHour({ date: mon, hour: 9, businessHours: bh })).toBe(true)
		expect(isBusinessHour({ date: sat, hour: 16, businessHours: bh })).toBe(
			true
		)
		expect(
			isBusinessDay(mon, { daysOfWeek: [], startTime: 9, endTime: 17 })
		).toBe(false)
	})

	it('checks whole-range containment in isRangeWithinBusinessHours', () => {
		const weekdayBh = {
			daysOfWeek: [
				'monday' as const,
				'tuesday' as const,
				'wednesday' as const,
				'thursday' as const,
				'friday' as const,
			],
			startTime: 9,
			endTime: 17,
		}
		const allDaysBh = { startTime: 9, endTime: 17 }

		// Fully inside 9-17 on Monday -> true
		expect(
			isRangeWithinBusinessHours({
				start: at('2026-03-02T10:00:00Z'),
				end: at('2026-03-02T12:00:00Z'),
				businessHours: weekdayBh,
			})
		).toBe(true)

		// Starts at 16:00, ends at 18:00 (past 17:00) -> false
		expect(
			isRangeWithinBusinessHours({
				start: at('2026-03-02T16:00:00Z'),
				end: at('2026-03-02T18:00:00Z'),
				businessHours: weekdayBh,
			})
		).toBe(false)

		// Saturday with explicit weekdayBh -> false; with omitted daysOfWeek -> true
		expect(
			isRangeWithinBusinessHours({
				start: at('2026-03-07T10:00:00Z'),
				end: at('2026-03-07T11:00:00Z'),
				businessHours: weekdayBh,
			})
		).toBe(false)
		expect(
			isRangeWithinBusinessHours({
				start: at('2026-03-07T10:00:00Z'),
				end: at('2026-03-07T11:00:00Z'),
				businessHours: allDaysBh,
			})
		).toBe(true)

		// All-day Monday -> true; all-day Fri-Sun under weekdayBh -> false
		expect(
			isRangeWithinBusinessHours({
				start: at('2026-03-02T00:00:00Z'),
				end: at('2026-03-03T00:00:00Z'),
				allDay: true,
				businessHours: weekdayBh,
			})
		).toBe(true)
		expect(
			isRangeWithinBusinessHours({
				start: at('2026-03-06T00:00:00Z'),
				end: at('2026-03-08T00:00:00Z'),
				allDay: true,
				businessHours: weekdayBh,
			})
		).toBe(false)
	})

	it('allows dragToCreate selection even when disableCellClick is true (A12)', () => {
		const cell = {
			start: '2026-03-02T10:00:00+00:00',
			end: '2026-03-02T11:00:00+00:00',
			allDay: false,
		}
		expect(isSelectionAllowed(cell, { disableCellClick: true }, 'UTC')).toBe(
			true
		)
		expect(
			isSelectionAllowed(
				cell,
				{
					disableCellClick: true,
					isCellDisabled: () => true,
				},
				'UTC'
			)
		).toBe(false)
	})

	it('enforces business hours when disableNonBusinessHours is true (Phase 2)', () => {
		const outside = {
			start: '2026-03-02T07:00:00+00:00',
			end: '2026-03-02T08:00:00+00:00',
			allDay: false,
		}
		const bh = {
			daysOfWeek: ['monday' as const],
			startTime: 9,
			endTime: 17,
		}
		expect(isSelectionAllowed(outside, { businessHours: bh }, 'UTC')).toBe(true)
		expect(
			isSelectionAllowed(
				outside,
				{ businessHours: bh, disableNonBusinessHours: true },
				'UTC'
			)
		).toBe(false)
	})
})
