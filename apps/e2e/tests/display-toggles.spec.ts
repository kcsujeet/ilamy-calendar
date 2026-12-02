import { expect, type Page, test } from '@playwright/test'
import { gotoScenario } from './support/harness'
import { MonthGrid, TimeGrid } from './support/pages'

/*
 * Settings that show or hide a part of the grid: the all-day row, the now
 * line, and week numbers. Each default reproduces what the calendar drew before
 * the setting existed, so the "unset" cases pin that nothing moved.
 *
 * The clock is pinned to Wednesday 12 March 2025 09:00 UTC, so the week of
 * 9 March is on screen and the now line sits on the 9 AM row.
 */
test.describe('allDaySlot', () => {
	test('is on by default: the all-day row holds the all-day events', async ({
		page,
	}) => {
		await gotoScenario(page, { scenario: 'all-day-events', view: 'week' })
		const grid = new TimeGrid(page)

		await expect(grid.allDayRow).toHaveCount(1)
		await expect(grid.allDayRow.getByText('Public holiday')).toBeVisible()
	})

	test('false removes the row and shows no all-day event in the time grid', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'all-day-events',
			view: 'week',
			settings: { allDaySlot: 'false' },
		})
		const grid = new TimeGrid(page)

		await expect(grid.allDayRow).toHaveCount(0)
		await expect(page.getByText('Public holiday')).toHaveCount(0)
		await expect(page.getByText('Off-site')).toHaveCount(0)
	})

	test('false removes the row in a vertical resource week too', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'vertical',
			settings: { allDaySlot: 'false' },
		})

		await expect(new TimeGrid(page).allDayRow).toHaveCount(0)
	})
})

test.describe('nowIndicator', () => {
	test('is off by default (D3)', async ({ page }) => {
		await gotoScenario(page, { scenario: 'basic', view: 'week' })

		await expect(page.getByTestId('current-time-indicator')).toHaveCount(0)
	})

	test('true shows the now line', async ({ page }) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			settings: { nowIndicator: 'true' },
		})

		await expect(page.getByTestId('current-time-indicator')).toHaveCount(1)
	})
})

test.describe('weekNumbers', () => {
	test('week view shows the week number by default', async ({ page }) => {
		await gotoScenario(page, { scenario: 'basic', view: 'week' })

		await expect(page.getByTestId('week-number')).toHaveText('11')
	})

	test('false hides it in week view', async ({ page }) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			settings: { weekNumbers: 'false' },
		})

		await expect(page.getByTestId('week-number')).toHaveCount(0)
		await expect(
			page.getByTestId('week-view-header').getByText('Week', { exact: true })
		).toHaveCount(0)
	})

	test('month view shows none by default', async ({ page }) => {
		await gotoScenario(page, { scenario: 'basic', view: 'month' })

		await expect(new MonthGrid(page).weekNumbers).toHaveCount(0)
	})

	test('true shows one number per month row, from the first day of the row', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'month',
			settings: { weekNumbers: 'true' },
		})

		await expect(new MonthGrid(page).weekNumbers).toHaveText([
			'9',
			'10',
			'11',
			'12',
			'13',
			'14',
		])
	})

	test('weekNumberCalculation=ISO counts ISO weeks (rows start on Sunday, so each shows the ISO week of that Sunday)', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'month',
			settings: { weekNumbers: 'true', weekNumberCalculation: 'ISO' },
		})

		await expect(new MonthGrid(page).weekNumbers).toHaveText([
			'8',
			'9',
			'10',
			'11',
			'12',
			'13',
		])
	})
})

