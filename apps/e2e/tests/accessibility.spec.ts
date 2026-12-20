import { expect, type Page, test } from '@playwright/test'
import { expectNoAxeViolations } from './support/axe'
import { gotoScenario, releasePointer } from './support/harness'
import { MonthGrid } from './support/pages'

/**
 * Keyboard, screen-reader, and axe-core WCAG 2.2 A+AA behaviour of the
 * calendar views, event bars, date pickers, and event form.
 */

const openWeek = async (page: Page, plugins?: string[]) => {
	await gotoScenario(page, {
		scenario: 'basic',
		view: 'week',
		plugins,
		settings: { scrollTime: '09:00' },
	})
}

/** Tabs until the focused element's text contains `title`. */
const tabToEvent = async (page: Page, title: string) => {
	const maxTabs = 30
	for (let tabs = 0; tabs < maxTabs; tabs += 1) {
		await page.keyboard.press('Tab')
		const focusedText = await page.evaluate(
			() => document.activeElement?.textContent ?? ''
		)
		if (focusedText.includes(title)) {
			return
		}
	}
	throw new Error(`could not tab to ${title}`)
}

test.describe('event bars', () => {
	for (const [name, key] of [
		['Enter', 'Enter'],
		['Space', 'Space'],
	]) {
		test(`${name} on a focused event opens it`, async ({ page }) => {
			await openWeek(page)
			await tabToEvent(page, 'Morning stand-up')

			await page.keyboard.press(key)

			await expect(page.getByRole('dialog')).toHaveCount(1)
		})
	}

	test('an event that cannot move is still reachable and opens from the keyboard', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			settings: { scrollTime: '09:00' },
		})
		await tabToEvent(page, 'Morning stand-up')

		await page.keyboard.press('Enter')

		await expect(page.getByRole('dialog')).toHaveCount(1)
	})

	test('no bar promises a keyboard drag the calendar does not offer', async ({
		page,
	}) => {
		await openWeek(page)
		const bar = page.getByTestId('calendar-event-basic-1')
		await expect(bar).toHaveRole('button')
		const descriptionId = await bar.getAttribute('aria-describedby')

		const description = await page.evaluate(
			(id) => (id ? document.getElementById(id)?.textContent : ''),
			descriptionId
		)

		expect(description?.trim()).toBe('')
	})

	test('a mouse drag announces nothing to a screen reader', async ({
		page,
	}) => {
		await gotoScenario(page, { scenario: 'basic', view: 'month' })
		const month = new MonthGrid(page)
		const from = month.event('Earlier in the month').first()
		const source = await from.boundingBox()
		const target = await month.cellOn('2025-03-06').boundingBox()
		if (!(source && target)) {
			throw new Error('drag needs both elements laid out')
		}
		await page.mouse.move(source.x + 10, source.y + source.height / 2)
		await page.mouse.down()
		for (let step = 1; step <= 8; step += 1) {
			await page.mouse.move(
				source.x + 10 + ((target.x - source.x) * step) / 8,
				source.y + source.height / 2 + ((target.y - source.y) * step) / 8
			)
		}
		await releasePointer(page)

		const liveRegionText = await page
			.locator('[aria-live="assertive"]')
			.allTextContents()

		expect(liveRegionText.join('').trim()).toBe('')
	})
})

