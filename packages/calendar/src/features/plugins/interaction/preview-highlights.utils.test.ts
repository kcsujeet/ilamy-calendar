import { describe, expect, it } from 'bun:test'
import { parseDate } from '@ilamy/calendar'
import type { SnappedCell } from '@/features/plugins/interaction/interaction.types'
import {
	applySelectionHighlight,
	clearHighlights,
} from './preview-highlights.utils'

const d = (iso: string) => {
	const parsed = parseDate(iso, 'UTC')
	if (!parsed) throw new Error(`Invalid test date: ${iso}`)
	return parsed
}

const createCell = (attrs: {
	start: string
	end: string
	allDay?: boolean
	part?: string
	resourceId?: string
	axis?: 'vertical' | 'horizontal'
	snapMinutes?: number
}) => {
	const el = document.createElement('div')
	el.dataset.cell = 'true'
	el.dataset.ilamySlot = 'cell'
	el.dataset.start = attrs.start
	el.dataset.end = attrs.end
	if (attrs.part) el.dataset.ilamyPart = attrs.part
	if (attrs.allDay) el.dataset.allDay = 'true'
	if (attrs.resourceId !== undefined) el.dataset.resourceId = attrs.resourceId
	if (attrs.axis) el.dataset.timeAxis = attrs.axis
	if (attrs.snapMinutes !== undefined) {
		el.dataset.snapMinutes = String(attrs.snapMinutes)
	}
	return el
}

const buildSnapped = (
	element: HTMLElement,
	startIso: string,
	endIso: string,
	overrides: Partial<SnappedCell> = {}
): SnappedCell => ({
	start: d(startIso),
	end: d(endIso),
	allDay: element.dataset.allDay === 'true',
	isAllDaySlot: element.dataset.ilamyPart === 'all-day-cell',
	resourceId: element.dataset.resourceId,
	axis: element.dataset.timeAxis as 'vertical' | 'horizontal' | undefined,
	element,
	...overrides,
})