test.describe('scrollTime minutes', () => {
	// FullCalendar scrolls to the exact minute: a fraction of the way through
	// the hour (TimeGridLayout.tsx:285-296 at v7.1.1). 08:30 therefore lands
	// halfway down the 8 AM row, not on its top edge.
	const TOLERANCE_PX = 1

	const measureScroll = (
		page: Page,
		gridTestId: string,
		axis: 'vertical' | 'horizontal',
		hour = '08'
	) =>
		page.evaluate(
			({ gridTestId, axis, hour }) => {
				const viewport = document.querySelector(`[data-testid="${gridTestId}"]`)
				const first = viewport?.querySelector('[data-hour]')
				const eight = viewport?.querySelector(`[data-hour="${hour}"]`)
				if (!viewport || !first || !eight) {
					throw new Error('missing hour rows')
				}
				const firstRect = first.getBoundingClientRect()
				const eightRect = eight.getBoundingClientRect()
				const isVertical = axis === 'vertical'
				const distance = isVertical
					? eightRect.top - firstRect.top
					: eightRect.left - firstRect.left
				const extent = isVertical ? eightRect.height : eightRect.width
				return {
					scrolled: isVertical ? viewport.scrollTop : viewport.scrollLeft,
					rowStart: distance,
					rowMiddle: distance + extent / 2,
				}
			},
			{ gridTestId, axis, hour }
		)

	test('week time grid lands halfway into the 8 AM row', async ({ page }) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			settings: { scrollTime: '08:30', height: '500px' },
		})

		const { scrolled, rowStart, rowMiddle } = await measureScroll(
			page,
			'dom-week-view',
			'vertical'
		)

		expect(scrolled).toBeGreaterThan(rowStart + TOLERANCE_PX)
		expect(Math.abs(scrolled - rowMiddle)).toBeLessThanOrEqual(TOLERANCE_PX)
	})

	test('resource day timeline lands halfway into the 8 AM column', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'day',
			orientation: 'horizontal',
			settings: { scrollTime: '08:30', height: '500px' },
		})

		const { scrolled, rowStart, rowMiddle } = await measureScroll(
			page,
			'dom-resource-hourly-grid',
			'horizontal'
		)

		expect(scrolled).toBeGreaterThan(rowStart + TOLERANCE_PX)
		expect(Math.abs(scrolled - rowMiddle)).toBeLessThanOrEqual(TOLERANCE_PX)
	})

	test('week time grid opens at 12 AM (top) when neither scrollTime nor scrollToNow is set', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			settings: { height: '500px' },
		})

		const scrollTop = await page.evaluate(
			() =>
				document.querySelector('[data-testid="dom-week-view"]')?.scrollTop ?? -1
		)
		expect(scrollTop).toBe(0)
	})

	test('resource day timeline opens at 12 AM (start) when neither scrollTime nor scrollToNow is set', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'seed-resources',
			view: 'day',
			orientation: 'horizontal',
			settings: { height: '500px' },
		})

		const scrollLeft = await page.evaluate(
			() =>
				document.querySelector('[data-testid="dom-resource-hourly-grid"]')
					?.scrollLeft ?? -1
		)
		expect(scrollLeft).toBe(0)
	})

	test('scrollToNow lands at the start of the 2 PM row at 14:30', async ({
		page,
	}) => {
		// The clock is pinned at 09:00 UTC, which is 14:30 in Kolkata.
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			timezone: 'Asia/Kolkata',
			settings: { scrollToNow: 'true', height: '500px' },
		})

		const { scrolled, rowStart } = await measureScroll(
			page,
			'dom-week-view',
			'vertical',
			'14'
		)

		expect(Math.abs(scrolled - rowStart)).toBeLessThanOrEqual(TOLERANCE_PX)
	})

	test('scrollToNow lands at the start of the 9 AM column in horizontal resource day timeline at 09:30', async ({
		page,
	}) => {
		// Use 09:30 so the target offset fits well before horizontal maxScrollLeft on a 1280px viewport.
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'day',
			orientation: 'horizontal',
			now: '2025-03-12T09:30:00.000Z',
			settings: { scrollToNow: 'true', height: '500px' },
		})

		const { scrolled, rowStart } = await measureScroll(
			page,
			'dom-resource-hourly-grid',
			'horizontal',
			'09'
		)

		expect(Math.abs(scrolled - rowStart)).toBeLessThanOrEqual(TOLERANCE_PX)
	})

	test('scrollToNow lands at the start of the 2 PM row with slotDuration=15 at 14:40', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			now: '2025-03-12T14:40:00.000Z',
			settings: { scrollToNow: 'true', slotDuration: 15, height: '500px' },
		})

		const { scrolled, rowStart } = await measureScroll(
			page,
			'dom-week-view',
			'vertical',
			'14'
		)

		expect(Math.abs(scrolled - rowStart)).toBeLessThanOrEqual(TOLERANCE_PX)
	})
})

/*
 * The number belongs to the week drawn, counted from its first drawn day like a
 * month row (FullCalendar TimeGridWeekNumber.tsx:44-50 numbers
 * renderRange.start), so the day that is current inside the week changes nothing.
 */
