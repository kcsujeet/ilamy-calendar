import { describe, expect, it } from 'bun:test'
import { parseDate } from '@/utils/temporal/temporal.utils'
import {
	formatAllDayCellAriaLabel,
	formatDayCellAriaLabel,
	formatTimeSlotAriaLabel,
	resolveGridNavigationStep,
} from './grid-keyboard-nav.utils'

const at = (iso: string, tz = 'UTC') => {
	const d = parseDate(iso, tz)
	if (!d) throw new Error(`Invalid date: ${iso}`)
	return d
}

describe('grid keyboard navigation aria-labels', () => {
	it('formats day, all-day, and time slot labels with full date and optional resource title', () => {
		const date = at('2026-12-19T09:00:00Z')
		expect(formatDayCellAriaLabel(date, 'en-US')).toBe(
			'Saturday, December 19, 2026'
		)
		expect(formatDayCellAriaLabel(date, 'en-US', 'Room A')).toBe(
			'Room A, Saturday, December 19, 2026'
		)
		expect(formatAllDayCellAriaLabel(date, 'All day', 'en-US')).toBe(
			'All day, Saturday, December 19, 2026'
		)
		expect(formatAllDayCellAriaLabel(date, 'All day', 'en-US', 'Room A')).toBe(
			'Room A, All day, Saturday, December 19, 2026'
		)
		expect(formatTimeSlotAriaLabel(date, '12-hour', 'en-US')).toContain(
			'Saturday, December 19, 2026'
		)
		expect(formatTimeSlotAriaLabel(date, '12-hour', 'en-US')).toContain('9:00')
		expect(
			formatTimeSlotAriaLabel(date, '24-hour', 'en-US', 'Room B')
		).toContain('Room B')
		expect(formatTimeSlotAriaLabel(date, '24-hour', 'en-US')).toContain('09:00')
	})
})

describe('resolveGridNavigationStep', () => {
	it('wraps month cells across rows and flips period past start/end boundaries', () => {
		expect(
			resolveGridNavigationStep({
				key: 'ArrowRight',
				mode: 'month',
				row: 0,
				col: 6,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'focus', row: 1, col: 0 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowLeft',
				mode: 'month',
				row: 1,
				col: 0,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'focus', row: 0, col: 6 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowRight',
				mode: 'month',
				row: 4,
				col: 6,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 0, col: 0 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowDown',
				mode: 'month',
				row: 4,
				col: 3,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 0, col: 3 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowUp',
				mode: 'month',
				row: 0,
				col: 2,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'flip', direction: -1, row: 'last', col: 2 })
	})

	it('handles Home, End, PageUp, PageDown, Enter, Space, and RTL swaps', () => {
		expect(
			resolveGridNavigationStep({
				key: 'Home',
				mode: 'month',
				row: 2,
				col: 5,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'focus', row: 2, col: 0 })

		expect(
			resolveGridNavigationStep({
				key: 'End',
				mode: 'month',
				row: 2,
				col: 1,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'focus', row: 2, col: 6 })

		expect(
			resolveGridNavigationStep({
				key: 'PageDown',
				mode: 'time-grid',
				row: 9,
				col: 2,
				rowCount: 25,
				colCount: 7,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 9, col: 2 })

		expect(
			resolveGridNavigationStep({
				key: 'PageUp',
				mode: 'time-grid',
				row: 9,
				col: 2,
				rowCount: 25,
				colCount: 7,
			})
		).toEqual({ kind: 'flip', direction: -1, row: 9, col: 2 })

		expect(
			resolveGridNavigationStep({
				key: 'Enter',
				mode: 'month',
				row: 0,
				col: 0,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'activate' })

		expect(
			resolveGridNavigationStep({
				key: ' ',
				mode: 'month',
				row: 0,
				col: 0,
				rowCount: 5,
				colCount: 7,
			})
		).toEqual({ kind: 'activate' })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowLeft',
				mode: 'time-grid',
				row: 4,
				col: 6,
				rowCount: 24,
				colCount: 7,
				isRtl: true,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 4, col: 0 })
	})

	it('flips horizontally for time-grid and horizontal-resource, and vertically for vertical-daily-resource', () => {
		expect(
			resolveGridNavigationStep({
				key: 'ArrowRight',
				mode: 'time-grid',
				row: 9,
				col: 6,
				rowCount: 25,
				colCount: 7,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 9, col: 0 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowDown',
				mode: 'time-grid',
				row: 24,
				col: 3,
				rowCount: 25,
				colCount: 7,
			})
		).toEqual({ kind: 'none' })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowRight',
				mode: 'time-grid',
				row: 9,
				col: 0,
				rowCount: 25,
				colCount: 1,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 9, col: 0 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowDown',
				mode: 'vertical-daily-resource',
				row: 6,
				col: 1,
				rowCount: 7,
				colCount: 3,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 0, col: 1 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowRight',
				mode: 'vertical-daily-resource',
				row: 2,
				col: 2,
				rowCount: 7,
				colCount: 3,
			})
		).toEqual({ kind: 'none' })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowRight',
				mode: 'horizontal-resource',
				row: 1,
				col: 23,
				rowCount: 3,
				colCount: 24,
			})
		).toEqual({ kind: 'flip', direction: 1, row: 1, col: 0 })

		expect(
			resolveGridNavigationStep({
				key: 'ArrowDown',
				mode: 'horizontal-resource',
				row: 2,
				col: 5,
				rowCount: 3,
				colCount: 24,
			})
		).toEqual({ kind: 'none' })
	})
})
