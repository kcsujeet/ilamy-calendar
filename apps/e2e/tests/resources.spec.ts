import { expect, type Locator, type Page, test } from '@playwright/test'
import { formDialog, pickTime, saveForm, timeShown } from './support/event-form'
import {
	gotoScenario,
	releasePointer,
	setSettings,
	settleAnimations,
} from './support/harness'
import { CalendarPage, TimeGrid } from './support/pages'

const lane = (resourceId: string, startISO: string) =>
	`[data-resource-id="${resourceId}"][data-start="${startISO}"]`

test.describe('horizontal row packing', () => {
	const bar = (page: Page, id: string) =>
		page.getByTestId(`calendar-event-${id}`)
	const row = (page: Page, resourceId = 'r1') =>
		page.locator(
			`[data-ilamy-part="res-h-row"][data-resource-id="${resourceId}"]`
		)
	const boundsOf = async (element: Locator) => {
		const bounds = await element.boundingBox()
		if (!bounds) throw new Error('Element has no geometry')
		return bounds
	}
	const rowDifference = async (
		page: Page,
		firstId: string,
		secondId: string
	) => {
		const first = await boundsOf(bar(page, firstId))
		const second = await boundsOf(bar(page, secondId))
		return second.y - first.y
	}
	const expectFitsRow = async (page: Page, id: string, resourceId = 'r1') => {
		const event = await boundsOf(bar(page, id))
		const resource = await boundsOf(row(page, resourceId))
		expect(event.y).toBeGreaterThanOrEqual(resource.y)
		expect(event.y + event.height).toBeLessThanOrEqual(
			resource.y + resource.height
		)
	}
	const packingEvent = (
		id: string,
		start: string,
		end: string,
		resourceId = 'r1'
	) => ({
		id,
		title: id,
		start: `2025-03-12T${start}:00.000Z`,
		end: `2025-03-12T${end}:00.000Z`,
		resourceId,
	})

	const countEvent = (id: string, start: string, end: string) => ({
		id: `counts-${id}`,
		title: `Counts ${id}`,
		start,
		end,
		resourceId: 'r1',
	})

	for (const [view, firstEnd, nextStart, expectedOffset] of [
		['day', '09:01', '09:23', 25],
		['day', '09:01', '09:24', 0],
		['week', '09:01', '09:01', 25],
	] as const) {
		test(`${view}: minimum bar footprint before ${nextStart} determines the row`, async ({
			page,
		}) => {
			const events = [
				packingEvent('minimum-a', '09:00', firstEnd),
				packingEvent('minimum-b', nextStart, '10:00'),
				packingEvent('minimum-independent', '09:00', '09:01', 'r2'),
			]
			const seed = JSON.stringify(events)
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view,
				orientation: 'horizontal',
				plugins: ['recurrence', 'agenda', 'interaction'],
				settings: {
					dragToCreate: 'true',
					seed,
					granularity: 'hourly',
					dayMaxEvents: 3,
					height: '600px',
					scrollToNow: 'true',
				},
			})
			await settleAnimations(page)
			const offset = await rowDifference(page, 'minimum-a', 'minimum-b')
			expect(offset).toBe(expectedOffset)
			const first = bar(page, 'minimum-a')
			const firstBox = await boundsOf(first)
			const width = await first.evaluate((element) => {
				const parent = element.parentElement
				if (!parent) throw new Error('Event layer missing')
				return (parent.getBoundingClientRect().width / 24) * 0.4 - 4
			})
			expect(firstBox.width).toBeCloseTo(width, 1)
			const independent = await boundsOf(bar(page, 'minimum-independent'))
			const resource = await boundsOf(row(page, 'r2'))
			expect(independent.y - resource.y).toBe(1)
			await expectFitsRow(page, 'minimum-b')
			const calendar = new CalendarPage(page)
			const stored = await calendar.eventNamed('minimum-a')
			const expectedEnd = `2025-03-12T${firstEnd}:00.000Z`
			expect(stored.end).toBe(expectedEnd)
			await expect(first).toHaveCSS('min-width', '0px')
			if (view === 'day') {
				await page.setViewportSize({ width: 390, height: 844 })
				await first.scrollIntoViewIfNeeded()
				await settleAnimations(page)
				const mobileOffset = await rowDifference(page, 'minimum-a', 'minimum-b')
				expect(mobileOffset).toBe(expectedOffset)
			}
		})
	}

	for (const withHidden of [false, true]) {
		test(`minimum bar spill reserves height and preserves overflow (hidden=${withHidden})`, async ({
			page,
		}) => {
			const events = [
				packingEvent('minimum-blocker', '09:00', '10:00'),
				packingEvent('minimum-short', '09:50', '09:51'),
			]
			if (withHidden) {
				events.push(
					packingEvent('minimum-next', '10:00', '11:00'),
					packingEvent('minimum-hidden', '10:01', '11:00')
				)
			}
			const seed = JSON.stringify(events)
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view: 'day',
				orientation: 'horizontal',
				settings: { seed, dayMaxEvents: 2, eventHeight: 48, height: '200px' },
			})
			await settleAnimations(page)
			const cell = row(page).getByTestId(
				'dom-resource-hour-slot-r1-2025-03-12-10'
			)
			const placeholders = cell
				.getByTestId('grid-cell-content')
				.locator(':scope > [data-ilamy-part="cell-placeholder"]')
			await expect(placeholders).toHaveCount(2)
			await expectFitsRow(page, 'minimum-short')
			const more = cell.getByRole('button', { name: '+1 more', exact: true })
			if (withHidden) {
				await more.click()
				const dialog = page.getByRole('dialog')
				await expect(dialog.getByText('minimum-next')).toBeVisible()
				await expect(dialog.getByText('minimum-hidden')).toBeVisible()
				await expect(dialog.getByText('minimum-short')).toHaveCount(0)
			} else {
				await expect(more).toHaveCount(0)
			}
		})
	}

	test('minimum bar clips to the visible right edge', async ({ page }) => {
		const seed = JSON.stringify([
			packingEvent('minimum-edge', '11:59', '12:00'),
		])
		await gotoScenario(page, {
			scenario: 'horizontal-packing',
			view: 'day',
			orientation: 'horizontal',
			settings: { seed, slotMinTime: '09:00', slotMaxTime: '12:00' },
		})
		await settleAnimations(page)
		const target = bar(page, 'minimum-edge')
		const width = Number(await target.getAttribute('data-width'))
		const left = Number(await target.getAttribute('data-left'))
		expect(width).toBeCloseTo(100 / 180, 8)
		expect(left + width).toBeCloseTo(100, 8)
		const bounds = await boundsOf(target)
		const layerRight = await target.evaluate((element) => {
			const parent = element.parentElement
			if (!parent) throw new Error('Event layer missing')
			return parent.getBoundingClientRect().right
		})
		expect(bounds.x + bounds.width).toBeCloseTo(layerRight - 3, 1)
		await expect(target).toHaveCSS('min-width', '0px')
	})

	for (const interaction of ['edit', 'move', 'resize'] as const) {
		test(`minimum bar supports pointer ${interaction} with actual event times`, async ({
			page,
		}) => {
			const seed = JSON.stringify([
				packingEvent('minimum-short', '09:00', '09:01'),
				packingEvent('minimum-next', '09:01', '10:00'),
			])
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view: 'day',
				orientation: 'horizontal',
				plugins: ['interaction'],
				settings: { seed, snapDuration: 15 },
			})
			await settleAnimations(page)
			const calendar = new CalendarPage(page)
			const eventBar = bar(page, 'minimum-short')
			const target =
				interaction === 'resize'
					? eventBar.locator('[data-resize-handle="end"]')
					: eventBar
			await target.scrollIntoViewIfNeeded()
			await settleAnimations(page)
			const bounds = await boundsOf(target)
			const point = {
				x: bounds.x + bounds.width / 2,
				y: bounds.y + bounds.height / 2,
			}
			const isTargetUnderPointer = await target.evaluate(
				(element, position) =>
					element.contains(document.elementFromPoint(position.x, position.y)),
				point
			)
			expect(isTargetUnderPointer).toBe(true)
			await page.mouse.move(point.x, point.y, { steps: 8 })
			if (interaction === 'edit') {
				await page.mouse.click(point.x, point.y)
				const actualEnd = await timeShown(page, 'end')
				expect(actualEnd).toBe('9:01 AM')
				await pickTime(page, 'end', '9:30 AM')
				await saveForm(page)
			} else {
				const hour = interaction === 'move' ? '10' : '09'
				const cell = row(page).locator(
					`[data-start="2025-03-12T${hour}:00:00.000Z"]`
				)
				const cellBounds = await boundsOf(cell)
				const fraction = interaction === 'move' ? 0.125 : 0.7
				const destination = {
					x: cellBounds.x + cellBounds.width * fraction,
					y: cellBounds.y + cellBounds.height - 8,
				}
				const isCellUnderPointer = await cell.evaluate(
					(element, position) =>
						element.contains(document.elementFromPoint(position.x, position.y)),
					destination
				)
				expect(isCellUnderPointer).toBe(true)
				const initialBar = await boundsOf(eventBar)
				await page.mouse.down()
				await page.mouse.move(destination.x, destination.y, { steps: 12 })
				await expect(calendar.dragMirror).toHaveCount(1)
				if (interaction === 'move') {
					const preview = await boundsOf(calendar.dragMirror)
					expect(preview.width).toBeCloseTo(initialBar.width, 1)
					await expect(calendar.dragMirror).toHaveCSS('min-width', '0px')
				}
				await releasePointer(page)
			}
			await expect
				.poll(async () => (await calendar.eventChanges()).length)
				.toBe(1)
			const updated = await calendar.eventNamed('minimum-short')
			const expectedStart =
				interaction === 'move'
					? '2025-03-12T10:00:00.000Z'
					: '2025-03-12T09:00:00.000Z'
			const expectedEnds = {
				edit: '2025-03-12T09:30:00.000Z',
				move: '2025-03-12T10:01:00.000Z',
				resize: '2025-03-12T09:45:00.000Z',
			}
			expect(updated.start).toBe(expectedStart)
			expect(updated.end).toBe(expectedEnds[interaction])
			expect(updated.resourceId).toBe('r1')
			const [change] = await calendar.eventChanges()
			expect(change).toMatchObject({
				action: 'update',
				event: 'minimum-short',
				updated: ['minimum-short'],
				added: [],
				deleted: [],
			})
			await expectFitsRow(page, 'minimum-short')
		})
	}

	for (const view of ['day', 'month'] as const) {
		test(`${view}: cell counts follow placed rows and missing prefixes`, async ({
			page,
		}) => {
			const isHourAxis = view === 'day'
			const events = isHourAxis
				? [
						countEvent(
							'A',
							'2025-03-12T07:00:00.000Z',
							'2025-03-12T09:17:00.000Z'
						),
						countEvent(
							'B',
							'2025-03-12T09:16:00.000Z',
							'2025-03-12T11:00:00.000Z'
						),
					]
				: [
						countEvent(
							'A',
							'2025-03-10T00:00:00.000Z',
							'2025-03-12T00:00:00.000Z'
						),
						countEvent(
							'B',
							'2025-03-11T00:00:00.000Z',
							'2025-03-14T00:00:00.000Z'
						),
					]
			const seed = JSON.stringify(events)
			const settings = {
				seed,
				dayMaxEvents: 1,
				granularity: 'daily',
				eventHeight: 48,
			}
			await gotoScenario(page, {
				scenario: 'seed-resources',
				view,
				orientation: 'horizontal',
				settings,
			})
			await settleAnimations(page)
			const row = page.locator(
				'[data-ilamy-part="res-h-row"][data-resource-id="r1"]'
			)
			const lostCellId = isHourAxis
				? 'dom-resource-hour-slot-r1-2025-03-12-9'
				: 'day-cell-2025-03-11'
			const visibleCellId = isHourAxis
				? 'dom-resource-hour-slot-r1-2025-03-12-10'
				: 'day-cell-2025-03-12'
			const lostCell = row.getByTestId(lostCellId)
			const visibleCell = row.getByTestId(visibleCellId)
			await expect(
				lostCell.getByRole('button', { name: '+1 more', exact: true })
			).toHaveCount(1)
			await expect(
				visibleCell.getByRole('button', { name: /more/i })
			).toHaveCount(0)
			const placeholders = visibleCell
				.getByTestId('grid-cell-content')
				.locator(':scope > [data-ilamy-part="cell-placeholder"]')
			await expect(placeholders).toHaveCount(1)
			const height = await placeholders
				.first()
				.evaluate((element) => element.getBoundingClientRect().height)
			expect(height).toBe(48)
			const button = lostCell.getByRole('button', {
				name: '+1 more',
				exact: true,
			})
			await button.scrollIntoViewIfNeeded()
			const bounds = await button.boundingBox()
			if (!bounds) throw new Error('Overflow button has no geometry')
			const point = {
				x: bounds.x + bounds.width / 2,
				y: bounds.y + bounds.height / 2,
			}
			const isButtonUnderPointer = await button.evaluate(
				(element, position) =>
					element.contains(document.elementFromPoint(position.x, position.y)),
				point
			)
			expect(isButtonUnderPointer).toBe(true)
			await page.mouse.move(point.x, point.y, { steps: 8 })
			await page.mouse.click(point.x, point.y)
			const dialog = page.getByRole('dialog')
			await expect(dialog.getByText('Counts A')).toBeVisible()
			await expect(dialog.getByText('Counts B')).toBeVisible()
		})
	}

	for (const view of ['week', 'month'] as const) {
		test(`${view}: continuing events retain space for their allocated row`, async ({
			page,
		}) => {
			const events = [
				countEvent('A', '2025-03-10T00:00:00.000Z', '2025-03-12T00:00:00.000Z'),
				countEvent('B', '2025-03-10T00:00:00.000Z', '2025-03-12T00:00:00.000Z'),
				countEvent('C', '2025-03-11T00:00:00.000Z', '2025-03-14T00:00:00.000Z'),
			]
			const seed = JSON.stringify(events)
			const settings = {
				seed,
				dayMaxEvents: 3,
				granularity: 'daily',
				eventHeight: 48,
			}
			await gotoScenario(page, {
				scenario: 'seed-resources',
				view,
				orientation: 'horizontal',
				settings,
			})
			await settleAnimations(page)
			const row = page.locator(
				'[data-ilamy-part="res-h-row"][data-resource-id="r1"]'
			)
			const cell = row.getByTestId('day-cell-2025-03-12')
			const placeholders = cell
				.getByTestId('grid-cell-content')
				.locator(':scope > [data-ilamy-part="cell-placeholder"]')
			await expect(placeholders).toHaveCount(3)
			await expect(cell.getByRole('button', { name: /more/i })).toHaveCount(0)
			const bar = row.getByTestId('calendar-event-counts-C')
			const barBox = await bar.boundingBox()
			const cellBox = await cell.boundingBox()
			if (!(barBox && cellBox)) throw new Error('Event and cell need geometry')
			expect(barBox.y + barBox.height).toBeLessThanOrEqual(
				cellBox.y + cellBox.height
			)
		})
	}

	for (const [view, granularity, firstEndTime, secondStart, expectedOffset] of [
		['day', 'hourly', '09:17', '09:17', 0],
		['day', 'hourly', '09:17', '09:16', 25],
		['week', 'daily', '09:17', '09:17', 25],
	] as const) {
		test(`${view} ${granularity}: ${firstEndTime}/${secondStart} keeps the existing rows`, async ({
			page,
		}) => {
			const firstEnd = `2025-03-12T${firstEndTime}:00.000Z`
			const secondStartISO = `2025-03-12T${secondStart}:00.000Z`
			const events = [
				{
					id: 'packing-a',
					title: 'Packing A',
					start: '2025-03-12T07:00:00.000Z',
					end: firstEnd,
					resourceId: 'r1',
				},
				{
					id: 'packing-b',
					title: 'Packing B',
					start: secondStartISO,
					end: '2025-03-12T11:00:00.000Z',
					resourceId: 'r1',
				},
			]
			const seed = JSON.stringify(events)
			const settings = {
				seed,
				granularity,
				dayMaxEvents: 2,
				eventHeight: 24,
				eventSpacing: 1,
			}
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view,
				orientation: 'horizontal',
				settings,
			})
			await settleAnimations(page)

			const first = page.getByTestId('calendar-event-packing-a')
			const second = page.getByTestId('calendar-event-packing-b')
			const firstBox = await first.boundingBox()
			const secondBox = await second.boundingBox()
			if (!(firstBox && secondBox)) {
				throw new Error('Both events must have a rendered bar')
			}
			const offset = secondBox.y - firstBox.y
			expect(offset).toBeCloseTo(expectedOffset, 5)

			const calendar = new CalendarPage(page)
			const firstEvent = await calendar.eventNamed('Packing A')
			const secondEvent = await calendar.eventNamed('Packing B')
			expect(firstEvent.end).toBe(firstEnd)
			expect(secondEvent.start).toBe(secondStartISO)
			await expectFitsRow(page, 'packing-b')
			const isExactMinuteHandoff =
				view === 'day' && firstEndTime === '09:17' && secondStart === '09:17'
			if (isExactMinuteHandoff) {
				await page.setViewportSize({ width: 390, height: 844 })
				await second.scrollIntoViewIfNeeded()
				await settleAnimations(page)
				const mobileOffset = await rowDifference(page, 'packing-a', 'packing-b')
				expect(mobileOffset).toBe(0)
				await expectFitsRow(page, 'packing-b')
			}
		})
	}

	test('nested chains reuse rows and keep resources independent', async ({
		page,
	}) => {
		const events = [
			packingEvent('packing-long', '07:00', '12:00'),
			packingEvent('packing-a', '08:00', '09:17'),
			packingEvent('packing-b', '09:17', '10:00'),
			packingEvent('packing-c', '09:18', '09:45'),
			packingEvent('packing-d', '10:00', '11:00'),
			packingEvent('packing-independent', '07:00', '12:00', 'r2'),
		]
		const seed = JSON.stringify(events)
		await gotoScenario(page, {
			scenario: 'horizontal-packing',
			view: 'day',
			orientation: 'horizontal',
			settings: { seed },
		})
		await settleAnimations(page)
		for (const [id, offset] of [
			['packing-a', 25],
			['packing-b', 25],
			['packing-c', 50],
			['packing-d', 25],
		] as const) {
			const actualOffset = await rowDifference(page, 'packing-long', id)
			expect(actualOffset).toBe(offset)
			await expectFitsRow(page, id)
		}
		const independent = await boundsOf(bar(page, 'packing-independent'))
		const resource = await boundsOf(row(page, 'r2'))
		expect(independent.y - resource.y).toBe(1)
		await expectFitsRow(page, 'packing-independent', 'r2')
	})

	for (const hidden of [false, true]) {
		test(`same-hour handoffs reserve one row and count only real overflow (hidden=${hidden})`, async ({
			page,
		}) => {
			const events = [
				packingEvent('packing-a', '09:01', '09:25'),
				packingEvent('packing-b', '09:25', '09:59'),
			]
			if (hidden) events.push(packingEvent('packing-hidden', '09:26', '09:45'))
			const seed = JSON.stringify(events)
			const settings = {
				seed,
				dayMaxEvents: 1,
				eventHeight: 48,
				height: '200px',
			}
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view: 'day',
				orientation: 'horizontal',
				settings,
			})
			await settleAnimations(page)
			const offset = await rowDifference(page, 'packing-a', 'packing-b')
			expect(offset).toBe(0)
			const content = row(page)
				.getByTestId('dom-resource-hour-slot-r1-2025-03-12-9')
				.getByTestId('grid-cell-content')
			const placeholders = content.locator(
				':scope > [data-ilamy-part="cell-placeholder"]'
			)
			await expect(placeholders).toHaveCount(1)
			const placeholder = await boundsOf(placeholders.first())
			expect(placeholder.height).toBe(48)
			if (hidden) {
				await expect(bar(page, 'packing-hidden')).toHaveCount(0)
				const more = row(page).getByRole('button', {
					name: '+1 more',
					exact: true,
				})
				await more.click()
				await expect(
					page.getByRole('dialog').getByText('packing-hidden')
				).toBeVisible()
			} else {
				await expect(
					row(page).getByRole('button', { name: /more/i })
				).toHaveCount(0)
				const bounds = await boundsOf(row(page))
				expect(bounds.height).toBe(60)
			}
		})
	}

	test('reserves height for a high row after its blockers end', async ({
		page,
	}) => {
		const events = [
			packingEvent('packing-a', '07:00', '09:17'),
			packingEvent('packing-b', '07:00', '09:17'),
			packingEvent('packing-c', '08:00', '11:00'),
		]
		const seed = JSON.stringify(events)
		const settings = { seed, eventHeight: 48, height: '200px' }
		await gotoScenario(page, {
			scenario: 'horizontal-packing',
			view: 'day',
			orientation: 'horizontal',
			settings,
		})
		await settleAnimations(page)
		const offset = await rowDifference(page, 'packing-a', 'packing-c')
		expect(offset).toBe(98)
		await expectFitsRow(page, 'packing-c')
		const bounds = await boundsOf(row(page))
		expect(bounds.height).toBe(154)
	})

	for (const interaction of ['edit', 'resize'] as const) {
		test(`pointer ${interaction} publishes the new end and repacks a real overlap`, async ({
			page,
		}) => {
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view: 'day',
				orientation: 'horizontal',
				plugins: ['interaction'],
				settings: { slot: 60 },
			})
			await settleAnimations(page)
			const initialOffset = await rowDifference(page, 'packing-a', 'packing-b')
			expect(initialOffset).toBe(0)
			const target =
				interaction === 'edit'
					? bar(page, 'packing-a')
					: bar(page, 'packing-a').locator('[data-resize-handle="end"]')
			await target.scrollIntoViewIfNeeded()
			await settleAnimations(page)
			const bounds = await boundsOf(target)
			const point = {
				x: bounds.x + bounds.width / 2,
				y: bounds.y + bounds.height / 2,
			}
			const isTargetUnderPointer = await target.evaluate(
				(element, position) =>
					element.contains(document.elementFromPoint(position.x, position.y)),
				point
			)
			expect(isTargetUnderPointer).toBe(true)
			await page.mouse.move(point.x, point.y)
			if (interaction === 'edit') {
				await page.mouse.click(point.x, point.y)
				await expect(formDialog(page)).toBeVisible()
				await pickTime(page, 'end', '9:30 AM')
				await saveForm(page)
			} else {
				const cell = row(page).locator(
					'[data-start="2025-03-12T09:00:00.000Z"]'
				)
				const cellBounds = await boundsOf(cell)
				const destination = {
					x: cellBounds.x + cellBounds.width * 0.7,
					y: cellBounds.y + cellBounds.height - 8,
				}
				const isCellUnderPointer = await cell.evaluate(
					(element, position) =>
						element.contains(document.elementFromPoint(position.x, position.y)),
					destination
				)
				expect(isCellUnderPointer).toBe(true)
				await page.mouse.down()
				await page.mouse.move(destination.x, destination.y, { steps: 12 })
				await releasePointer(page)
			}
			const calendar = new CalendarPage(page)
			await expect
				.poll(async () => (await calendar.eventChanges()).length)
				.toBe(1)
			const updated = await calendar.eventNamed('Packing A')
			const expectedEnd =
				interaction === 'edit'
					? '2025-03-12T09:30:00.000Z'
					: '2025-03-12T10:00:00.000Z'
			expect(updated.start).toBe('2025-03-12T07:00:00.000Z')
			expect(updated.end).toBe(expectedEnd)
			expect(updated.resourceId).toBe('r1')
			const [change] = await calendar.eventChanges()
			expect(change).toMatchObject({
				action: 'update',
				event: 'packing-a',
				updated: ['packing-a'],
				added: [],
				deleted: [],
			})
			await expect
				.poll(() => rowDifference(page, 'packing-a', 'packing-b'))
				.toBe(25)
			await expectFitsRow(page, 'packing-b')
		})
	}

	test('switching to a day grid preserves whole-day stacking and overflow', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'horizontal-packing',
			view: 'day',
			orientation: 'horizontal',
		})
		await settleAnimations(page)
		const initialOffset = await rowDifference(page, 'packing-a', 'packing-b')
		expect(initialOffset).toBe(0)
		const calendar = new CalendarPage(page)
		await calendar.root.getByTestId('view-btn-month').click()
		await settleAnimations(page)
		const dayOffset = await rowDifference(page, 'packing-a', 'packing-b')
		expect(dayOffset).toBe(25)
		await setSettings(page, { dayMaxEvents: 1 })
		await expect(bar(page, 'packing-b')).toHaveCount(0)
		await expect(
			row(page).getByRole('button', { name: '+1 more', exact: true })
		).toHaveCount(1)
	})

	test.describe('on the day the clocks spring forward', () => {
		const NEW_YORK = 'America/New_York'
		test.use({ timezoneId: NEW_YORK })

		// 07:00Z is 03:00 in New York on 2025-03-09: the skipped 02:00 column and
		// the 03:00 column share that instant, and only the later one draws bars.
		test('overflow after the skipped hour shows one "+1 more", in the cell that draws the bar', async ({
			page,
		}) => {
			const afterTheSkip = (id: string) => ({
				id,
				title: id,
				start: '2025-03-09T07:00:00.000Z',
				end: '2025-03-09T07:45:00.000Z',
				resourceId: 'r1',
			})
			const events = [afterTheSkip('skip-shown'), afterTheSkip('skip-hidden')]
			const seed = JSON.stringify(events)
			await gotoScenario(page, {
				scenario: 'horizontal-packing',
				view: 'day',
				orientation: 'horizontal',
				timezone: NEW_YORK,
				date: '2025-03-09T12:00:00.000Z',
				settings: { seed, dayMaxEvents: 1 },
			})
			await settleAnimations(page)
			await expect(bar(page, 'skip-shown')).toBeVisible()
			await expect(bar(page, 'skip-hidden')).toHaveCount(0)
			const moreButtons = row(page).getByRole('button', {
				name: '+1 more',
				exact: true,
			})
			await expect(moreButtons).toHaveCount(1)
			const shownBar = await boundsOf(bar(page, 'skip-shown'))
			const moreButton = await boundsOf(moreButtons)
			const buttonCentre = moreButton.x + moreButton.width / 2
			const barLeftEdge = shownBar.x
			expect(buttonCentre).toBeGreaterThan(barLeftEdge)
		})
	})
})