test.describe('event form', () => {
	const openForm = async (page: Page, plugins?: string[]) => {
		await openWeek(page, plugins)
		await page.getByRole('button', { name: 'New' }).click()
		return page.getByRole('dialog')
	}

	test('each date and time picker is named by its label', async ({ page }) => {
		const dialog = await openForm(page)

		await expect(
			dialog.getByRole('button', { name: /^Start Date/ })
		).toHaveCount(1)
		await expect(dialog.getByRole('button', { name: /^End Date/ })).toHaveCount(
			1
		)
		await expect(
			dialog.getByRole('combobox', { name: /^Start Time/ })
		).toHaveCount(1)
		await expect(
			dialog.getByRole('combobox', { name: /^End Time/ })
		).toHaveCount(1)
	})

	test('the Repeat checkbox is named by its label', async ({ page }) => {
		const dialog = await openForm(page, ['recurrence'])

		await expect(dialog.getByRole('checkbox', { name: 'Repeat' })).toHaveCount(
			1
		)
	})

	test('a time picker points aria-controls only at an element that exists', async ({
		page,
	}) => {
		const dialog = await openForm(page)
		const startTime = dialog.getByTestId('time-picker-start-time')

		const controlsWhileClosed = await startTime.getAttribute('aria-controls')

		const pointsAtNothing =
			controlsWhileClosed !== null &&
			(await page.locator(`[id="${controlsWhileClosed}"]`).count()) === 0
		expect(pointsAtNothing).toBe(false)
	})

	test('the date picker names its month navigation', async ({ page }) => {
		const dialog = await openForm(page)
		await dialog.getByRole('button', { name: /^Start Date/ }).click()

		await expect(
			page.getByRole('button', { name: 'Previous month' })
		).toHaveCount(1)
		await expect(page.getByRole('button', { name: 'Next month' })).toHaveCount(
			1
		)
	})

	test('the date picker supports arrow-key grid navigation and full-date names', async ({
		page,
	}) => {
		const dialog = await openForm(page)
		await dialog.getByRole('button', { name: /^Start Date/ }).click()

		const grid = page.getByRole('grid')
		await expect(grid).toBeVisible()
		const firstDay = grid.locator('button[data-day-key]:not(:disabled)').first()
		const firstKey = await firstDay.getAttribute('data-day-key')
		const firstLabel = await firstDay.getAttribute('aria-label')
		expect(firstLabel).toMatch(/\d{4}/)

		await firstDay.focus()
		await page.keyboard.press('ArrowRight')
		const nextKey = await page.evaluate(() =>
			document.activeElement?.getAttribute('data-day-key')
		)
		expect(nextKey).toBeTruthy()
		expect(nextKey).not.toBe(firstKey)
	})
})

test.describe('header navigation and live announcements', () => {
	test('header date picker exposes aria-haspopup and aria-expanded and navigation announces politely', async ({
		page,
	}) => {
		await gotoScenario(page, { scenario: 'basic', view: 'month' })

		const titleBtn = page.getByTestId('calendar-title')
		await expect(titleBtn).toHaveAttribute('aria-haspopup', 'dialog')
		await expect(titleBtn).toHaveAttribute('aria-expanded', 'false')

		await titleBtn.click()
		await expect(titleBtn).toHaveAttribute('aria-expanded', 'true')
		await page.keyboard.press('Escape')
		await expect(titleBtn).toHaveAttribute('aria-expanded', 'false')

		const liveRegion = page.getByTestId('calendar-live-region')
		await expect(liveRegion).toHaveAttribute('aria-live', 'polite')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await expect(liveRegion).not.toHaveText('')
	})
})

test.describe('axe-core WCAG 2.2 A+AA audits', () => {
	for (const [view, plugins] of [
		['month', undefined],
		['week', undefined],
		['day', undefined],
		['year', ['year']],
		['agenda', ['agenda']],
	] as const) {
		test(`${view} view has zero axe violations`, async ({ page }) => {
			await gotoScenario(page, {
				scenario: 'basic',
				view,
				plugins: plugins ? [...plugins] : undefined,
			})
			await expectNoAxeViolations(page, {
				include: '[data-testid="ilamy-calendar"]',
			})
		})
	}

	test('resource week view has zero axe violations', async ({ page }) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
		})
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})
	})

	test('open event form dialog has zero axe violations', async ({ page }) => {
		await openWeek(page, ['recurrence'])
		await page.getByRole('button', { name: 'New' }).click()
		await expect(page.getByRole('dialog')).toBeVisible()
		await expectNoAxeViolations(page, { include: '[role="dialog"]' })
	})

	test('open header date picker popover has zero axe violations', async ({
		page,
	}) => {
		await gotoScenario(page, { scenario: 'basic', view: 'day' })
		await page.getByTestId('calendar-title').click()
		await expect(page.getByRole('grid')).toBeVisible()
		await expectNoAxeViolations(page, { include: '[data-slot="calendar"]' })
	})

	test('week view with slotDuration=5 has zero axe violations (#402, #393)', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			settings: { slot: 5, scrollTime: '09:00' },
		})
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})
	})
})

