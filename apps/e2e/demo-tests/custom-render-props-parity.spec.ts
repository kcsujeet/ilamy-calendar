import { expect, type Page, test } from '@playwright/test'

const PINNED_SUNDAY = '2026-10-04T10:00:00.000Z'
const SAMPLE_WEEKEND_CELL = 'day-cell-2026-10-10'
const FRAMEWORKS = ['react', 'vue', 'svelte', 'solid', 'angular'] as const

const settleCalendarAnimations = async (page: Page): Promise<void> => {
	await page.getByTestId('ilamy-calendar').evaluate((calendar) => {
		const animations = document.getAnimations().filter((animation) => {
			const effect = animation.effect
			const target = effect instanceof KeyframeEffect ? effect.target : null
			return target !== null && calendar.contains(target)
		})
		return Promise.all(animations.map((animation) => animation.finished))
	})
}

const openDemo = async (
	page: Page,
	isoTimestamp = PINNED_SUNDAY
): Promise<void> => {
	const now = new Date(isoTimestamp)
	await page.clock.install({ time: now })
	await page.clock.setFixedTime(now)
	await page.goto('/')
	await page.getByTestId('ilamy-calendar').waitFor()
	await settleCalendarAnimations(page)
}

const selectView = async (
	page: Page,
	view: 'month' | 'week' | 'day' | 'agenda' | 'year'
) => {
	const calendar = page.getByTestId('ilamy-calendar')
	const btn = calendar.getByTestId(`view-btn-${view}`)
	if (await btn.isVisible()) {
		await btn.click()
	} else {
		await calendar.getByTestId('view-menu-btn').click()
		await page.getByTestId(`view-menu-item-${view}`).click()
	}
	await settleCalendarAnimations(page)
}