/**
 * The bar drawn on top a few pixels inside a bar's left edge, as a pointer
 * would hit it. Overlapping bars are layered with a left offset, so the left
 * edge is where each one can always be grabbed.
 */
const topmostBarAtLeftEdge = async (page: Page, testId: string) => {
	const bar = page.getByTestId(testId).first()
	await bar.evaluate((el) =>
		el.scrollIntoView({ block: 'center', inline: 'center' })
	)
	await page.waitForTimeout(300)
	const box = await bar.boundingBox()
	if (!box) {
		throw new Error(`no box for ${testId}`)
	}
	return page.evaluate(
		({ x, y }) =>
			document
				.elementFromPoint(x, y)
				?.closest('[data-testid^="calendar-event-"]')
				?.getAttribute('data-testid'),
		{ x: box.x + 4, y: box.y + box.height / 2 }
	)
}

test.describe('vertical resource grids with whole-day rows', () => {
	for (const [view, granularity] of [
		['month', undefined],
		['week', 'daily'],
	] as const) {
		const name = granularity ? `${view} ${granularity}` : view
		test(`two same-day events in one room are both visible and grabbable (vertical ${name})`, async ({
			page,
		}) => {
			const settings: Record<string, string | number> = {
				height: '700px',
				resourceCount: 6,
			}
			if (granularity) {
				settings.granularity = granularity
			}
			await gotoScenario(page, {
				scenario: 'venue-rooms',
				view,
				orientation: 'vertical',
				settings,
			})
			await settleAnimations(page)
			// "Single A" (Room 2, 09:00-10:00) and "Two days" (Room 2, 12 March
			// 20:00 to 13 March 04:00) share Wednesday in the same room column.
			expect(await topmostBarAtLeftEdge(page, 'calendar-event-q-single')).toBe(
				'calendar-event-q-single'
			)
			expect(await topmostBarAtLeftEdge(page, 'calendar-event-q-span')).toBe(
				'calendar-event-q-span'
			)
		})
	}
})