test.describe('the week view numbers the week drawn', () => {
	const weekNumberOn = async (
		page: Page,
		date: string,
		settings: Record<string, string>
	) => {
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'week',
			date: `${date}T12:00:00.000Z`,
			settings: { weekNumbers: 'true', ...settings },
		})
		return (await page.getByTestId('week-number').innerText()).trim()
	}

	test('ISO, Sunday first: Sun 9 - Sat 15 March reads the month row number, whichever day is current', async ({
		page,
	}) => {
		const settings = { weekNumberCalculation: 'ISO', firstDayOfWeek: 'sunday' }
		const shown = []
		for (const date of ['2025-03-09', '2025-03-12', '2025-03-15']) {
			shown.push(await weekNumberOn(page, date, settings))
		}

		// The month rows above show ISO 10 for the row starting Sunday 9 March.
		expect(shown).toEqual(['10', '10', '10'])
	})

	test('ISO, Sunday first, at the year end: 27 Dec 2026 - 2 Jan 2027 is week 52, as its month row', async ({
		page,
	}) => {
		const settings = { weekNumberCalculation: 'ISO', firstDayOfWeek: 'sunday' }
		const inWeekView = await weekNumberOn(page, '2027-01-01', settings)
		await gotoScenario(page, {
			scenario: 'basic',
			view: 'month',
			date: '2026-12-31T12:00:00.000Z',
			settings: { weekNumbers: 'true', ...settings },
		})
		const monthRows = await new MonthGrid(page).weekNumbers.allTextContents()

		expect(inWeekView).toBe('52')
		expect(monthRows.map((text) => text.trim())).toContain(inWeekView)
	})

	test('local, Monday first: a Sunday current date reads the same number as the Wednesday', async ({
		page,
	}) => {
		const settings = {
			weekNumberCalculation: 'local',
			firstDayOfWeek: 'monday',
		}
		const onWednesday = await weekNumberOn(page, '2025-03-05', settings)
		const onSunday = await weekNumberOn(page, '2025-03-09', settings)

		expect(onSunday).toBe(onWednesday)
	})
})

/*
 * 'local' week numbers come from dayjs `week()`, which read a zone whose offset
 * is 0 in winter (London) an hour short after the spring change, so the rows
 * from April on were a week early. They are US weeks here: Sunday start, week 1
 * holds 1 January (29 Dec 2024 to 4 Jan 2025), so Sunday 30 March 2025 is
 * week 14. The rows are the same with the zone on the prop and with none.
 */
test.describe('local week numbers of a London calendar', () => {
	const monthRows = [
		['2025-04-15T12:00:00.000Z', ['14', '15', '16', '17', '18', '19']],
		['2025-10-15T12:00:00.000Z', ['40', '41', '42', '43', '44', '45']],
	] as const

	const setups = [
		{ browserZone: 'UTC', timezone: 'Europe/London' },
		{ browserZone: 'Europe/London', timezone: 'Europe/London' },
		{ browserZone: 'Europe/London', timezone: 'none' },
	]

	for (const { browserZone, timezone } of setups) {
		test.describe(`browser ${browserZone}, timezone ${timezone}`, () => {
			test.use({ timezoneId: browserZone })

			for (const [date, expected] of monthRows) {
				test(`numbers the rows of ${date.slice(0, 7)}`, async ({ page }) => {
					await gotoScenario(page, {
						scenario: 'basic',
						view: 'month',
						timezone,
						date,
						settings: { weekNumbers: 'true', weekNumberCalculation: 'local' },
					})
					await expect(new MonthGrid(page).weekNumbers).toHaveText([
						...expected,
					])
				})
			}
		})
	}
})

test.describe('weekNumbers in the daily resource week', () => {
	test('shows the week number once, in the resource header', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'vertical',
			settings: { granularity: 'daily' },
		})

		await expect(page.getByTestId('week-number')).toHaveText('11')
	})

	test('false hides the number and the Week label', async ({ page }) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'vertical',
			settings: { granularity: 'daily', weekNumbers: 'false' },
		})

		await expect(page.getByTestId('week-number')).toHaveCount(0)
		await expect(
			page
				.locator('[data-ilamy-slot="grid-header"]')
				.getByText('Week', { exact: true })
		).toHaveCount(0)
	})
})

/*
 * The week number fades in again on navigation, like the day numbers beside it.
 * `AnimatedSection` replays its animation by remounting on a new key, so the
 * check is that the element is replaced by an animated one, not a race against
 * the 500ms fade.
 */
test.describe('the week number animates on navigation', () => {
	const cases = [
		{ name: 'week view', orientation: undefined, granularity: undefined },
		{
			name: 'resource week, vertical hourly',
			orientation: 'vertical' as const,
			granularity: 'hourly',
		},
		{
			name: 'resource week, vertical daily',
			orientation: 'vertical' as const,
			granularity: 'daily',
		},
	]

	for (const { name, orientation, granularity } of cases) {
		test(`${name}: a new, animated number replaces the old one`, async ({
			page,
		}) => {
			await gotoScenario(page, {
				scenario: orientation ? 'resources' : 'basic',
				view: 'week',
				orientation,
				settings: granularity ? { granularity } : {},
			})
			const before = await page.getByTestId('week-number').elementHandle()
			await page.getByLabel('Next').click()

			await expect(page.getByTestId('week-number')).toHaveText('12')
			expect(await before?.evaluate((node) => node.isConnected)).toBe(false)
			await expect(page.getByTestId('week-number')).toHaveClass(/animate-in/)
		})
	}
})
