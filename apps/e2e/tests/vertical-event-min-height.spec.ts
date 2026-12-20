import { expect, type Page, test } from '@playwright/test'
import {
	gotoScenario,
	releasePointer,
	settleAnimations,
} from './support/harness'
import { TimeGrid } from './support/pages'

/**
 * Issue #390: Short timed events in vertical time grids (`day`, `week`, and
 * vertical resource `day`/`week`) enforce `verticalEventMinHeight` (default
 * `15px`) inside layout before overlap clustering, preserving true start times
 * and capping extended bars at the visible column bottom.
 */

const timedEvent = (
	id: string,
	title: string,
	startHm: string,
	endHm: string,
	extra: Record<string, unknown> = {}
) => ({
	id,
	title,
	start: `2025-03-12T${startHm}:00.000Z`,
	end:
		endHm === '24:00'
			? '2025-03-13T00:00:00.000Z'
			: `2025-03-12T${endHm}:00.000Z`,
	...extra,
})

const bar = (page: Page, id: string) =>
	page.locator(`[data-event-id="${id}"]`).first()

const boxOf = async (locator: ReturnType<typeof bar>) => {
	const box = await locator.boundingBox()
	if (!box) throw new Error('Expected element to be laid out')
	return box
}

const scrollToHour = async (page: Page, hour: number) => {
	await page.evaluate((targetHour) => {
		const scroller = document.querySelector<HTMLElement>(
			'[data-ilamy-slot="grid-scroll"]'
		)
		if (scroller) scroller.scrollTop = Math.max(0, targetHour * 60 - 120)
	}, hour)
}

test.describe('verticalEventMinHeight (#390)', () => {
	test('defaults to 15px, offsets back-to-back 5m events, keeps true times on click and drag, and caps at midnight', async ({
		page,
	}) => {
		const seed = JSON.stringify([
			timedEvent('s1', 'First 5m', '09:00', '09:05'),
			timedEvent('s2', 'Second 5m', '09:05', '09:10'),
			timedEvent('late', 'Late ping', '23:55', '24:00'),
		])

		await gotoScenario(page, {
			scenario: 'seed',
			view: 'week',
			plugins: ['interaction'],
			settings: { seed, scrollTime: '08:00' },
		})
		await settleAnimations(page)

		const firstBox = await boxOf(bar(page, 's1'))
		const secondBox = await boxOf(bar(page, 's2'))
		expect(firstBox.height).toBeGreaterThanOrEqual(14.5)
		expect(firstBox.height).toBeLessThanOrEqual(16)
		expect(secondBox.height).toBeGreaterThanOrEqual(14.5)
		// Back-to-back 5m events overlap once expanded to 15px, so they offset horizontally.
		expect(secondBox.x).toBeGreaterThan(firstBox.x + 10)
		await expect(bar(page, 's1')).toContainText('First 5m')

		// Clicking s1's exposed left strip opens its dialog with the true 5-minute range preserved.
		await bar(page, 's1').click({
			position: { x: 10, y: Math.round(firstBox.height / 2) },
		})
		const dialog = page.getByRole('dialog')
		await expect(dialog).toBeVisible()
		await expect(dialog.getByTestId('time-picker-start-time')).toContainText(
			'9:00'
		)
		await expect(dialog.getByTestId('time-picker-end-time')).toContainText(
			'9:05'
		)
		await page.keyboard.press('Escape')
		await expect(dialog).toBeHidden()

		// Dragging the 5m event with real pointer moves preserves the exact 5-minute duration.
		const dragFrom = await boxOf(bar(page, 's1'))
		const startX = dragFrom.x + 10
		const startY = dragFrom.y + dragFrom.height / 2
		const hitS1 = await bar(page, 's1').evaluate(
			(el, pt) => {
				const hit = document.elementFromPoint(pt.x, pt.y)
				return hit !== null && (hit === el || el.contains(hit))
			},
			{ x: startX, y: startY }
		)
		expect(hitS1).toBe(true)
		const targetY = startY + 60
		await page.mouse.move(startX, startY)
		await page.mouse.down()
		for (let step = 1; step <= 8; step += 1) {
			await page.mouse.move(startX, startY + ((targetY - startY) * step) / 8)
		}
		await releasePointer(page)
		await settleAnimations(page)

		const changes = await new TimeGrid(page).eventChanges()
		const moveChange = changes.find((c) => c.action === 'update')
		expect(moveChange).toBeDefined()
		const state = await new TimeGrid(page).eventState()
		const moved = state.find((e) => e.id === 's1')
		expect(moved).toBeDefined()
		const movedStart = Date.parse(String(moved?.start))
		const movedEnd = Date.parse(String(moved?.end))
		expect(movedEnd - movedStart).toBe(5 * 60_000)

		// Bottom-edge event (23:55-24:00) keeps its true start and stays inside the column bottom.
		await scrollToHour(page, 23)
		const lateBar = bar(page, 'late')
		const lateBox = await boxOf(lateBar)
		const colBottom = await page
			.locator('[data-time-column="true"][data-date="2025-03-12"]')
			.evaluate((el) => el.getBoundingClientRect().bottom)
		expect(lateBox.y + lateBox.height).toBeLessThanOrEqual(colBottom + 1)
		expect(lateBox.height).toBeLessThanOrEqual(6)
	})

	test('honors custom verticalEventMinHeight override in day view', async ({
		page,
	}) => {
		const seed = JSON.stringify([
			timedEvent('s1', 'Check-in', '09:00', '09:05'),
		])

		await gotoScenario(page, {
			scenario: 'seed',
			view: 'day',
			settings: { seed, scrollTime: '08:00', verticalEventMinHeight: 24 },
		})
		await settleAnimations(page)

		const height = (await boxOf(bar(page, 's1'))).height
		expect(height).toBeGreaterThanOrEqual(23.5)
		expect(height).toBeLessThanOrEqual(25)
	})

	test('disables the floor when verticalEventMinHeight is 0', async ({
		page,
	}) => {
		const seed = JSON.stringify([
			timedEvent('s1', 'First 5m', '09:00', '09:05'),
			timedEvent('s2', 'Second 5m', '09:05', '09:10'),
		])

		await gotoScenario(page, {
			scenario: 'seed',
			view: 'week',
			settings: { seed, scrollTime: '08:00', verticalEventMinHeight: 0 },
		})
		await settleAnimations(page)

		const firstBox = await boxOf(bar(page, 's1'))
		const secondBox = await boxOf(bar(page, 's2'))
		expect(firstBox.height).toBeLessThanOrEqual(6)
		expect(Math.abs(secondBox.x - firstBox.x)).toBeLessThanOrEqual(1)
	})

	test('applies default 15px floor in vertical resource week view', async ({
		page,
	}) => {
		const seed = JSON.stringify([
			timedEvent('r-short-1', 'Res 5m A', '09:00', '09:05', {
				resourceId: 'r1',
			}),
			timedEvent('r-short-2', 'Res 5m B', '09:05', '09:10', {
				resourceId: 'r1',
			}),
		])

		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'vertical',
			settings: { seed, scrollTime: '08:00' },
		})
		await settleAnimations(page)

		const firstBox = await boxOf(bar(page, 'r-short-1'))
		const secondBox = await boxOf(bar(page, 'r-short-2'))
		expect(firstBox.height).toBeGreaterThanOrEqual(14.5)
		expect(secondBox.x).toBeGreaterThan(firstBox.x + 10)
	})
})