test.describe('numeric resource ids', () => {
	for (const orientation of ['horizontal', 'vertical'] as const) {
		test(`drag-to-create in a numeric-id room stores the id as a number and draws the event (${orientation})`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 2400, height: 1000 })
			await gotoScenario(page, {
				scenario: 'numeric-resources',
				view: 'day',
				orientation,
				plugins: ['interaction'],
				settings: { height: '900px', dragToCreate: 'true' },
			})
			const calendar = new CalendarPage(page)
			await settleAnimations(page)
			const first = await page
				.locator(lane('0', '2025-03-12T17:00:00.000Z'))
				.first()
				.boundingBox()
			const last = await page
				.locator(lane('0', '2025-03-12T19:00:00.000Z'))
				.first()
				.boundingBox()
			if (!(first && last)) {
				throw new Error('the lane cells are not drawn')
			}
			const startX = first.x + first.width / 2
			const startY = first.y + first.height / 2
			await page.mouse.move(startX, startY)
			await page.mouse.down()
			for (let step = 1; step <= 8; step += 1) {
				await page.mouse.move(
					startX + ((last.x - first.x) * step) / 8,
					startY + ((last.y - first.y) * step) / 8
				)
			}
			await releasePointer(page)
			await page.getByLabel('Title').fill('Dragged')
			await page.getByRole('button', { name: /create|save|add/i }).click()
			await page.waitForTimeout(400)

			const row = await calendar.eventNamed('Dragged')
			// Resource ids are `string | number`; the lane's own id is the number 0.
			expect(row.resourceId).toBe(0)
			await expect(page.getByTestId(`calendar-event-${row.id}`)).toHaveCount(1)
		})
	}
})

