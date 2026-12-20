import { expect, type Page, test } from '@playwright/test'

const PINNED_NOW = '2026-10-26T10:30:00.000Z'

const openDemo = async (page: Page) => {
	const now = new Date(PINNED_NOW)
	await page.clock.install({ time: now })
	await page.clock.setFixedTime(now)
	await page.goto('/')
	await page.getByTestId('ilamy-calendar').waitFor()
}

const switchView = async (
	page: Page,
	view: 'day' | 'week' | 'month' | 'agenda' | 'year'
) => {
	const calendar = page.getByTestId('ilamy-calendar')
	const btn = calendar.getByTestId(`view-btn-${view}`)
	if (await btn.isVisible()) {
		await btn.click()
	} else {
		await calendar.getByTestId('view-menu-btn').click()
		await page.getByTestId(`view-menu-item-${view}`).click()
	}
}

test.describe('Playground UI/UX QA Regressions', () => {
	test.use({ viewport: { width: 1440, height: 900 } })

	test('toggling slots.hour in Day view renders cleanly with zero page errors', async ({
		page,
	}) => {
		const pageErrors: string[] = []
		page.on('pageerror', (err) => pageErrors.push(err.message))

		await openDemo(page)
		await switchView(page, 'day')
		await page.getByTestId('settings-tab-theme').click()

		const toggle = page.getByLabel('Custom hour labels (slots.hour)')
		await toggle.check()
		await expect(
			page.locator('[data-ilamy-part="time-axis-hour"] .font-bold').first()
		).toBeVisible()
		await toggle.uncheck()
		await expect(page.getByTestId('dom-day-view')).toBeVisible()

		expect(pageErrors).toEqual([])
	})

	test('slots.event and slots.currentTimeIndicator render with proper geometry', async ({
		page,
	}) => {
		await openDemo(page)
		await switchView(page, 'day')
		await page.getByTestId('settings-tab-theme').click()

		await page.getByLabel('Custom event slot (slots.event)').check()
		const firstEvent = page.locator('[data-ilamy-slot="event-bar"]').first()
		await expect(firstEvent).toBeVisible()
		const radius = await firstEvent
			.locator('> div')
			.first()
			.evaluate((el) => getComputedStyle(el).borderRadius)
		expect(radius).not.toBe('9999px')

		await page
			.getByLabel('Custom now indicator (slots.currentTimeIndicator)')
			.check()
		const nowLine = page.getByTestId('current-time-indicator').first()
		await nowLine.scrollIntoViewIfNeeded()
		const nowGeometry = await nowLine.evaluate((el) => {
			const outer = el.getBoundingClientRect()
			const inner = (
				el.querySelector('[data-ilamy-slot-host] > *') ??
				el.querySelector('div')
			)?.getBoundingClientRect()
			return {
				outerWidth: outer.width,
				innerLeftOffset: inner ? Math.abs(inner.left - outer.left) : 0,
				innerWidth: inner ? inner.width : 0,
			}
		})
		expect(nowGeometry.innerLeftOffset).toBeLessThan(8)
		expect(nowGeometry.innerWidth).toBeGreaterThan(nowGeometry.outerWidth * 0.9)
	})

	test('Tailwind mode keeps pastel event fills and centers compact month event labels', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('css-tailwind').click()

		const barMetrics = await page
			.locator('[data-ilamy-slot="event-bar"][data-custom-color="true"]')
			.first()
			.evaluate((el) => {
				const content = el.querySelector(
					'[data-ilamy-part="event-bar-content"]'
				) as HTMLElement | null
				const label = el.querySelector(
					'[data-ilamy-part="event-label"]'
				) as HTMLElement | null
				if (!content || !label) return null
				const contentRect = content.getBoundingClientRect()
				const labelRect = label.getBoundingClientRect()
				return {
					bg: getComputedStyle(el).backgroundColor,
					compact: el.getAttribute('data-compact') === 'true',
					topGap: labelRect.top - contentRect.top,
					bottomGap: contentRect.bottom - labelRect.bottom,
				}
			})

		expect(barMetrics).not.toBeNull()
		expect(barMetrics?.bg).not.toBe('rgb(0, 0, 0)')
		expect(barMetrics?.bg).not.toBe('rgb(24, 24, 27)')
		if (barMetrics) {
			expect(Math.abs(barMetrics.topGap - barMetrics.bottomGap)).toBeLessThan(4)
		}
	})

	test('Plain CSS Create Event color swatches and date popover are unclipped', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('new-event-btn').click()

		const dialogBody = page.locator('[data-ilamy-part="dialog-body"]')
		await expect(dialogBody).toBeVisible()

		const swatchClip = await dialogBody.evaluate((body) => {
			const swatch = body.querySelector(
				'[data-ilamy-part="color-swatch"][data-selected="true"]'
			) as HTMLElement | null
			if (!swatch) return null
			const bodyRect = body.getBoundingClientRect()
			const swatchRect = swatch.getBoundingClientRect()
			return {
				leftClearance: swatchRect.left - bodyRect.left,
			}
		})
		expect(swatchClip).not.toBeNull()
		expect(swatchClip?.leftClearance ?? 0).toBeGreaterThanOrEqual(4)

		await page
			.locator('[data-ilamy-part="dialog"]')
			.getByRole('button', { name: /^Start Date/ })
			.click()
		const popover = page.locator('[data-ilamy-part="popover"]').first()
		await expect(popover).toBeVisible()
		const popBox = await popover.boundingBox()
		expect(popBox).not.toBeNull()
		if (popBox) {
			expect(popBox.width).toBeLessThanOrEqual(320)
			expect(popBox.x).toBeGreaterThanOrEqual(0)
			expect(popBox.x + popBox.width).toBeLessThanOrEqual(1440)
		}
	})

	test('Read-Only preset disables cell and event clicks while keeping + New button (A12)', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('preset-read-only').click()
		await expect(page.getByTestId('new-event-btn')).toBeVisible()

		const emptyAllDayCell = page
			.locator('[data-ilamy-part="all-day-cell"][data-date="2026-10-31"]')
			.first()
		await emptyAllDayCell.click({ timeout: 3000 })
		await expect(page.locator('[data-ilamy-part="dialog"][open]')).toHaveCount(
			0
		)

		await page.locator('[data-ilamy-slot="event-bar"]').first().click({
			timeout: 3000,
		})
		await expect(page.locator('[data-ilamy-part="dialog"][open]')).toHaveCount(
			0
		)

		await page.getByTestId('new-event-btn').click({ timeout: 3000 })
		await expect(page.locator('[data-ilamy-part="dialog"][open]')).toHaveCount(
			1
		)
	})

	test('Tablet 900x900 renders cleanly with zero horizontal page overflow', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 900, height: 900 })
		await openDemo(page)

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		)
		expect(overflow).toBeLessThanOrEqual(0)
	})

	test('Mobile 390x844 Inspector dialog header and Agenda badges do not overlap', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 })
		await openDemo(page)

		await page.getByRole('button', { name: 'Calendar Inspector' }).click()
		const inspectorDialog = page.getByRole('dialog')
		const liveProps = inspectorDialog.getByText('Live props')
		const closeBtn = inspectorDialog.getByRole('button', { name: 'Close' })
		await expect(liveProps).toBeVisible()
		const liveBox = await liveProps.boundingBox()
		const closeBox = await closeBtn.boundingBox()
		expect(liveBox).not.toBeNull()
		expect(closeBox).not.toBeNull()
		if (liveBox && closeBox) {
			expect(liveBox.x + liveBox.width).toBeLessThanOrEqual(closeBox.x + 1)
		}
		await page.keyboard.press('Escape')

		await switchView(page, 'agenda')
		const badgeOverlap = await page.evaluate(() => {
			const rows = Array.from(
				document.querySelectorAll('[data-ilamy-part="agenda-row"]')
			)
			for (const row of rows) {
				const title = row.querySelector('[data-ilamy-part="agenda-title"]')
				const badge = row.querySelector('[data-ilamy-part="agenda-badge"]')
				if (title && badge) {
					const t = title.getBoundingClientRect()
					const b = badge.getBoundingClientRect()
					if (t.right > b.left + 1) {
						return { titleRight: t.right, badgeLeft: b.left }
					}
				}
			}
			return null
		})
		expect(badgeOverlap).toBeNull()
	})

	test('Event Form shows 14 preset swatches and custom hex color saves matching bar contrast', async ({
		page,
	}) => {
		await openDemo(page)
		await switchView(page, 'day')
		await page.getByTestId('new-event-btn').click()

		const dialog = page.getByTestId('dom-event-dialog')
		await expect(dialog).toBeVisible()
		await expect(
			dialog.locator('[data-ilamy-part="color-swatch"]')
		).toHaveCount(14)
		await expect(dialog.getByTestId('event-color-picker')).toBeVisible()

		const hexInput = dialog.getByTestId('event-color-hex-input')
		await expect(hexInput).toBeVisible()
		await hexInput.fill('#1d4ed8')
		await dialog.locator('input[name="title"]').fill('Custom Color QA')
		await dialog.locator('button[type="submit"]').click()

		const createdBar = page
			.locator('[data-ilamy-slot="event-bar"]', { hasText: 'Custom Color QA' })
			.first()
		await expect(createdBar).toBeVisible()
		const colors = await createdBar.evaluate((el) => ({
			bg: getComputedStyle(el).backgroundColor,
			fg: getComputedStyle(el).color,
		}))
		expect(colors.bg).toBe('rgb(29, 78, 216)')
		expect(colors.fg).toBe('rgb(255, 255, 255)')
	})

	test('Color Mode Dark and Light toggle data-theme and keep grid border distinct from muted surface', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('settings-tab-theme').click()

		await page.getByRole('button', { name: 'Dark', exact: true }).click()
		const root = page.locator('[data-ilamy-root]')
		await expect(root).toHaveAttribute('data-theme', 'dark')
		const darkMetrics = await root.evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				bg: cs.backgroundColor,
				border: cs.getPropertyValue('--ilamy-border').trim(),
				muted: cs.getPropertyValue('--ilamy-muted').trim(),
			}
		})
		expect(darkMetrics.bg).not.toBe('rgb(255, 255, 255)')
		expect(darkMetrics.border).not.toBe(darkMetrics.muted)

		await page.getByRole('button', { name: 'Light', exact: true }).click()
		await expect(root).toHaveAttribute('data-theme', 'light')
		const lightBg = await root.evaluate(
			(el) => getComputedStyle(el).backgroundColor
		)
		expect(lightBg).toBe('rgb(255, 255, 255)')
	})

	test('keeps font-size, title weight, Today button alignment/radius, and color-picker styling consistent across CSS & component presets', async ({
		page,
	}) => {
		await openDemo(page)
		const readBarTypography = async () => {
			const bar = page.locator('[data-ilamy-slot="event-bar"]').first()
			await expect(bar).toBeVisible()
			return bar.evaluate((el) => {
				const cs = getComputedStyle(el)
				return {
					fontFamily: cs.fontFamily,
					fontSize: cs.fontSize,
					lineHeight: cs.lineHeight,
				}
			})
		}
		const readTitleWeight = () =>
			page
				.getByTestId('calendar-title')
				.evaluate((el) => getComputedStyle(el).fontWeight)

		const plainTypography = await readBarTypography()
		expect(plainTypography.fontSize).toBe('12px')
		expect(await readTitleWeight()).toBe('500')

		await page.getByTestId('css-tailwind').click()
		expect(await readBarTypography()).toEqual(plainTypography)
		expect(await readTitleWeight()).toBe('500')

		await page.getByTestId('css-stylex').click()
		expect(await readBarTypography()).toEqual(plainTypography)

		await page.getByTestId('css-plain').click()
		await page.getByTestId('components-mui').click()
		await expect(page.locator('[data-ilamy-root]')).toBeVisible()
		expect(await readBarTypography()).toEqual(plainTypography)
		await page.getByTestId('css-tailwind').click()

		for (const lib of ['radix', 'base-ui'] as const) {
			await page.getByTestId(`components-${lib}`).click()
			const todayMetrics = await page
				.locator('[data-ilamy-part="today-btn"]')
				.evaluate((el) => {
					const cs = getComputedStyle(el)
					return {
						display: cs.display,
						alignItems: cs.alignItems,
						borderRadius: cs.borderRadius,
					}
				})
			expect(['flex', 'inline-flex']).toContain(todayMetrics.display)
			expect(todayMetrics.alignItems).toBe('center')
			expect(Number.parseFloat(todayMetrics.borderRadius)).toBeLessThan(20)
		}

		await page.getByTestId('components-native').click()
		await page.getByTestId('new-event-btn').click()
		const dialog = page.getByRole('dialog')
		await expect(dialog).toBeVisible()
		const hexBorder = await dialog
			.getByTestId('event-color-hex-input')
			.evaluate((el) => getComputedStyle(el).borderTopWidth)
		expect(Number.parseFloat(hexBorder)).toBeGreaterThan(0)
		const swatchRows = await dialog
			.locator('[data-ilamy-part="color-swatch"]')
			.evaluateAll((els) => {
				const ys = new Set(
					els.map((el) => Math.round(el.getBoundingClientRect().top))
				)
				return ys.size
			})
		expect(swatchRows).toBe(1)
	})

	test('gives text-only dark hex event Client Check-in (5.3) a light background for readable contrast', async ({
		page,
	}) => {
		await openDemo(page)
		await switchView(page, 'week')
		// PINNED_NOW is Oct 26 (week Oct 25-31); step back two weeks to Oct 11-17 containing Oct 12
		await page.getByTestId('prev-period-btn').click()
		await page.getByTestId('prev-period-btn').click()
		const clientEvent = page.getByTestId('calendar-event-5.3')
		await expect(clientEvent).toBeVisible()
		const colors = await clientEvent.evaluate((el) => {
			const cs = getComputedStyle(el)
			return { bg: cs.backgroundColor, fg: cs.color }
		})
		expect(colors.bg).toBe('rgb(248, 250, 252)')
		expect(colors.fg).toBe('rgb(124, 58, 237)')
	})

	test('preserves target resourceId on non-recurring and recurring This Event cross-lane drags', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('preset-resource').click()
		await switchView(page, 'month')

		const dragToLane = async (
			source: ReturnType<Page['locator']>,
			targetCell: ReturnType<Page['locator']>
		) => {
			await source.scrollIntoViewIfNeeded()
			const srcBox = await source.boundingBox()
			const dstBox = await targetCell.boundingBox()
			if (!(srcBox && dstBox)) {
				throw new Error('Missing drag source or target box')
			}
			await page.mouse.move(
				srcBox.x + Math.min(20, srcBox.width / 2),
				srcBox.y + srcBox.height / 2
			)
			await page.mouse.down()
			await page.mouse.move(
				dstBox.x + dstBox.width / 2,
				dstBox.y + dstBox.height / 2,
				{ steps: 12 }
			)
			await page.mouse.up()
		}

		// Non-recurring event -> Meeting Room C (room-c)
		const yoga = page.getByTestId('calendar-event-22').first()
		const roomCRow = page
			.locator('[data-ilamy-part="res-h-row"]')
			.filter({ has: page.getByTestId('resource-header-room-c') })
		const roomCTarget = roomCRow.locator('[data-date="2026-10-26"]').first()
		await roomCTarget.scrollIntoViewIfNeeded()
		await dragToLane(yoga, roomCTarget)
		const roomCBoxAfter = await roomCRow.boundingBox()
		const yogaBoxAfter = await page
			.getByTestId('calendar-event-22')
			.first()
			.boundingBox()
		expect(roomCBoxAfter && yogaBoxAfter).toBeTruthy()
		if (roomCBoxAfter && yogaBoxAfter) {
			const yogaMidY = yogaBoxAfter.y + yogaBoxAfter.height / 2
			expect(yogaMidY).toBeGreaterThanOrEqual(roomCBoxAfter.y)
			expect(yogaMidY).toBeLessThanOrEqual(
				roomCBoxAfter.y + roomCBoxAfter.height
			)
		}

		// Recurring event (PST Evening Sync) -> Conference Room A (room-a), "This Event"
		const pst = page.locator('[data-testid^="calendar-event-21_"]').first()
		const roomARow = page
			.locator('[data-ilamy-part="res-h-row"]')
			.filter({ has: page.getByTestId('resource-header-room-a') })
		await pst.scrollIntoViewIfNeeded()
		const pstBox = await pst.boundingBox()
		const roomABox = await roomARow.boundingBox()
		if (!(pstBox && roomABox)) {
			throw new Error('Missing PST event or Conference Room A row box')
		}
		// Drag straight up into Conference Room A on the exact same visible date column
		const dragX = pstBox.x + Math.min(20, pstBox.width / 2)
		await page.mouse.move(dragX, pstBox.y + pstBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(dragX, roomABox.y + roomABox.height / 2, {
			steps: 12,
		})
		await page.mouse.up()
		const scopeDialog = page.getByTestId('recurrence-edit-dialog')
		await expect(scopeDialog).toBeVisible()
		await scopeDialog.getByRole('button', { name: /This event/i }).click()

		const modified = page
			.locator('[data-testid^="calendar-event-21_modified_"]')
			.first()
		await expect(modified).toBeVisible()
		const roomABoxAfter = await roomARow.boundingBox()
		const modBoxAfter = await modified.boundingBox()
		expect(roomABoxAfter && modBoxAfter).toBeTruthy()
		if (roomABoxAfter && modBoxAfter) {
			const modMidY = modBoxAfter.y + modBoxAfter.height / 2
			expect(modMidY).toBeGreaterThanOrEqual(roomABoxAfter.y)
			expect(modMidY).toBeLessThanOrEqual(
				roomABoxAfter.y + roomABoxAfter.height
			)
		}
	})

	test('renders Agenda now-indicator inline without overlapping any event row', async ({
		page,
	}) => {
		await openDemo(page)
		await switchView(page, 'agenda')
		const indicator = page.getByTestId('now-indicator')
		await expect(indicator).toBeVisible()
		const pos = await indicator.evaluate((el) => getComputedStyle(el).position)
		expect(pos).toBe('relative')

		const indicatorBox = await indicator.boundingBox()
		const rowBoxes = await page
			.locator('[data-ilamy-part="agenda-row"]')
			.evaluateAll((els) =>
				els.map((el) => {
					const r = el.getBoundingClientRect()
					return { top: r.top, bottom: r.bottom }
				})
			)
		expect(indicatorBox).toBeTruthy()
		if (indicatorBox) {
			for (const row of rowBoxes) {
				const overlaps =
					indicatorBox.y < row.bottom - 0.5 &&
					indicatorBox.y + indicatorBox.height > row.top + 0.5
				expect(overlaps).toBe(false)
			}
		}
	})

	test('keeps uniform row heights across Month and Resource grids', async ({
		page,
	}) => {
		const assertUniformRowHeights = async (
			selector: string,
			minCount: number,
			label: string
		) => {
			const rows = page.locator(selector)
			await expect(rows.first()).toBeVisible()
			const heights = await rows.evaluateAll((els) =>
				els.map((el) => el.getBoundingClientRect().height)
			)
			expect(heights.length, `${label} row count`).toBeGreaterThanOrEqual(
				minCount
			)
			const spread = Math.max(...heights) - Math.min(...heights)
			expect(
				spread,
				`${label} heights=${heights.map((h) => h.toFixed(1)).join(',')}`
			).toBeLessThanOrEqual(1)
		}

		await openDemo(page)

		for (const cssId of ['css-plain', 'css-tailwind'] as const) {
			await page.getByTestId(cssId).click()
			await switchView(page, 'month')
			await assertUniformRowHeights(
				'[data-ilamy-part="month-row"]',
				5,
				`${cssId} month`
			)
			const overflow = await page
				.getByTestId('dom-month-view')
				.evaluate((el) => ({
					scrollWidth: el.scrollWidth,
					clientWidth: el.clientWidth,
				}))
			expect(
				overflow.scrollWidth,
				`${cssId} month horizontal overflow`
			).toBeLessThanOrEqual(overflow.clientWidth + 1)
		}

		await page.getByTestId('css-plain').click()
		await page.getByTestId('preset-resource').click()
		for (const view of ['month', 'week', 'day'] as const) {
			await switchView(page, view)
			await assertUniformRowHeights(
				'[data-ilamy-part="res-h-row"]',
				2,
				`resource ${view}`
			)
		}
	})
})
