import { expect, type Page, test } from '@playwright/test'
import { expectNoAxeViolations } from '../tests/support/axe'

const PINNED_WEDNESDAY = '2026-11-04T10:00:00.000Z'

const openDemo = async (page: Page) => {
	const now = new Date(PINNED_WEDNESDAY)
	await page.clock.install({ time: now })
	await page.clock.setFixedTime(now)
	await page.goto('/')
}

test.describe('demo accessibility (axe-core WCAG 2.2 A+AA)', () => {
	test('demo shell and React Tailwind calendar have zero axe violations', async ({
		page,
	}) => {
		await openDemo(page)
		await expect(page.getByTestId('ilamy-calendar')).toBeVisible()
		await expectNoAxeViolations(page)
	})

	test('React Tailwind, Radix UI, Base UI, StyleX, and MUI axes have zero axe violations', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('css-tailwind').click()
		await page.getByTestId('components-radix').click()
		await expect(page.getByTestId('ilamy-calendar')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})

		await page.getByTestId('components-base-ui').click()
		await expect(page.getByTestId('ilamy-calendar')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})

		await page.getByTestId('css-stylex').click()
		await expect(page.getByTestId('ilamy-calendar')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})

		await page.getByTestId('css-plain').click()
		await page.getByTestId('components-mui').click()
		await expect(page.getByTestId('ilamy-calendar')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})

		await page.getByTestId('css-tailwind').click()
		await page.getByTestId('components-radix').click()
		await page.getByTestId('calendar-title').click()
		await expect(page.getByTestId('radix-date-picker-popover')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="radix-date-picker-popover"]',
		})
		await page.keyboard.press('Escape')

		await page.getByTestId('components-base-ui').click()
		await page.getByTestId('calendar-title').click()
		await expect(page.getByTestId('base-ui-date-picker-popover')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="base-ui-date-picker-popover"]',
		})
		await page.keyboard.press('Escape')
	})

	test('Vue (@ilamy/dom) views and dialogs have zero axe violations', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('framework-vue').click()
		const domCalendar = page.getByTestId('ilamy-calendar')
		await expect(domCalendar).toBeVisible()

		for (const view of ['month', 'week', 'day', 'agenda', 'year'] as const) {
			const viewBtn = domCalendar.getByTestId(`view-btn-${view}`)
			if (await viewBtn.isVisible()) {
				await viewBtn.click()
			} else {
				await domCalendar.getByTestId('view-menu-btn').click()
				await page.getByTestId(`view-menu-item-${view}`).click()
			}
			await expectNoAxeViolations(page, {
				include: '[data-testid="ilamy-calendar"]',
			})
		}

		// Open create event dialog and scan
		await domCalendar.getByTestId('new-event-btn').click()
		await expect(page.getByTestId('dom-event-dialog')).toBeVisible()
		await expectNoAxeViolations(page, {
			include: '[data-testid="dom-event-dialog"]',
		})
		await page.keyboard.press('Escape')
	})

	for (const fw of ['svelte', 'solid', 'angular'] as const) {
		test(`${fw} adapter calendar has zero axe violations`, async ({ page }) => {
			await openDemo(page)
			await page.getByTestId(`framework-${fw}`).click()
			await expect(page.getByTestId('ilamy-calendar')).toBeVisible()
			await expectNoAxeViolations(page, {
				include: '[data-testid="ilamy-calendar"]',
			})
		})
	}

	test('demo month and week views support arrow-key day navigation with full-date labels and Enter activation (#393)', async ({
		page,
	}) => {
		await openDemo(page)
		const calendar = page.getByTestId('ilamy-calendar')
		await expect(calendar).toBeVisible()

		const weekBtn = calendar.getByTestId('view-btn-week')
		const monthBtn = calendar.getByTestId('view-btn-month')
		if (await monthBtn.isVisible()) {
			await monthBtn.click()
		} else {
			await calendar.getByTestId('view-menu-btn').click()
			await page.getByTestId('view-menu-item-month').click()
		}

		const monthCell = calendar.locator('[data-cell="true"][tabindex="0"]')
		await expect(monthCell).toHaveCount(1)
		await expect(monthCell).toHaveAccessibleName(/2026/)
		await expect(calendar.locator('[data-ilamy-part="sr-only"]')).toHaveCount(0)
		const srOnlyMetrics = await calendar
			.locator('[data-cell="true"] [data-ilamy-sr-only]')
			.first()
			.evaluate((el) => {
				const rect = el.getBoundingClientRect()
				return {
					position: getComputedStyle(el).position,
					width: rect.width,
					height: rect.height,
				}
			})
		expect(srOnlyMetrics.position).toBe('absolute')
		expect(srOnlyMetrics.width).toBeLessThanOrEqual(1)
		expect(srOnlyMetrics.height).toBeLessThanOrEqual(1)
		await monthCell.focus()
		await page.keyboard.press('ArrowRight')
		const nextMonthDate = await page.evaluate(() =>
			document.activeElement?.getAttribute('data-date')
		)
		expect(nextMonthDate).toBeTruthy()
		await expectNoAxeViolations(page, {
			include: '[data-testid="ilamy-calendar"]',
		})

		if (await weekBtn.isVisible()) {
			await weekBtn.click()
		} else {
			await calendar.getByTestId('view-menu-btn').click()
			await page.getByTestId('view-menu-item-week').click()
		}

		const weekCell = calendar.locator('[data-cell="true"][tabindex="0"]')
		await expect(weekCell).toHaveCount(1)
		expect(await weekCell.getAttribute('aria-label')).toMatch(/2026/)
		await weekCell.focus()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await expect(page.getByRole('dialog')).toBeVisible()
		await page.keyboard.press('Escape')
	})

	test('demo Inspector offers 5 min and 10 min Slot Duration and scales hour rows (#402)', async ({
		page,
	}) => {
		await openDemo(page)
		const calendar = page.getByTestId('ilamy-calendar')
		const weekBtn = calendar.getByTestId('view-btn-week')
		if (await weekBtn.isVisible()) {
			await weekBtn.click()
		} else {
			await calendar.getByTestId('view-menu-btn').click()
			await page.getByTestId('view-menu-item-week').click()
		}
		await page.getByRole('tab', { name: 'Plugins' }).click()
		await page.getByRole('combobox', { name: 'Slot Duration' }).click()
		await page.getByRole('option', { name: '5 min', exact: true }).click()
		await expect(
			page.locator('[data-ilamy-part="time-slot"][data-hour="09"]')
		).toHaveCount(12 * 7)
		const hourHeight = await page
			.locator('[data-ilamy-part="time-axis-hour"][data-hour="09"]')
			.evaluate((el) => el.getBoundingClientRect().height)
		expect(hourHeight).toBeCloseTo(180, 0)
	})
})