test.describe('editing a cross-resource event', () => {
	test('renaming it through the form keeps its resourceIds and adds no resourceId', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'venue-rooms',
			view: 'day',
			orientation: 'horizontal',
			settings: { height: '700px' },
		})
		const calendar = new CalendarPage(page)
		await settleAnimations(page)
		await page.getByTestId('calendar-event-q-multi').nth(1).click()
		await page.getByLabel('Title').fill('Multi renamed')
		await page.getByRole('button', { name: /update|save/i }).click()
		await page.waitForTimeout(400)

		const row = await calendar.eventNamed('Multi renamed')
		expect(row.resourceIds).toEqual(['v1', 'v3', 'v28'])
		expect(row.resourceId).toBeNull()
	})

	test('dragging one lane of a resourceIds event swaps only that lane (A8)', async ({
		page,
	}) => {
		await gotoScenario(page, {
			scenario: 'venue-rooms',
			view: 'day',
			orientation: 'horizontal',
			plugins: ['interaction'],
			settings: { height: '700px' },
		})
		const calendar = new CalendarPage(page)
		await settleAnimations(page)
		const source = page.getByTestId('calendar-event-q-multi').first()
		const target = page.locator(lane('v2', '2025-03-12T13:00:00.000Z')).first()
		const srcBox = await source.boundingBox()
		const dstBox = await target.boundingBox()
		if (!(srcBox && dstBox)) {
			throw new Error('multi-resource source or target lane is not laid out')
		}
		await page.mouse.move(srcBox.x + 12, srcBox.y + srcBox.height / 2)
		await page.mouse.down()
		for (let step = 1; step <= 8; step += 1) {
			await page.mouse.move(
				srcBox.x + 12 + ((dstBox.x + 12 - (srcBox.x + 12)) * step) / 8,
				srcBox.y +
					srcBox.height / 2 +
					((dstBox.y + dstBox.height / 2 - (srcBox.y + srcBox.height / 2)) *
						step) /
						8
			)
		}
		await releasePointer(page)

		await expect
			.poll(async () => (await calendar.eventChanges()).length)
			.toBe(1)
		const row = await calendar.eventNamed('Multi')
		expect(row.resourceIds).toEqual(['v3', 'v28', 'v2'])
		expect(row.resourceId).toBeNull()
		const [change] = await calendar.eventChanges()
		expect(change.scope).toBeNull()
	})
})