test.describe('grid keyboard navigation (#393)', () => {
	const activeAttr = (page: Page, attr: string) =>
		page.evaluate(
			(name) => document.activeElement?.getAttribute(name) ?? null,
			attr
		)

	test('month view supports roving tabindex, full-date labels, arrows, Home/End, period flips, and Enter', async ({
		page,
	}) => {
		await gotoScenario(page, { scenario: 'basic', view: 'month' })
		const focusableCells = page.locator('[data-cell="true"][tabindex="0"]')
		await expect(focusableCells).toHaveCount(1)

		const initialCell = focusableCells.first()
		await expect(initialCell).toHaveAccessibleName(/March 12, 2025/)

		await initialCell.focus()
		await page.keyboard.press('ArrowRight')
		expect(await activeAttr(page, 'data-date')).toBe('2025-03-13')

		await page.keyboard.press('ArrowDown')
		expect(await activeAttr(page, 'data-date')).toBe('2025-03-20')

		await page.keyboard.press('ArrowLeft')
		expect(await activeAttr(page, 'data-date')).toBe('2025-03-19')

		await page.keyboard.press('Home')
		expect(await activeAttr(page, 'data-grid-col')).toBe('0')

		await page.keyboard.press('End')
		expect(await activeAttr(page, 'data-grid-col')).toBe('6')

		await page.keyboard.press('PageDown')
		await expect(page.getByTestId('calendar-title')).toContainText('Apr 2025')
		await expect(page.locator(':focus')).toHaveAttribute(
			'data-date',
			/^2025-04-/
		)

		await page.keyboard.press('PageUp')
		await expect(page.getByTestId('calendar-title')).toContainText('Mar 2025')

		await page.keyboard.press('Enter')
		await expect(page.getByRole('dialog')).toBeVisible()
	})

	test('week view navigates days, slots, all-day row, and flips weeks via keyboard', async ({
		page,
	}) => {
		await openWeek(page)
		const focusable = page.locator('[data-cell="true"][tabindex="0"]')
		await expect(focusable).toHaveCount(1)
		await expect(focusable).toHaveAttribute('data-hour', '09')
		expect(await focusable.getAttribute('aria-label')).toMatch(
			/March 12, 2025.*9:00/
		)

		await focusable.focus()
		await page.keyboard.press('ArrowRight')
		expect(await activeAttr(page, 'data-date')).toBe('2025-03-13')

		await page.keyboard.press('ArrowDown')
		expect(await activeAttr(page, 'data-hour')).toBe('10')

		await page.keyboard.press('End')
		expect(await activeAttr(page, 'data-grid-col')).toBe('6')

		await page.keyboard.press('ArrowRight')
		await expect(page.locator(':focus')).toHaveAttribute(
			'data-date',
			'2025-03-16'
		)

		await page.keyboard.press('Enter')
		await expect(page.getByRole('dialog')).toBeVisible()
	})

	test('day view flips previous and next day with Left and Right arrows', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'day',
			settings: { scrollTime: '09:00' },
		})
		const focusable = page.locator('[data-cell="true"][tabindex="0"]')
		await expect(focusable).toHaveCount(1)
		await focusable.focus()
		await page.keyboard.press('ArrowRight')
		expect(await activeAttr(page, 'data-date')).toBe('2025-03-13')
		await page.keyboard.press('ArrowLeft')
		expect(await activeAttr(page, 'data-date')).toBe('2025-03-12')
	})

	test('resource views announce resource + full date and support arrow navigation', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'horizontal',
		})
		const hFocus = page.locator('[data-cell="true"][tabindex="0"]')
		await expect(hFocus).toHaveCount(1)
		const hLabel = await hFocus.getAttribute('aria-label')
		expect(hLabel).toContain('Room A')
		expect(hLabel).toMatch(/2025/)

		await hFocus.focus()
		await page.keyboard.press('ArrowDown')
		expect(await activeAttr(page, 'aria-label')).toContain('Room B')
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})

		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'vertical',
		})
		const vFocus = page.locator('[data-cell="true"][tabindex="0"]')
		await expect(vFocus).toHaveCount(1)
		expect(await vFocus.getAttribute('aria-label')).toContain('Room A')
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})
	})
})
