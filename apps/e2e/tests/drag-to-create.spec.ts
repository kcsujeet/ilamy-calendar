import { expect, type Page, test } from '@playwright/test'
import { gotoScenario, releasePointer } from './support/harness'

interface Point {
	x: number
	y: number
}

const centreOf = async (page: Page, selector: string): Promise<Point> => {
	const box = await page.locator(selector).first().boundingBox()
	if (!box) {
		throw new Error(`nothing is drawn for ${selector}`)
	}
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

const dragBetween = async (page: Page, from: Point, to: Point) => {
	await page.mouse.move(from.x, from.y)
	await page.mouse.down()
	await page.mouse.move(to.x, to.y, { steps: 10 })
	await releasePointer(page)
}

const loggedSelections = (page: Page) =>
	page.evaluate(
		() =>
			(
				window as unknown as {
					__selectLog?: Array<{
						start: string
						end: string
						allDay: boolean | null
					}>
				}
			).__selectLog ?? []
	)

const openWeek = async (page: Page, settings: Record<string, string> = {}) => {
	// Tall enough that every hour is drawn, so no drag auto-scrolls.
	await page.setViewportSize({ width: 1280, height: 1700 })
	await gotoScenario(page, {
		scenario: 'basic',
		view: 'week',
		plugins: ['interaction'],
		settings: { dragToCreate: 'true', scrollTime: '00:00', ...settings },
	})
	await page.waitForTimeout(900)
}

const cellStarting = (iso: string) => `[data-start="${iso}"]`

test.describe('drag-to-create in the time grid', () => {
	test('the selection follows the pointer over an existing event bar', async ({
		page,
	}) => {
		await openWeek(page, { onRangeSelect: 'log' })
		// "Design review" is 14:00-15:30. Releasing in the middle of its bar must
		// end the selection in the 14:00 slot (so at 15:00), not stop before it.
		const bar = await page.getByTestId('calendar-event-basic-2').boundingBox()
		if (!bar) {
			throw new Error('the Design review bar is not drawn')
		}
		await dragBetween(
			page,
			await centreOf(page, cellStarting('2025-03-12T11:00:00.000Z')),
			{ x: bar.x + bar.width / 2, y: bar.y + 10 }
		)
		const [selection] = await loggedSelections(page)
		expect(selection?.end).toBe('2025-03-12T15:00:00.000Z')
	})

	test('pressing an existing event still drags it and never opens the create form', async ({
		page,
	}) => {
		await openWeek(page)
		const bar = await page.getByTestId('calendar-event-basic-2').boundingBox()
		if (!bar) {
			throw new Error('the Design review bar is not drawn')
		}
		const grab = { x: bar.x + bar.width / 2, y: bar.y + bar.height / 2 }
		await dragBetween(page, grab, { x: grab.x, y: grab.y + 120 })
		await expect(page.locator('[role=dialog]')).toHaveCount(0)
	})

	test('Escape then release inside the press cell cancels without opening the form', async ({
		page,
	}) => {
		await openWeek(page)
		const cell = await centreOf(page, cellStarting('2025-03-12T16:00:00.000Z'))
		await page.mouse.move(cell.x, cell.y)
		await page.mouse.down()
		await page.mouse.move(cell.x + 5, cell.y + 5, { steps: 3 })
		await page.keyboard.press('Escape')
		await releasePointer(page)
		await page.waitForTimeout(300)
		await expect(page.locator('[role=dialog]')).toHaveCount(0)
	})

	test('a plain click after a cancelled drag still opens the form', async ({
		page,
	}) => {
		await openWeek(page)
		const cell = await centreOf(page, cellStarting('2025-03-12T16:00:00.000Z'))
		await page.mouse.move(cell.x, cell.y)
		await page.mouse.down()
		await page.mouse.move(cell.x + 5, cell.y + 5, { steps: 3 })
		await page.keyboard.press('Escape')
		await releasePointer(page)
		await page.mouse.click(cell.x, cell.y)
		await expect(page.locator('[role=dialog]')).toHaveCount(1)
	})

	test('highlights every touched time slot fractionally while dragging and clears on Escape', async ({
		page,
	}) => {
		await openWeek(page, { snapDuration: '15' })
		const slot09 = await page
			.locator(cellStarting('2025-03-12T09:00:00.000Z'))
			.first()
			.boundingBox()
		const slot10 = await page
			.locator(cellStarting('2025-03-12T10:00:00.000Z'))
			.first()
			.boundingBox()
		if (!(slot09 && slot10)) {
			throw new Error('09:00 and 10:00 slots must be visible')
		}
		await page.mouse.move(
			slot09.x + slot09.width / 2,
			slot09.y + slot09.height * 0.25
		)
		await page.mouse.down()
		await page.mouse.move(
			slot10.x + slot10.width / 2,
			slot10.y + slot10.height * 0.75,
			{ steps: 8 }
		)

		const tints = page.locator('[data-ilamy-select-tint="true"]')
		await expect(tints).toHaveCount(2)
		await expect(
			page.locator(cellStarting('2025-03-12T09:00:00.000Z')).first()
		).toHaveAttribute('data-select-range', 'true')
		await expect(
			page.locator(cellStarting('2025-03-12T10:00:00.000Z')).first()
		).toHaveAttribute('data-select-range', 'true')

		await page.keyboard.press('Escape')
		await releasePointer(page)
		await expect(tints).toHaveCount(0)
	})
})

test.describe('drag-to-create in the month grid', () => {
	// Month cells report allDay true in v4.0 (D11, matching FullCalendar's day
	// grid DayGridRows.tsx:256).
	test('a selection reports allDay true (D11)', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 1700 })
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'month',
			plugins: ['interaction'],
			settings: { dragToCreate: 'true', onRangeSelect: 'log' },
		})
		await page.waitForTimeout(900)
		const from = await centreOf(page, '[data-testid="day-cell-2025-03-20"]')
		const to = await centreOf(page, '[data-testid="day-cell-2025-03-22"]')
		await dragBetween(
			page,
			{ x: from.x, y: from.y + 20 },
			{ x: to.x, y: to.y + 20 }
		)
		const [selection] = await loggedSelections(page)
		expect(selection?.allDay).toBe(true)
	})

	test('highlights every day cell across a multi-week range while dragging', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 1700 })
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'month',
			plugins: ['interaction'],
			settings: { dragToCreate: 'true', onRangeSelect: 'log' },
		})
		await page.waitForTimeout(900)
		const from = await centreOf(page, '[data-testid="day-cell-2025-03-04"]')
		const to = await centreOf(page, '[data-testid="day-cell-2025-03-13"]')
		await page.mouse.move(from.x, from.y + 20)
		await page.mouse.down()
		await page.mouse.move(to.x, to.y + 20, { steps: 10 })

		const tints = page.locator('[data-ilamy-select-tint="true"]')
		await expect(tints).toHaveCount(10)
		const firstBg = await tints
			.first()
			.evaluate((el) => getComputedStyle(el).backgroundColor)
		expect(firstBg).not.toBe('rgba(0, 0, 0, 0)')

		await page.keyboard.press('Escape')
		await releasePointer(page)
		await expect(tints).toHaveCount(0)
	})
})