test.describe('Custom render props & theme customization parity across all 5 frameworks', () => {
	test.use({ viewport: { width: 1440, height: 900 } })

	for (const fw of FRAMEWORKS) {
		test(`${fw} toggles every custom render prop on and back off cleanly in the live demo`, async ({
			page,
		}) => {
			await openDemo(page)
			await page.getByTestId('settings-tab-theme').click()
			await page.getByTestId(`framework-${fw}`).click()

			const calendar = page.getByTestId('ilamy-calendar')
			await expect(calendar).toBeVisible()

			// 1. Custom event slot (slots.event)
			const eventToggle = page.getByLabel('Custom event slot (slots.event)')
			await eventToggle.click()
			await expect(
				calendar.locator('[data-ilamy-slot="event-bar"]').first()
			).toContainText('★')
			await eventToggle.click()
			await expect(
				calendar.locator('[data-ilamy-slot="event-bar"]', { hasText: '★' })
			).toHaveCount(0)

			// 2. Custom header slot (slots.header)
			const headerToggle = page.getByLabel('Custom header slot (slots.header)')
			await headerToggle.click()
			await expect(calendar.getByTestId('today-btn')).toHaveCount(0)
			const headerMonth = calendar.locator('.text-amber-500').first()
			await expect(headerMonth).toBeVisible()
			const initialMonthText = (await headerMonth.textContent()) ?? ''
			await calendar.getByRole('button', { name: '›', exact: true }).click()
			await expect(headerMonth).not.toHaveText(initialMonthText)
			await calendar.getByRole('button', { name: '‹', exact: true }).click()
			await expect(headerMonth).toHaveText(initialMonthText)
			await headerToggle.click()
			await expect(calendar.getByTestId('today-btn')).toBeVisible()

			// 3. Custom disabled cell (slotProps.cellDisabled)
			const disabledToggle = page.getByLabel(
				'Custom disabled cell (slotProps.cellDisabled)'
			)
			await disabledToggle.click()
			await expect(calendar.getByTestId(SAMPLE_WEEKEND_CELL)).toHaveAttribute(
				'data-disabled',
				'true'
			)
			await disabledToggle.click()
			await expect(calendar.getByTestId(SAMPLE_WEEKEND_CELL)).toHaveAttribute(
				'data-disabled',
				'false'
			)

			// 4. Custom hour labels (slots.hour) & Custom now indicator (slots.currentTimeIndicator) in Week view
			await selectView(page, 'week')

			const hourToggle = page.getByLabel('Custom hour labels (slots.hour)')
			await hourToggle.click()
			await expect(
				calendar
					.locator('[data-ilamy-part="time-axis-hour"] .font-bold')
					.first()
			).toBeVisible()
			await hourToggle.click()
			await expect(
				calendar.locator('[data-ilamy-part="time-axis-hour"] .font-bold')
			).toHaveCount(0)

			const nowToggle = page.getByLabel(
				'Custom now indicator (slots.currentTimeIndicator)'
			)
			await nowToggle.click()
			await expect(
				calendar
					.locator('[data-testid="current-time-indicator"] .bg-red-500')
					.first()
			).toBeVisible()
			await nowToggle.click()
			await expect(
				calendar.locator('[data-testid="current-time-indicator"] .bg-red-500')
			).toHaveCount(0)

			// 5. Custom event form slot (slots.eventForm)
			const formToggle = page.getByLabel(
				'Custom event form slot (slots.eventForm)'
			)
			await formToggle.click()
			await calendar.getByTestId('new-event-btn').click()
			const customDialog = page.getByRole('dialog')
			await expect(customDialog).toContainText('Custom Event Form')
			await customDialog
				.locator('#playground-event-form-title')
				.fill(`Custom ${fw} Event`)
			await customDialog.getByRole('button', { name: 'Create' }).click()
			await expect(page.getByRole('dialog')).toHaveCount(0)
			await expect(calendar).toContainText(`Custom ${fw} Event`)
			await formToggle.click()

			await calendar.getByTestId('new-event-btn').click()
			const builtInDialog = page.getByRole('dialog')
			await expect(builtInDialog).not.toContainText('Custom Event Form')
			await page.keyboard.press('Escape')
			await expect(page.getByRole('dialog')).toHaveCount(0)

			// 6. Custom resource slot (slots.resource) in Resources preset
			await page.getByTestId('preset-resource').click()
			const resourceToggle = page.getByLabel(
				'Custom resource slot (slots.resource)'
			)
			await expect(resourceToggle).toBeVisible()
			await resourceToggle.click()
			await expect(
				calendar.getByTestId('resource-header-room-a')
			).toContainText(/events?/)
			await resourceToggle.click()
			await expect(
				calendar.getByTestId('resource-header-room-a')
			).not.toContainText(/\bevents?\b/)
		})
	}

	test('Color Mode and Accent Token appear across Plain CSS, Tailwind, StyleX, and Unstyled+slotProps while Quarterly Planning stays default blue', async ({
		page,
	}) => {
		await openDemo(page, '2026-10-12T10:00:00.000Z')
		await selectView(page, 'week')
		await page.getByTestId('settings-tab-theme').click()

		// Plain CSS shows Color Mode & Accent Token; Quarterly Planning is default blue (#3b82f6 -> rgb(59, 130, 246))
		await expect(page.getByText('Color Mode', { exact: true })).toBeVisible()
		await expect(page.getByText('Accent Token', { exact: true })).toBeVisible()

		const quarterlyEvent = page.getByTestId('calendar-event-5.1')
		await expect(quarterlyEvent).toBeVisible()
		const initialQuarterlyBg = await quarterlyEvent.evaluate(
			(el) => getComputedStyle(el).backgroundColor
		)
		expect(initialQuarterlyBg).toBe('rgb(59, 130, 246)')

		// Changing Accent Token to Rose changes + New button without recoloring Quarterly Planning
		await page.getByRole('button', { name: 'Rose', exact: true }).click()
		const newBtnBg = await page
			.getByTestId('new-event-btn')
			.evaluate((el) => getComputedStyle(el).backgroundColor)
		expect(newBtnBg).toBe('rgb(225, 29, 72)')

		const roseQuarterlyBg = await quarterlyEvent.evaluate(
			(el) => getComputedStyle(el).backgroundColor
		)
		expect(roseQuarterlyBg).toBe('rgb(59, 130, 246)')

		// Changing Color Mode to Dark on Plain CSS updates calendar surface
		await page.getByRole('button', { name: 'Dark', exact: true }).click()
		const darkPlainBg = await page
			.getByTestId('ilamy-calendar')
			.evaluate((el) => getComputedStyle(el).backgroundColor)
		expect(darkPlainBg).toBe('rgb(9, 9, 11)')

		// Reset to Auto + Default clears inline vars cleanly before Tailwind checks
		await page.getByRole('button', { name: 'Auto', exact: true }).click()
		await page.getByRole('button', { name: 'Default', exact: true }).click()

		// Tailwind shows Color Mode & Accent Token and works identically
		await page.getByTestId('css-tailwind').click()
		await expect(page.getByText('Color Mode', { exact: true })).toBeVisible()
		await expect(page.getByText('Accent Token', { exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Rose', exact: true }).click()
		const twQuarterlyBg = await quarterlyEvent.evaluate(
			(el) => getComputedStyle(el).backgroundColor
		)
		expect(twQuarterlyBg).toMatch(
			/rgb\(59, 130, 246\)|oklch\(0\.623 0\.214 259\.815\)/
		)
		const twNewBg = await page
			.getByTestId('new-event-btn')
			.evaluate((el) => getComputedStyle(el).backgroundColor)
		expect(twNewBg).toBe('rgb(225, 29, 72)')

		// StyleX keeps Quarterly Planning default blue under Rose accent as well
		await page.getByTestId('css-stylex').click()
		const stylexQuarterlyBg = await quarterlyEvent.evaluate(
			(el) => getComputedStyle(el).backgroundColor
		)
		expect(stylexQuarterlyBg).toBe('rgb(59, 130, 246)')

		// Unstyled hides Color Mode & Accent Token until custom slotProps is enabled
		await page.getByTestId('css-unstyled').click()
		await expect(page.getByText('Color Mode', { exact: true })).toHaveCount(0)
		await expect(page.getByText('Accent Token', { exact: true })).toHaveCount(0)
		await page.getByLabel('Apply custom slotProps theme').click()
		await expect(page.getByText('Color Mode', { exact: true })).toBeVisible()
		await expect(page.getByText('Accent Token', { exact: true })).toBeVisible()

		// Custom slotProps clips inner header/grid to rounded 14px root, draws all-day/time-axis dividers, and keeps uncolored event bar blue
		const rootStyles = await page
			.getByTestId('ilamy-calendar')
			.evaluate((el) => {
				const s = getComputedStyle(el)
				return { overflow: s.overflow, borderRadius: s.borderRadius }
			})
		expect(rootStyles).toEqual({ overflow: 'hidden', borderRadius: '14px' })

		const allDayBorder = await page
			.getByTestId('all-day-row')
			.evaluate((el) => getComputedStyle(el).borderBottomWidth)
		expect(allDayBorder).toBe('1px')

		const allDayLabelBorder = await page
			.locator('[data-ilamy-part="all-day-label"]')
			.evaluate((el) => getComputedStyle(el).borderRightWidth)
		expect(allDayLabelBorder).toBe('1px')

		const allDayCellBorders = await page
			.locator('[data-ilamy-part="all-day-cell"]')
			.evaluateAll((els) => {
				const last = els.at(-1)
				return {
					first: els[0] ? getComputedStyle(els[0]).borderRightWidth : '',
					last: last ? getComputedStyle(last).borderRightWidth : '',
				}
			})
		expect(allDayCellBorders).toEqual({ first: '1px', last: '0px' })

		const timeAxisBorder = await page
			.locator('[data-ilamy-part="time-axis"]')
			.evaluate((el) => getComputedStyle(el).borderRightWidth)
		expect(timeAxisBorder).toBe('1px')

		const unstyledCustomQuarterlyBg = await quarterlyEvent.evaluate(
			(el) => getComputedStyle(el).backgroundColor
		)
		expect(unstyledCustomQuarterlyBg).toMatch(
			/rgb\(59, 130, 246\)|oklch\(0\.623 0\.214 259\.815\)/
		)
	})
})
