import { expect, type Locator, type Page, test } from '@playwright/test'
import { pickTime, saveForm } from '../tests/support/event-form'
import { releasePointer } from '../tests/support/harness'

const PINNED_MONDAY = '2026-10-26T10:00:00.000Z'

test.use({ viewport: { width: 1280, height: 1200 } })

const settleCalendarAnimations = async (page: Page): Promise<void> => {
	await page.getByTestId('ilamy-calendar').evaluate((calendar) => {
		const calendarAnimations = document.getAnimations().filter((animation) => {
			const effect = animation.effect
			const target = effect instanceof KeyframeEffect ? effect.target : null
			return target !== null && calendar.contains(target)
		})
		return Promise.all(
			calendarAnimations.map((animation) => animation.finished)
		)
	})
}

const openDemoWeek = async (page: Page) => {
	const now = new Date(PINNED_MONDAY)
	await page.clock.install({ time: now })
	await page.clock.setFixedTime(now)
	await page.goto('/')
	const calendar = page.getByTestId('ilamy-calendar')
	await calendar.waitFor()
	await settleCalendarAnimations(page)
	const weekBtn = calendar.getByTestId('view-btn-week')
	if (await weekBtn.isVisible()) {
		await weekBtn.click()
	} else {
		await calendar.getByTestId('view-menu-btn').click()
		await page.getByTestId('view-menu-item-week').click()
	}
	await settleCalendarAnimations(page)
}

const boxOf = async (locator: Locator) => {
	const box = await locator.boundingBox()
	if (!box) throw new Error('Expected element to be laid out')
	return box
}

test('short timed event in default demo week view stays >=15px, clickable, and draggable preserving duration', async ({
	page,
}) => {
	await openDemoWeek(page)

	const calendar = page.getByTestId('ilamy-calendar')
	await calendar.getByTestId('new-event-btn').click()

	const dialog = page.getByRole('dialog')
	await expect(dialog).toBeVisible()
	await dialog.locator('input[name="title"]').fill('Quick 15m Sync')
	await pickTime(page, 'start', '2:00 PM')
	await pickTime(page, 'end', '2:15 PM')
	await saveForm(page)
	await settleCalendarAnimations(page)

	const bar = page.locator('[data-ilamy-part="event-bar"]', {
		hasText: 'Quick 15m Sync',
	})
	await page.evaluate(() => {
		const scroller = document.querySelector<HTMLElement>(
			'[data-ilamy-slot="grid-scroll"]'
		)
		if (scroller) scroller.scrollTop = 12 * 60
	})
	await expect(bar).toBeVisible()
	const beforeBox = await boxOf(bar)
	expect(beforeBox.height).toBeGreaterThanOrEqual(14.5)

	// Click opens dialog with the exact 2:00–2:15 PM range.
	await bar.click({
		position: {
			x: Math.round(beforeBox.width - 10),
			y: Math.round(beforeBox.height / 2),
		},
	})
	await expect(dialog).toBeVisible()
	await expect(dialog.getByTestId('time-picker-start-time')).toContainText(
		'2:00'
	)
	await expect(dialog.getByTestId('time-picker-end-time')).toContainText('2:15')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()

	// Verify both the bar and the 3:00 PM drop slot sit inside the visible scroll viewport.
	const startX = beforeBox.x + beforeBox.width - 10
	const startY = beforeBox.y + beforeBox.height / 2
	const dropCheck = await bar.evaluate(
		(el, pt) => {
			const hit = document.elementFromPoint(pt.x, pt.y)
			const scroller = document.querySelector<HTMLElement>(
				'[data-ilamy-slot="grid-scroll"]'
			)
			const slot15 = document.querySelector<HTMLElement>(
				'[data-ilamy-part="time-slot"][data-start^="2026-10-26T15:00"]'
			)
			return {
				isBar: hit !== null && (hit === el || el.contains(hit)),
				scrollerBottom: scroller?.getBoundingClientRect().bottom ?? 0,
				slot15Box: slot15?.getBoundingClientRect().toJSON() ?? null,
			}
		},
		{ x: startX, y: startY }
	)
	expect(dropCheck.isBar).toBe(true)
	expect(dropCheck.slot15Box).not.toBeNull()
	expect(dropCheck.slot15Box.bottom).toBeLessThanOrEqual(
		dropCheck.scrollerBottom - 10
	)

	const targetY = dropCheck.slot15Box.y + dropCheck.slot15Box.height / 2
	await page.mouse.move(startX, startY)
	await page.mouse.down()
	for (let step = 1; step <= 10; step += 1) {
		await page.mouse.move(startX, startY + ((targetY - startY) * step) / 10)
	}
	await releasePointer(page)
	await settleCalendarAnimations(page)

	// Confirm the event moved and preserved its 15-minute duration.
	const afterBox = await boxOf(bar)
	expect(afterBox.y).toBeGreaterThan(beforeBox.y + 45)
	expect(afterBox.height).toBeGreaterThanOrEqual(14.5)

	await bar.click({
		position: {
			x: Math.round(afterBox.width - 10),
			y: Math.round(afterBox.height / 2),
		},
	})
	await expect(dialog).toBeVisible()
	await expect(dialog.getByTestId('time-picker-start-time')).toContainText(
		'3:00'
	)
	await expect(dialog.getByTestId('time-picker-end-time')).toContainText('3:15')
})
