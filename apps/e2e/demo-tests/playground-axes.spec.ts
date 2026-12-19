import { expect, type Page, test } from '@playwright/test'

const openDemo = async (page: Page) => {
	const now = new Date('2026-10-25T10:00:00.000Z')
	await page.clock.install({ time: now })
	await page.clock.setFixedTime(now)
	await page.goto('/')
	await page.getByTestId('ilamy-calendar').waitFor()
}

test.describe('QA Protocol: 3-Axis Playground (Framework x CSS x Component Library)', () => {
	test.use({ viewport: { width: 1440, height: 900 } })

	test('3 unlabeled axes enforce full compatibility and auto-reset unsupported pairings cleanly', async ({
		page,
	}) => {
		await openDemo(page)

		const axesBar = page.getByTestId('playground-axes-bar')
		await expect(axesBar.getByTestId('css-plain')).toBeVisible()
		await expect(axesBar.getByTestId('css-unstyled')).toBeVisible()
		await expect(axesBar.getByTestId('css-tailwind')).toBeVisible()
		await expect(axesBar.getByTestId('css-stylex')).toBeVisible()
		await expect(axesBar.getByTestId('components-native')).toBeVisible()
		await expect(axesBar.getByTestId('components-radix')).toBeVisible()
		await expect(axesBar.getByTestId('components-base-ui')).toBeVisible()
		await expect(axesBar.getByTestId('components-mui')).toBeVisible()
		await expect(axesBar.getByText('Custom Slot')).toHaveCount(0)

		// Mui works on React + Plain CSS, then disables & resets to Built-in when switching CSS to Tailwind
		await page.getByTestId('components-mui').click()
		await expect(page.locator('[data-active-components="mui"]')).toBeVisible()

		await page.getByTestId('css-tailwind').click()
		await expect(page.getByTestId('components-mui')).toBeDisabled()
		expect(
			await page.getByTestId('components-mui').getAttribute('title')
		).toContain('Plain CSS')
		await expect(
			page.locator('[data-active-components="native"]')
		).toBeVisible()
		await expect(page.getByTestId('components-radix')).toBeEnabled()
		await expect(page.getByTestId('components-base-ui')).toBeEnabled()

		// Switching to Vue disables Radix UI, Base UI, and MUI and resets to Built-in
		await page.getByTestId('components-base-ui').click()
		await expect(
			page.locator('[data-active-components="base-ui"]')
		).toBeVisible()
		await page.getByTestId('framework-vue').click()
		await expect(
			page.locator('[data-active-components="native"]')
		).toBeVisible()
		for (const lib of ['radix', 'base-ui', 'mui'] as const) {
			const btn = page.getByTestId(`components-${lib}`)
			await expect(btn).toBeDisabled()
			expect(await btn.getAttribute('title')).toContain('React')
		}

		// Switching back to React on Plain CSS re-enables all 3 component libraries
		await page.getByTestId('framework-react').click()
		await page.getByTestId('css-plain').click()
		await expect(page.getByTestId('components-radix')).toBeEnabled()
		await expect(page.getByTestId('components-base-ui')).toBeEnabled()
		await expect(page.getByTestId('components-mui')).toBeEnabled()
	})

	test('G3: Switching framework and CSS preserves view and resource granularity', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByTestId('preset-resource').click()
		await expect(page.getByTestId('dom-resource-hourly-grid')).toBeVisible()

		for (const fw of ['vue', 'svelte', 'solid', 'angular', 'react'] as const) {
			await page.getByTestId(`framework-${fw}`).click()
			await expect(
				page.getByTestId('dom-resource-hourly-grid'),
				`${fw} preserves hourly resource grid`
			).toBeVisible()
		}

		for (const css of ['tailwind', 'stylex', 'unstyled', 'plain'] as const) {
			await page.getByTestId(`css-${css}`).click()
			await expect(
				page.getByTestId('dom-resource-hourly-grid'),
				`${css} preserves hourly resource grid`
			).toBeVisible()
		}
	})

	test('G4, G5, G6: No duplicate controls, honest non-clickable chips, and zero stray scrollbars', async ({
		page,
	}) => {
		await openDemo(page)

		await page.getByTestId('settings-tab-theme').click()
		await expect(page.getByText('Active Theme')).toHaveCount(0)
		await page.getByTestId('settings-tab-general').click()
		await expect(page.getByText('Calendar Mode')).toHaveCount(0)

		const stripMetrics = await page
			.getByTestId('playground-status-strip')
			.evaluate((el) => ({
				cursor: getComputedStyle(el).cursor,
				buttons: el.querySelectorAll('button, a').length,
			}))
		expect(stripMetrics.cursor).not.toBe('pointer')
		expect(stripMetrics.buttons).toBe(0)

		const barOverflow = await page
			.getByTestId('playground-axes-bar')
			.evaluate((el) => ({
				x: el.scrollWidth - el.clientWidth,
				y: el.scrollHeight - el.clientHeight,
			}))
		expect(barOverflow).toEqual({ x: 0, y: 0 })

		const navOverflow = await page
			.locator('nav[aria-label="Demo presets"]')
			.evaluate((el) => ({
				x: el.scrollWidth - el.clientWidth,
				y: el.scrollHeight - el.clientHeight,
			}))
		expect(navOverflow).toEqual({ x: 0, y: 0 })
	})

	test('Component libraries visibly swap full-width header, interactive date picker, and event/scope dialogs for Radix UI, Base UI, and MUI', async ({
		page,
	}) => {
		await openDemo(page)
		const assertCodeSnippetInModal = async (
			expectedText: string,
			closeViaButton = false
		) => {
			await page.getByRole('button', { name: /Code & Events/i }).click()
			const modal = page.getByTestId('code-and-events-dialog')
			await expect(modal).toBeVisible()
			await expect(modal).toHaveAttribute('role', 'dialog')
			await expect(
				page.locator('#calendar-stage [data-testid="code-and-events-dialog"]')
			).toHaveCount(0)
			await expect(modal.locator('pre code')).toContainText(expectedText)
			if (closeViaButton) {
				await modal.getByRole('button', { name: 'Close' }).click()
			} else {
				await page.keyboard.press('Escape')
			}
			await expect(modal).toHaveCount(0)
		}

		const weekBtn = page.getByTestId('view-btn-week')
		if (await weekBtn.isVisible()) {
			await weekBtn.click()
		} else {
			await page.getByTestId('view-menu-btn').click()
			await page.getByTestId('view-menu-item-week').click()
		}
		await expect(page.getByTestId('dom-week-view')).toBeVisible()

		const assertFullWidthHeader = async () => {
			const align = await page.evaluate(() => {
				const header = document.querySelector('[data-testid="calendar-header"]')
				const newBtn = header?.querySelector(
					'[data-testid="new-event-btn"]'
				) as HTMLElement | null
				if (!header || !newBtn) return null
				const h = header.getBoundingClientRect()
				const b = newBtn.getBoundingClientRect()
				return { rightGap: Math.abs(h.right - b.right) }
			})
			expect(align).not.toBeNull()
			expect(align?.rightGap ?? 999).toBeLessThanOrEqual(16)
		}

		// 1. React + Tailwind + Radix UI (shows shadcn/ui pairing cleanly)
		await page.getByTestId('css-tailwind').click()
		await page.getByTestId('components-radix').click()
		await expect(
			page.locator(
				'[data-testid="calendar-header"] [data-component-library="radix"]'
			)
		).toBeVisible()
		await assertFullWidthHeader()
		await expect(page.getByTestId('playground-status-strip')).toContainText(
			'Radix UI (shadcn/ui)'
		)
		await assertCodeSnippetInModal('RadixHeader', true)

		// Date selector opens @radix-ui/react-popover and navigates week
		const initialTitle = await page.getByTestId('calendar-title').innerText()
		await page.getByTestId('calendar-title').click()
		const radixPopover = page.getByTestId('radix-date-picker-popover')
		await expect(radixPopover).toBeVisible()
		await radixPopover
			.getByRole('button', { name: 'Wednesday, October 14, 2026' })
			.click()
		await expect(radixPopover).toHaveCount(0)
		await expect(page.getByTestId('calendar-title')).not.toHaveText(
			initialTitle
		)
		await page.getByRole('button', { name: 'Today', exact: true }).click()

		await page.getByTestId('new-event-btn').click()
		await expect(page.getByTestId('radix-event-form-dialog')).toBeVisible()
		await page.getByTestId('radix-form-title').fill('Radix Demo Event')
		await page.getByTestId('radix-form-save').click()
		await expect(page.getByTestId('radix-event-form-dialog')).toHaveCount(0)
		await expect(page.getByText('Radix Demo Event')).toBeVisible()

		await page.locator('[data-testid^="calendar-event-20"]').first().click()
		await expect(page.getByTestId('radix-event-form-dialog')).toBeVisible()
		await page.getByTestId('radix-form-save').click()
		await expect(
			page.getByTestId('radix-recurrence-scope-dialog')
		).toBeVisible()
		await page.keyboard.press('Escape')
		await expect(page.getByTestId('radix-recurrence-scope-dialog')).toHaveCount(
			0
		)

		// 2. React + Tailwind + Base UI (@base-ui/react)
		await page.getByTestId('components-base-ui').click()
		await expect(
			page.locator(
				'[data-testid="calendar-header"] [data-component-library="base-ui"]'
			)
		).toBeVisible()
		await assertFullWidthHeader()
		await expect(page.getByTestId('playground-status-strip')).toContainText(
			'Base UI (shadcn/ui)'
		)
		await assertCodeSnippetInModal('@base-ui/react/dialog')

		await page.getByTestId('calendar-title').click()
		const baseUiPopover = page.getByTestId('base-ui-date-picker-popover')
		await expect(baseUiPopover).toBeVisible()
		await baseUiPopover
			.getByRole('button', { name: 'Wednesday, October 14, 2026' })
			.click()
		await expect(baseUiPopover).toHaveCount(0)
		await expect(page.getByTestId('calendar-title')).not.toHaveText(
			initialTitle
		)
		await page.getByRole('button', { name: 'Today', exact: true }).click()

		await page.getByTestId('new-event-btn').click()
		await expect(page.getByTestId('base-ui-event-form-dialog')).toBeVisible()
		await page.getByTestId('base-ui-form-title').fill('Base UI Demo Event')
		await page.getByTestId('base-ui-form-save').click()
		await expect(page.getByTestId('base-ui-event-form-dialog')).toHaveCount(0)
		await expect(page.getByText('Base UI Demo Event')).toBeVisible()

		await page.locator('[data-testid^="calendar-event-20"]').first().click()
		await expect(page.getByTestId('base-ui-event-form-dialog')).toBeVisible()
		await page.getByTestId('base-ui-form-save').click()
		await expect(
			page.getByTestId('base-ui-recurrence-scope-dialog')
		).toBeVisible()
		await page.keyboard.press('Escape')
		await expect(
			page.getByTestId('base-ui-recurrence-scope-dialog')
		).toHaveCount(0)

		// 3. React + Plain CSS + MUI
		await page.getByTestId('css-plain').click()
		await page.getByTestId('components-mui').click()
		await expect(
			page.locator(
				'[data-testid="calendar-header"] [data-component-library="mui"]'
			)
		).toBeVisible()
		await assertFullWidthHeader()
		await assertCodeSnippetInModal('MuiHeader')

		await page.getByTestId('calendar-title').click()
		const muiPopover = page.getByTestId('mui-date-picker-popover')
		await expect(muiPopover).toBeVisible()
		await muiPopover
			.getByRole('button', { name: 'Wednesday, October 14, 2026' })
			.click()
		await expect(muiPopover).toHaveCount(0)
		await expect(page.getByTestId('calendar-title')).not.toHaveText(
			initialTitle
		)
		await page.getByRole('button', { name: 'Today', exact: true }).click()

		await page.getByTestId('new-event-btn').click()
		await expect(page.getByTestId('mui-event-form-dialog')).toBeVisible()
		await page.getByTestId('mui-form-title').fill('MUI Demo Event')
		await page.getByTestId('mui-form-save').click()
		await expect(page.getByTestId('mui-event-form-dialog')).toHaveCount(0)
		await expect(page.getByText('MUI Demo Event')).toBeVisible()

		await page.locator('[data-testid^="calendar-event-20"]').first().click()
		await expect(page.getByTestId('mui-event-form-dialog')).toBeVisible()
		await page.getByTestId('mui-form-save').click()
		await expect(page.getByTestId('mui-recurrence-scope-dialog')).toBeVisible()
		await page.keyboard.press('Escape')
		await expect(page.getByTestId('mui-recurrence-scope-dialog')).toHaveCount(0)

		// 4. Built-in + Tailwind recurrence scope dialog has styled bordered cards
		await page.getByTestId('components-native').click()
		await page.getByTestId('css-tailwind').click()
		await page.locator('[data-testid^="calendar-event-20"]').first().click()
		await expect(page.getByTestId('dom-event-dialog')).toBeVisible()
		await page.getByTestId('dom-event-save-btn').click()
		const scopeBtn = page
			.locator(
				'[data-testid="recurrence-edit-dialog"] [data-ilamy-part="scope-option"]'
			)
			.first()
		await expect(scopeBtn).toBeVisible()
		const scopeStyles = await scopeBtn.evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				textAlign: cs.textAlign,
				borderTopWidth: cs.borderTopWidth,
				paddingTop: cs.paddingTop,
			}
		})
		expect(scopeStyles.textAlign).toBe('left')
		expect(scopeStyles.borderTopWidth).not.toBe('0px')
		expect(scopeStyles.paddingTop).not.toBe('0px')
		await page.keyboard.press('Escape')
	})

	test('week view title picker highlights entire week row on hover across Plain CSS, Tailwind, and Base UI while day view highlights single day', async ({
		page,
	}) => {
		await openDemo(page)

		const assertPickerWeekAndDayHover = async (pickerRootSelector: string) => {
			await page.getByRole('button', { name: 'Week', exact: true }).click()
			await page.getByTestId('calendar-title').click()

			const picker = page.locator(pickerRootSelector)
			await expect(picker).toBeVisible()

			const hoveredRow = picker
				.locator('[data-week-hover="true"]:not([data-selected-week="true"])')
				.nth(0)
			const unhoveredRow = picker
				.locator('[data-week-hover="true"]:not([data-selected-week="true"])')
				.nth(1)
			const selectedRow = picker.locator('[data-selected-week="true"]')

			await expect(hoveredRow).toBeVisible()
			await expect(unhoveredRow).toBeVisible()
			await expect(selectedRow).toBeVisible()

			// Move pointer onto the middle day of a non-selected week row
			await hoveredRow.locator('button').nth(3).hover()

			// All 7 cells of the hovered week row must share one non-transparent hover background
			await expect
				.poll(async () => {
					const bgs = await hoveredRow
						.locator('button')
						.evaluateAll((btns) =>
							btns.map((b) => getComputedStyle(b).backgroundColor)
						)
					return (
						bgs.length === 7 &&
						bgs[0] !== 'rgba(0, 0, 0, 0)' &&
						bgs.every((bg) => bg === bgs[0])
					)
				})
				.toBe(true)

			const hoverBg = await hoveredRow
				.locator('button')
				.first()
				.evaluate((b) => getComputedStyle(b).backgroundColor)

			// An unhovered non-selected week stays transparent
			await expect
				.poll(() =>
					unhoveredRow
						.locator('button')
						.first()
						.evaluate((b) => getComputedStyle(b).backgroundColor)
				)
				.toBe('rgba(0, 0, 0, 0)')

			// Selected week stays solid primary even when hovered
			await selectedRow.locator('button').nth(2).hover()
			await expect
				.poll(async () => {
					const bgs = await selectedRow
						.locator('button')
						.evaluateAll((btns) =>
							btns.map((b) => getComputedStyle(b).backgroundColor)
						)
					return (
						bgs.length === 7 &&
						bgs[0] !== 'rgba(0, 0, 0, 0)' &&
						bgs[0] !== hoverBg &&
						bgs.every((bg) => bg === bgs[0])
					)
				})
				.toBe(true)

			await page.keyboard.press('Escape')
			await expect(picker).toHaveCount(0)

			// Switch to Day view: hovering highlights only the hovered day button
			await page.getByRole('button', { name: 'Day', exact: true }).click()
			await page.getByTestId('calendar-title').click()
			await expect(picker).toBeVisible()

			const dayTarget = picker.locator('button[aria-pressed="false"]').nth(10)
			const daySibling = picker.locator('button[aria-pressed="false"]').nth(11)
			await dayTarget.hover()

			await expect
				.poll(() =>
					dayTarget.evaluate((b) => getComputedStyle(b).backgroundColor)
				)
				.not.toBe('rgba(0, 0, 0, 0)')
			expect(
				await daySibling.evaluate((b) => getComputedStyle(b).backgroundColor)
			).toBe('rgba(0, 0, 0, 0)')

			await page.keyboard.press('Escape')
			await expect(picker).toHaveCount(0)
		}

		// 1. Built-in + Plain CSS
		await page.getByTestId('css-plain').click()
		await page.getByTestId('components-native').click()
		await assertPickerWeekAndDayHover('[data-slot="calendar"]')

		// 2. Built-in + Tailwind
		await page.getByTestId('css-tailwind').click()
		await page.getByTestId('components-native').click()
		await assertPickerWeekAndDayHover('[data-slot="calendar"]')

		// 3. Base UI (shared HeaderDatePickerGrid used by Radix UI, Base UI, MUI)
		await page.getByTestId('components-base-ui').click()
		await assertPickerWeekAndDayHover(
			'[data-testid="base-ui-date-picker-popover"] [data-testid="header-date-picker-grid"]'
		)
	})

	test('floating overlay scrollbar has zero border gutter and scrolls grid when dragged', async ({
		page,
	}) => {
		await openDemo(page)
		await page.getByRole('button', { name: 'Week', exact: true }).click()

		const gridBody = page.getByTestId('calendar-body')
		const viewport = gridBody.locator('[data-ilamy-slot="grid-scroll"]')
		const floatingScrollbar = gridBody.locator(
			'[data-ilamy-part="floating-scrollbar"][data-orientation="vertical"]'
		)
		const thumb = floatingScrollbar.locator(
			'[data-ilamy-part="floating-scrollbar-thumb"]'
		)

		await expect(floatingScrollbar).toBeAttached()
		await expect(thumb).toBeAttached()

		const metrics = await page.evaluate(() => {
			const body = document.querySelector('[data-testid="calendar-body"]')!
			const vp = body.querySelector('[data-ilamy-slot="grid-scroll"]')!
			const sb = body.querySelector(
				'[data-ilamy-part="floating-scrollbar"][data-orientation="vertical"]'
			)!
			return {
				sbPosition: getComputedStyle(sb).position,
				bodyWidthDiff: Math.round(
					body.getBoundingClientRect().width - vp.clientWidth
				),
			}
		})
		expect(metrics.sbPosition).toBe('absolute')
		expect(metrics.bodyWidthDiff).toBeLessThanOrEqual(2)

		const initialTop = await viewport.evaluate((el) => el.scrollTop)
		const thumbBox = await thumb.boundingBox()
		if (!thumbBox) throw new Error('Expected vertical floating scrollbar thumb')

		await page.mouse.move(
			thumbBox.x + thumbBox.width / 2,
			thumbBox.y + thumbBox.height / 2
		)
		await page.mouse.down()
		await page.mouse.move(
			thumbBox.x + thumbBox.width / 2,
			thumbBox.y + thumbBox.height / 2 + 80,
			{ steps: 6 }
		)
		await page.mouse.up()

		await expect
			.poll(() => viewport.evaluate((el) => el.scrollTop))
			.not.toBe(initialTop)
	})

	test('prod v3 parity: ViewSwitcher order & resource filtering, Year 3-col & dot contrast, Agenda inline badge, and event card separation', async ({
		page,
	}) => {
		await openDemo(page)

		// 1. Month event bar 1.5px card border + subtle shadow
		const firstBarContent = page
			.locator('[data-ilamy-part="event-bar-content"]')
			.first()
		await expect(firstBarContent).toBeVisible()
		const barMetrics = await page.evaluate(() => {
			const bar = document.querySelector('[data-ilamy-slot="event-bar"]')
			const content = bar?.querySelector(
				'[data-ilamy-part="event-bar-content"]'
			)
			return {
				borderTopWidth: content ? getComputedStyle(content).borderTopWidth : '',
				borderTopStyle: content ? getComputedStyle(content).borderTopStyle : '',
				boxShadow: bar ? getComputedStyle(bar).boxShadow : '',
			}
		})
		expect(barMetrics.borderTopStyle).toBe('solid')
		expect(Number.parseFloat(barMetrics.borderTopWidth)).toBeGreaterThanOrEqual(
			1
		)
		expect(barMetrics.boxShadow).not.toBe('none')

		// 2. ViewSwitcher order in Normal mode: Day | Week | Month | Year | Agenda
		const readSwitcherLabels = () =>
			page
				.locator('[data-ilamy-slot="view-switcher"] button')
				.evaluateAll((btns) => btns.map((b) => b.textContent?.trim()))

		expect(await readSwitcherLabels()).toEqual([
			'Day',
			'Week',
			'Month',
			'Year',
			'Agenda',
		])

		// 3. Year view: 3 columns on desktop & today's dots contrast with today button background
		await page.getByTestId('view-btn-year').click()
		const yearGrid = page.getByTestId('year-grid')
		await expect(yearGrid).toBeVisible()

		const yearStats = await page.evaluate(() => {
			const grid = document.querySelector('[data-testid="year-grid"]')
			if (!grid) {
				return { cols: 0, todayBg: null, todayDots: [], multiDots: [] }
			}
			const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length
			const todayBtn = grid.querySelector('[data-today="true"]')
			const todayBg = todayBtn
				? getComputedStyle(todayBtn).backgroundColor
				: null
			const todayDots = todayBtn
				? [
						...todayBtn.querySelectorAll('[data-ilamy-part="year-day-dot"]'),
					].map((d) => getComputedStyle(d).backgroundColor)
				: []
			const multiDotBtn = [
				...grid.querySelectorAll('[data-ilamy-part="year-day-btn"]'),
			].find(
				(b) =>
					b !== todayBtn &&
					b.querySelectorAll('[data-ilamy-part="year-day-dot"]').length >= 2
			)
			const multiDots = multiDotBtn
				? [
						...multiDotBtn.querySelectorAll('[data-ilamy-part="year-day-dot"]'),
					].map((d) => getComputedStyle(d).backgroundColor)
				: []
			return { cols, todayBg, todayDots, multiDots }
		})
		expect(yearStats.cols).toBe(3)
		for (const dotBg of yearStats.todayDots) {
			expect(dotBg).not.toBe(yearStats.todayBg)
		}
		if (yearStats.multiDots.length >= 2) {
			expect(yearStats.multiDots[1]).not.toBe(yearStats.multiDots[0])
		}

		// 4. Agenda view: inline (Day X/Y) badge sits right beside the title text
		await page.getByTestId('view-btn-agenda').click()
		const agendaBadge = page.locator('[data-ilamy-part="agenda-badge"]').first()
		await expect(agendaBadge).toBeVisible()
		const badgeGap = await page.evaluate(() => {
			const badge = document.querySelector('[data-ilamy-part="agenda-badge"]')
			const row = badge?.closest('[data-ilamy-part="agenda-row"]')
			const title = row?.querySelector('[data-ilamy-part="agenda-title"]')
			if (!badge || !title) return -1
			return Math.round(
				badge.getBoundingClientRect().left - title.getBoundingClientRect().right
			)
		})
		expect(badgeGap).toBeGreaterThanOrEqual(0)
		expect(badgeGap).toBeLessThanOrEqual(24)

		// 5. Resource mode: ViewSwitcher hides Year and Agenda
		await page.getByRole('button', { name: 'Resources', exact: true }).click()
		await expect
			.poll(() => readSwitcherLabels())
			.toEqual(['Day', 'Week', 'Month'])
	})

	test('header aligns cleanly across Multi-Zone, mobile, tablet, desktop, and custom component library slots', async ({
		page,
	}) => {
		await openDemo(page)

		const readBuiltinHeaderGeometry = () =>
			page.getByTestId('calendar-header').evaluateAll((headers) =>
				headers.map((header) => {
					const toolbar = header.firstElementChild as HTMLElement
					const [nav, actions] = [...toolbar.children] as HTMLElement[]
					const headerBox = header.getBoundingClientRect()
					const clusterBounds = (el: HTMLElement) => {
						const boxes = [...el.children]
							.filter((c) => (c as HTMLElement).offsetParent !== null)
							.map((c) => c.getBoundingClientRect())
						return {
							left: Math.min(...boxes.map((b) => b.left)),
							right: Math.max(...boxes.map((b) => b.right)),
						}
					}
					const navBox = clusterBounds(nav)
					const actBox = clusterBounds(actions)
					const todayBtn = header.querySelector(
						'[data-ilamy-part="today-btn"]'
					) as HTMLElement | null
					const overflowMenu = header.querySelector(
						'[data-ilamy-part="overflow-menu"]'
					) as HTMLElement | null
					const exportLabel = header.querySelector(
						'[data-ilamy-part="export-btn-label"]'
					) as HTMLElement | null
					const newLabel = header.querySelector(
						'[data-ilamy-part="new-btn-label"]'
					) as HTMLElement | null
					return {
						width: Math.round(headerBox.width),
						isRow: getComputedStyle(toolbar).flexDirection === 'row',
						clippedBy: Math.max(
							0,
							Math.round(headerBox.left - Math.min(navBox.left, actBox.left)),
							Math.round(Math.max(navBox.right, actBox.right) - headerBox.right)
						),
						overlapBy:
							getComputedStyle(toolbar).flexDirection === 'row'
								? Math.max(0, Math.round(navBox.right - actBox.left))
								: 0,
						todayVisible: Boolean(
							todayBtn && getComputedStyle(todayBtn).display !== 'none'
						),
						overflowMenuVisible: Boolean(
							overflowMenu && getComputedStyle(overflowMenu).display !== 'none'
						),
						exportLabelVisible: Boolean(
							exportLabel && getComputedStyle(exportLabel).display !== 'none'
						),
						newLabelVisible: Boolean(
							newLabel && getComputedStyle(newLabel).display !== 'none'
						),
					}
				})
			)

		// 1. Standard mode stays single-row at every width: <32rem overflow menu, 32–41.99rem inline Today/Export icons, >=42rem labels
		for (const viewport of [
			{
				width: 375,
				height: 812,
				expectOverflow: true,
				expectLabels: false,
			},
			{
				width: 700,
				height: 800,
				expectOverflow: false,
				expectLabels: false,
			},
			{
				width: 780,
				height: 800,
				expectOverflow: false,
				expectLabels: true,
			},
			{
				width: 1280,
				height: 900,
				expectOverflow: false,
				expectLabels: true,
			},
		]) {
			await page.setViewportSize({
				width: viewport.width,
				height: viewport.height,
			})
			const [h] = await readBuiltinHeaderGeometry()
			expect(h.clippedBy, `${viewport.width}px clippedBy`).toBe(0)
			expect(h.overlapBy, `${viewport.width}px overlapBy`).toBe(0)
			expect(h.isRow, `${viewport.width}px isRow`).toBe(true)
			expect(h.overflowMenuVisible, `${viewport.width}px overflow`).toBe(
				viewport.expectOverflow
			)
			expect(h.todayVisible, `${viewport.width}px todayVisible`).toBe(
				!viewport.expectOverflow
			)
			expect(
				h.exportLabelVisible,
				`${viewport.width}px exportLabelVisible`
			).toBe(viewport.expectLabels)
			expect(h.newLabelVisible, `${viewport.width}px newLabelVisible`).toBe(
				viewport.expectLabels
			)
		}

		// 2. Multi-Zone preset at 1280x900 (~485px panes): single row with overflow menu & icon-only New
		await page.setViewportSize({ width: 1280, height: 900 })
		await page.getByRole('button', { name: 'Multi-Zone', exact: true }).click()
		await expect(page.getByTestId('calendar-header')).toHaveCount(2)
		const mzHeaders = await readBuiltinHeaderGeometry()
		for (const h of mzHeaders) {
			expect(h.clippedBy).toBe(0)
			expect(h.overlapBy).toBe(0)
			expect(h.isRow).toBe(true)
			expect(h.overflowMenuVisible).toBe(true)
			expect(h.todayVisible).toBe(false)
			expect(h.newLabelVisible).toBe(false)
		}

		// 3. Radix UI, Base UI, and MUI custom headers match Built-in single-row Option A layout
		const assertHeaderParity = async (
			selector: string,
			expectWide: boolean
		) => {
			const stats = await page
				.locator(`[data-testid="calendar-header"] ${selector}`)
				.evaluateAll((els) =>
					els.map((el) => {
						const header = el.closest('[data-testid="calendar-header"]')
						const hRect = header?.getBoundingClientRect()
						const [nav, actions] = [...el.children] as HTMLElement[]
						const visibleBoxes = (cluster: HTMLElement) =>
							[...cluster.children]
								.filter((c) => (c as HTMLElement).offsetParent !== null)
								.map((c) => c.getBoundingClientRect())
						const navBoxes = visibleBoxes(nav)
						const actBoxes = visibleBoxes(actions)
						const navL = Math.min(...navBoxes.map((b) => b.left))
						const navR = Math.max(...navBoxes.map((b) => b.right))
						const actL = Math.min(...actBoxes.map((b) => b.left))
						const actR = Math.max(...actBoxes.map((b) => b.right))
						const todayBtn = el.querySelector(
							'[data-ilamy-part="today-btn"]'
						) as HTMLElement | null
						const overflowMenu = el.querySelector(
							'[data-ilamy-part="overflow-menu"]'
						) as HTMLElement | null
						const switcher = el.querySelector(
							'[data-ilamy-slot="view-switcher"]'
						) as HTMLElement | null
						const viewMenuBtn = el.querySelector(
							'[data-testid="view-menu-btn"]'
						) as HTMLElement | null
						const newLabel = el.querySelector(
							'[data-ilamy-part="new-btn-label"]'
						) as HTMLElement | null
						return {
							isRow: getComputedStyle(el).flexDirection === 'row',
							clippedBy: hRect
								? Math.max(
										0,
										Math.round(hRect.left - Math.min(navL, actL)),
										Math.round(Math.max(navR, actR) - hRect.right)
									)
								: 999,
							overlapBy:
								getComputedStyle(el).flexDirection === 'row'
									? Math.max(0, Math.round(navR - actL))
									: 0,
							todayVisible: Boolean(
								todayBtn && getComputedStyle(todayBtn).display !== 'none'
							),
							overflowMenuVisible: Boolean(
								overflowMenu &&
								getComputedStyle(overflowMenu).display !== 'none'
							),
							switcherVisible: Boolean(
								switcher && getComputedStyle(switcher).display !== 'none'
							),
							viewMenuVisible: Boolean(
								viewMenuBtn && viewMenuBtn.offsetParent !== null
							),
							newLabelVisible: Boolean(
								newLabel && getComputedStyle(newLabel).display !== 'none'
							),
						}
					})
				)
			expect(stats.length).toBeGreaterThan(0)
			for (const s of stats) {
				expect(s.clippedBy).toBe(0)
				expect(s.overlapBy).toBe(0)
				expect(s.isRow).toBe(true)
				expect(s.switcherVisible).toBe(expectWide)
				expect(s.viewMenuVisible).toBe(!expectWide)
				expect(s.overflowMenuVisible).toBe(!expectWide)
				expect(s.todayVisible).toBe(expectWide)
				expect(s.newLabelVisible).toBe(expectWide)
			}
		}

		for (const [btnTestId, selector] of [
			['components-radix', '[data-component-library="radix"]'],
			['components-base-ui', '[data-component-library="base-ui"]'],
			['components-mui', '[data-component-library="mui"]'],
		] as const) {
			await page.setViewportSize({ width: 1280, height: 900 })
			await page.getByTestId(btnTestId).click()
			await expect(page.locator(selector).first()).toBeVisible()
			// In Multi-Zone at 1280x900 (~485px panes), custom headers stay single-row with overflow menu
			await assertHeaderParity(selector, false)

			await page.setViewportSize({ width: 375, height: 812 })
			await assertHeaderParity(selector, false)

			// In Standard mode at 1280x900, custom headers render a single row with switcher & New label
			await page.setViewportSize({ width: 1280, height: 900 })
			await page.getByRole('button', { name: 'Standard', exact: true }).click()
			await assertHeaderParity(selector, true)

			// Switch back to Multi-Zone for the next component library
			await page
				.getByRole('button', { name: 'Multi-Zone', exact: true })
				.click()
		}

		// 4. Spot-check non-React frameworks in Multi-Zone (1280x900): single-row with overflow menu, icon-only Export/New
		await page.getByTestId('components-native').click()
		for (const fwTestId of [
			'framework-vue',
			'framework-svelte',
			'framework-solid',
			'framework-angular',
		]) {
			await page.getByTestId(fwTestId).click()
			await expect(page.getByTestId('calendar-header')).toHaveCount(2)
			const fwHeaders = await readBuiltinHeaderGeometry()
			for (const h of fwHeaders) {
				expect(h.clippedBy, `${fwTestId} clippedBy`).toBe(0)
				expect(h.overlapBy, `${fwTestId} overlapBy`).toBe(0)
				expect(h.isRow, `${fwTestId} isRow`).toBe(true)
				expect(h.todayVisible, `${fwTestId} todayVisible`).toBe(false)
				expect(h.overflowMenuVisible, `${fwTestId} overflowMenuVisible`).toBe(
					true
				)
				expect(h.exportLabelVisible, `${fwTestId} exportLabel`).toBe(false)
				expect(h.newLabelVisible, `${fwTestId} newLabel`).toBe(false)
			}
		}
	})

	test('dragging renders soft drop-cell tint without dark per-cell outlines or harsh dark preview ring', async ({
		page,
	}) => {
		await openDemo(page)
		const bar = page
			.locator('[data-ilamy-part="event-bar"][data-draggable="true"]')
			.first()
		await expect(bar).toBeVisible()
		const box = await bar.boundingBox()
		if (!box) throw new Error('Expected draggable event bar bounding box')

		const startX = box.x + Math.min(20, box.width / 2)
		const startY = box.y + box.height / 2
		await page.mouse.move(startX, startY)
		await page.mouse.down()
		for (let i = 1; i <= 10; i++) {
			await page.mouse.move(startX + i * 8, startY + i * 8)
		}

		const dragVisuals = await page.evaluate(() => {
			const cells = Array.from(
				document.querySelectorAll<HTMLElement>('[data-drop-target="true"]')
			)
			const preview = document.querySelector<HTMLElement>(
				'[data-ilamy-part="event-drag-preview"]'
			)
			return {
				cellCount: cells.length,
				outlineStyles: cells.map((c) => getComputedStyle(c).outlineStyle),
				allHaveTint: cells.every(
					(c) => c.querySelector('[data-ilamy-drop-tint="true"]') !== null
				),
				previewBoxShadow: preview ? getComputedStyle(preview).boxShadow : '',
			}
		})
		await page.mouse.up()

		expect(dragVisuals.cellCount).toBeGreaterThan(0)
		expect(dragVisuals.outlineStyles.every((s) => s === 'none')).toBe(true)
		expect(dragVisuals.allHaveTint).toBe(true)
		expect(dragVisuals.previewBoxShadow).not.toBe('none')
		expect(dragVisuals.previewBoxShadow).not.toContain('rgb(24, 24, 27)')
		expect(dragVisuals.previewBoxShadow).not.toContain('rgb(9, 9, 11)')
	})

	test('Tailwind, Plain CSS, StyleX, and all 5 frameworks render consistent event bar radii, continuation stripes, selection vars, and today header accent', async ({
		page,
	}) => {
		await openDemo(page)

		const readMonthBarVisuals = () =>
			page.evaluate(() => {
				const root = document.querySelector('[data-ilamy-root]')
				const normalBar = document.querySelector<HTMLElement>(
					'[data-ilamy-slot="event-bar"]:not([data-truncated-start="true"]):not([data-truncated-end="true"])'
				)
				const normalContent = normalBar?.querySelector<HTMLElement>(
					'[data-ilamy-part="event-bar-content"]'
				)
				const truncEndOnly = document.querySelector<HTMLElement>(
					'[data-ilamy-slot="event-bar"][data-truncated-end="true"]:not([data-truncated-start="true"])'
				)
				const truncEndContent = truncEndOnly?.querySelector<HTMLElement>(
					'[data-ilamy-part="event-bar-content"]'
				)
				const stripes = Array.from(
					document.querySelectorAll<HTMLElement>(
						'[data-ilamy-part="continuation-stripe"]'
					)
				)
				const firstStripe = stripes[0] ?? null
				return {
					normalRadius: normalBar
						? parseFloat(getComputedStyle(normalBar).borderTopLeftRadius)
						: 0,
					normalContentRadius: normalContent
						? parseFloat(getComputedStyle(normalContent).borderTopLeftRadius)
						: 0,
					truncEndLeftRadius: truncEndOnly
						? parseFloat(getComputedStyle(truncEndOnly).borderTopLeftRadius)
						: 0,
					truncEndRightRadius: truncEndOnly
						? parseFloat(getComputedStyle(truncEndOnly).borderTopRightRadius)
						: -1,
					truncEndContentLeftRadius: truncEndContent
						? parseFloat(getComputedStyle(truncEndContent).borderTopLeftRadius)
						: 0,
					truncEndContentRightRadius: truncEndContent
						? parseFloat(getComputedStyle(truncEndContent).borderTopRightRadius)
						: -1,
					stripeCount: stripes.length,
					firstStripeBg: firstStripe
						? getComputedStyle(firstStripe).backgroundColor
						: '',
					selectionBg: root
						? getComputedStyle(root)
								.getPropertyValue('--ilamy-selection-background')
								.trim()
						: '',
					selectionBorder: root
						? getComputedStyle(root)
								.getPropertyValue('--ilamy-selection-border')
								.trim()
						: '',
				}
			})

		for (const css of ['plain', 'tailwind', 'stylex'] as const) {
			await page.getByTestId(`css-${css}`).click()
			const m = await readMonthBarVisuals()
			expect(m.normalRadius, `${css} normalRadius`).toBeGreaterThan(0)
			expect(m.normalContentRadius, `${css} normalContentRadius`).toBeCloseTo(
				m.normalRadius,
				1
			)
			expect(m.truncEndLeftRadius, `${css} truncEndLeftRadius`).toBeGreaterThan(
				0
			)
			expect(m.truncEndRightRadius, `${css} truncEndRightRadius`).toBe(0)
			expect(
				m.truncEndContentLeftRadius,
				`${css} truncEndContentLeftRadius`
			).toBeCloseTo(m.truncEndLeftRadius, 1)
			expect(
				m.truncEndContentRightRadius,
				`${css} truncEndContentRightRadius`
			).toBe(0)
			expect(m.stripeCount, `${css} stripeCount`).toBeGreaterThan(0)
			expect(m.firstStripeBg, `${css} stripe bg`).not.toBe('rgba(0, 0, 0, 0)')
			expect(m.selectionBg, `${css} selectionBg`).not.toBe('')
			expect(m.selectionBorder, `${css} selectionBorder`).not.toBe('')
		}

		// Unstyled keeps continuation stripes transparent when no slotProps are given
		await page.getByTestId('css-unstyled').click()
		const unstyledMetrics = await readMonthBarVisuals()
		expect(unstyledMetrics.stripeCount).toBeGreaterThan(0)
		expect(unstyledMetrics.firstStripeBg).toBe('rgba(0, 0, 0, 0)')

		// All frameworks receive identical Tailwind styling parity
		await page.getByTestId('css-tailwind').click()
		const reactTw = await readMonthBarVisuals()
		for (const fw of ['vue', 'svelte', 'solid', 'angular'] as const) {
			await page.getByTestId(`framework-${fw}`).click()
			await expect(
				page
					.getByTestId(`framework-stage-${fw}`)
					.locator('[data-ilamy-slot="event-bar"]')
					.first()
			).toBeVisible()
			const fwTw = await readMonthBarVisuals()
			expect(fwTw.normalRadius, `${fw} normalRadius`).toBeCloseTo(
				reactTw.normalRadius,
				1
			)
			expect(fwTw.normalContentRadius, `${fw} contentRadius`).toBeCloseTo(
				reactTw.normalContentRadius,
				1
			)
			expect(fwTw.stripeCount, `${fw} stripeCount`).toBe(reactTw.stripeCount)
			expect(fwTw.firstStripeBg, `${fw} stripeBg`).toBe(reactTw.firstStripeBg)
		}

		// Week view today column header uses primary color instead of muted in both Plain CSS and Tailwind
		await page.getByTestId('framework-react').click()
		await expect(
			page
				.getByTestId('ilamy-calendar')
				.locator('[data-ilamy-slot="event-bar"]')
				.first()
		).toBeVisible()
		await page.getByTestId('view-btn-week').click()
		await expect(page.getByTestId('dom-week-view')).toBeVisible()

		const readWeekTodayColors = () =>
			page.evaluate(() => {
				const todayHeader = document.querySelector<HTMLElement>(
					'[data-ilamy-part="time-col-header"][data-today="true"]'
				)
				const otherHeader = document.querySelector<HTMLElement>(
					'[data-ilamy-part="time-col-header"]:not([data-today="true"])'
				)
				return {
					todayColor: todayHeader ? getComputedStyle(todayHeader).color : '',
					otherColor: otherHeader ? getComputedStyle(otherHeader).color : '',
				}
			})

		await page.getByTestId('css-plain').click()
		const plainWeekColors = await readWeekTodayColors()
		expect(plainWeekColors.todayColor).not.toBe('')
		expect(plainWeekColors.todayColor).not.toBe(plainWeekColors.otherColor)

		await page.getByTestId('css-tailwind').click()
		const twWeekColors = await readWeekTodayColors()
		expect(twWeekColors.todayColor).toBe(plainWeekColors.todayColor)
		expect(twWeekColors.todayColor).not.toBe(twWeekColors.otherColor)
	})
})