describe('applySelectionHighlight', () => {
	it('highlights all days across multi-week month drags with seamless inner borders', () => {
		const root = document.createElement('div')
		const cells: HTMLElement[] = []
		for (let week = 0; week < 2; week += 1) {
			const row = document.createElement('div')
			row.dataset.ilamyPart = 'month-row'
			const rowGrid = document.createElement('div')
			rowGrid.dataset.ilamySlot = 'grid-row'
			for (let day = 0; day < 7; day += 1) {
				const dayNum = 2 + week * 7 + day
				const startDay = String(dayNum).padStart(2, '0')
				const endDay = String(dayNum + 1).padStart(2, '0')
				const cell = createCell({
					start: `2025-03-${startDay}T00:00:00.000Z`,
					end: `2025-03-${endDay}T00:00:00.000Z`,
					allDay: true,
					part: 'day-cell',
				})
				cells.push(cell)
				rowGrid.appendChild(cell)
			}
			row.appendChild(rowGrid)
			root.appendChild(row)
		}

		// Tue Mar 4 (index 2) to Thu Mar 13 (index 11) -> 10 cells covered.
		const startCell = buildSnapped(
			cells[2],
			'2025-03-04T00:00:00.000Z',
			'2025-03-05T00:00:00.000Z'
		)
		const endCell = buildSnapped(
			cells[11],
			'2025-03-13T00:00:00.000Z',
			'2025-03-14T00:00:00.000Z'
		)

		applySelectionHighlight(root, startCell, endCell)

		// Unselected cells before Mar 4 and after Mar 13 have no highlight
		for (const idx of [0, 1, 12, 13]) {
			expect(cells[idx].dataset.selectRange).toBeUndefined()
			expect(
				cells[idx].querySelector('[data-ilamy-select-tint="true"]')
			).toBeNull()
		}

		// Selected cells Mar 4..13 (indices 2..11) all have tint overlays
		for (let idx = 2; idx <= 11; idx += 1) {
			expect(cells[idx].dataset.selectRange).toBe('true')
			const tint = cells[idx].querySelector<HTMLElement>(
				'[data-ilamy-select-tint="true"]'
			)
			expect(tint).not.toBeNull()
		}

		// Seam checks:
		// Mar 4 (top-left of week 0): top & left borders present, right & bottom omitted
		const mar4Tint = cells[2].querySelector<HTMLElement>(
			'[data-ilamy-select-tint="true"]'
		)!
		expect(mar4Tint.style.borderTopWidth).toBe('1.5px')
		expect(mar4Tint.style.borderLeftWidth).toBe('1.5px')
		expect(mar4Tint.style.borderRightWidth).toBe('0px')
		expect(mar4Tint.style.borderBottomWidth).toBe('0px')
		expect(mar4Tint.style.borderTopLeftRadius).toBe('4px')

		// Mar 7 (Fri, below is Mar 14 unselected): bottom border present, top/left/right omitted horizontally
		const mar7Tint = cells[5].querySelector<HTMLElement>(
			'[data-ilamy-select-tint="true"]'
		)!
		expect(mar7Tint.style.borderBottomWidth).toBe('1.5px')
		expect(mar7Tint.style.borderLeftWidth).toBe('0px')

		// Reversed selection (end -> start) produces identical highlighted set
		applySelectionHighlight(root, endCell, startCell)
		expect(
			root.querySelectorAll('[data-ilamy-select-tint="true"]').length
		).toBe(10)

		clearHighlights(root)
		expect(
			root.querySelectorAll('[data-ilamy-select-tint="true"]').length
		).toBe(0)
		expect(root.querySelectorAll('[data-select-range]').length).toBe(0)
	})

	it('positions fractional sub-slot tints cleanly in vertical time grids', () => {
		const root = document.createElement('div')
		const col = document.createElement('div')
		const slot09 = createCell({
			start: '2025-03-12T09:00:00.000Z',
			end: '2025-03-12T10:00:00.000Z',
			part: 'time-slot',
			axis: 'vertical',
			snapMinutes: 15,
		})
		const slot10 = createCell({
			start: '2025-03-12T10:00:00.000Z',
			end: '2025-03-12T11:00:00.000Z',
			part: 'time-slot',
			axis: 'vertical',
			snapMinutes: 15,
		})
		col.appendChild(slot09)
		col.appendChild(slot10)
		root.appendChild(col)

		// Drag 09:15..10:45 across both hour slots
		const startCell = buildSnapped(
			slot09,
			'2025-03-12T09:15:00.000Z',
			'2025-03-12T09:30:00.000Z'
		)
		const endCell = buildSnapped(
			slot10,
			'2025-03-12T10:30:00.000Z',
			'2025-03-12T10:45:00.000Z'
		)

		applySelectionHighlight(root, startCell, endCell)

		const tint09 = slot09.querySelector<HTMLElement>(
			'[data-ilamy-select-tint="true"]'
		)!
		const tint10 = slot10.querySelector<HTMLElement>(
			'[data-ilamy-select-tint="true"]'
		)!
		expect(tint09.style.top).toBe('25%')
		expect(tint09.style.height).toBe('75%')
		expect(tint09.style.borderTopWidth).toBe('1.5px')
		expect(tint09.style.borderBottomWidth).toBe('0px')
		expect(tint10.style.top).toBe('0%')
		expect(tint10.style.height).toBe('75%')
		expect(tint10.style.borderTopWidth).toBe('0px')
		expect(tint10.style.borderBottomWidth).toBe('1.5px')
	})

	it('positions fractional sub-slot tints cleanly in horizontal resource grids and scopes by region', () => {
		const root = document.createElement('div')
		const r1Track = document.createElement('div')
		const r1Slot09 = createCell({
			start: '2025-03-12T09:00:00.000Z',
			end: '2025-03-12T10:00:00.000Z',
			part: 'res-h-hour-slot',
			resourceId: 'r1',
			axis: 'horizontal',
			snapMinutes: 15,
		})
		const r1Slot10 = createCell({
			start: '2025-03-12T10:00:00.000Z',
			end: '2025-03-12T11:00:00.000Z',
			part: 'res-h-hour-slot',
			resourceId: 'r1',
			axis: 'horizontal',
			snapMinutes: 15,
		})
		const r2Slot09 = createCell({
			start: '2025-03-12T09:00:00.000Z',
			end: '2025-03-12T10:00:00.000Z',
			part: 'res-h-hour-slot',
			resourceId: 'r2',
			axis: 'horizontal',
			snapMinutes: 15,
		})
		r1Track.appendChild(r1Slot09)
		r1Track.appendChild(r1Slot10)
		root.appendChild(r1Track)
		root.appendChild(r2Slot09)

		const startCell = buildSnapped(
			r1Slot09,
			'2025-03-12T09:15:00.000Z',
			'2025-03-12T09:30:00.000Z'
		)
		const endCell = buildSnapped(
			r1Slot10,
			'2025-03-12T10:30:00.000Z',
			'2025-03-12T10:45:00.000Z'
		)

		applySelectionHighlight(root, startCell, endCell)

		const tint09 = r1Slot09.querySelector<HTMLElement>(
			'[data-ilamy-select-tint="true"]'
		)!
		const tint10 = r1Slot10.querySelector<HTMLElement>(
			'[data-ilamy-select-tint="true"]'
		)!
		expect(tint09.style.left).toBe('25%')
		expect(tint09.style.width).toBe('75%')
		expect(tint09.style.borderLeftWidth).toBe('1.5px')
		expect(tint09.style.borderRightWidth).toBe('0px')
		expect(tint10.style.left).toBe('0%')
		expect(tint10.style.width).toBe('75%')
		expect(tint10.style.borderLeftWidth).toBe('0px')
		expect(tint10.style.borderRightWidth).toBe('1.5px')
		expect(r2Slot09.dataset.selectRange).toBeUndefined()
		expect(r2Slot09.querySelector('[data-ilamy-select-tint]')).toBeNull()
	})
})