/*
 * A column of the vertical resource week is ONE drop target; its slots are not
 * registered one by one (30 rooms at 15 minutes would otherwise create ~20,000
 * per-slot targets). The slot under the pointer is found from the pointer's
 * height in the column, so what this pins is that
 * the drop still lands on the exact slot and the exact room under the pointer.
 */
test.describe('dropping onto a slot of a vertical resource week', () => {
	const settings = { slot: 15, scrollTime: '08:00' }

	/** The slot of a room whose range opens at this instant. */
	const slotOf = (page: Page, resourceId: string, startISO: string) =>
		page.locator(
			`[data-ilamy-part="time-slot"][data-resource-id="${resourceId}"][data-start="${startISO}"]`
		)

	const centerOf = async (target: ReturnType<typeof slotOf>) => {
		const box = await target.boundingBox()
		if (!box) {
			throw new Error('the slot is not laid out')
		}
		return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
	}

	/** Presses the top edge of a bar and moves to `to` in steps, leaving the pointer down. */
	const dragBarTo = async (
		page: Page,
		barId: string,
		to: { x: number; y: number }
	) => {
		const box = await page.getByTestId(barId).first().boundingBox()
		if (!box) {
			throw new Error(`no box for ${barId}`)
		}
		const from = { x: box.x + box.width / 2, y: box.y + 2 }
		await page.mouse.move(from.x, from.y)
		await page.mouse.down()
		for (let step = 1; step <= 8; step += 1) {
			await page.mouse.move(
				from.x + ((to.x - from.x) * step) / 8,
				from.y + ((to.y - from.y) * step) / 8
			)
		}
	}

	test.beforeEach(async ({ page }) => {
		await gotoScenario(page, {
			scenario: 'resources',
			view: 'week',
			orientation: 'vertical',
			plugins: ['interaction'],
			settings,
		})
		await page.evaluate(() =>
			Promise.all(
				document.getAnimations().map((animation) => animation.finished)
			)
		)
	})

	test('an event dropped on a 15-minute slot of another room lands on that room and slot', async ({
		page,
	}) => {
		const grid = new TimeGrid(page)
		const target = slotOf(page, 'r2', '2025-03-12T11:15:00.000Z')

		await dragBarTo(page, 'calendar-event-res-1', await centerOf(target))
		await releasePointer(page)

		await expect.poll(async () => (await grid.eventChanges()).length).toBe(1)
		const row = await grid.eventNamed('Room A booking')
		expect([row.resourceId, row.start]).toEqual([
			'r2',
			'2025-03-12T11:15:00.000Z',
		])
	})

	// A 1px line separates the hours. Hit-testing must resolve the divider line
	// cleanly to the neighboring slot rather than returning no cell (which would
	// slot above; one that read no cell would land on today, which the pinned
	// clock makes Wednesday the 12th, so the event is one from Thursday the 13th.
	test('an event released on the line between two hours lands on the slot above it', async ({
		page,
	}) => {
		const grid = new TimeGrid(page)
		const above = await slotOf(
			page,
			'r2',
			'2025-03-13T10:45:00.000Z'
		).boundingBox()
		const below = await slotOf(
			page,
			'r2',
			'2025-03-13T11:00:00.000Z'
		).boundingBox()
		if (!(above && below)) {
			throw new Error('the slots are not laid out')
		}
		const line = {
			x: above.x + above.width / 2,
			y: (above.y + above.height + below.y) / 2,
		}

		await dragBarTo(page, 'calendar-event-res-4', line)
		await releasePointer(page)

		await expect.poll(async () => (await grid.eventChanges()).length).toBe(1)
		const row = await grid.eventNamed('Room A, later')
		expect([row.resourceId, row.start]).toEqual([
			'r2',
			'2025-03-13T10:45:00.000Z',
		])
	})

	test('tints the slots the drop covers in the room under the pointer, and no other room', async ({
		page,
	}) => {
		const grid = new TimeGrid(page)
		const target = slotOf(page, 'r2', '2025-03-12T11:15:00.000Z')

		await dragBarTo(page, 'calendar-event-res-1', await centerOf(target))

		await expect(target).toHaveAttribute('data-drop-target', 'true')
		const tintedRooms = await grid.dropTargets.evaluateAll((cells) => [
			...new Set(cells.map((cell) => cell.getAttribute('data-resource-id'))),
		])
		expect(tintedRooms).toEqual(['r2'])
		await releasePointer(page)
	})
})
