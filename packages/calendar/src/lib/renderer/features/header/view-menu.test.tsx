/** @jsxImportSource preact */
import { describe, expect, it, mock } from 'bun:test'
import { render } from 'preact'
import { act } from 'preact/test-utils'
import type { CalendarOwnerState, CalendarView } from '../../../../index'
import { ViewMenu } from './view-menu'

const ownerState: CalendarOwnerState = {
	view: 'week',
	currentDate: '2026-12-18T00:00:00Z',
	timezone: 'UTC',
	locale: 'en-US',
	unstyled: false,
	hasResourceAxis: false,
	orientation: 'horizontal',
}

const LABELS: Record<string, string> = {
	day: 'Day',
	week: 'Week',
	month: 'Month',
	year: 'Year',
	agenda: 'Agenda',
	custom: 'Custom',
}

describe('ViewMenu', () => {
	it('renders per-view icons and CheckIcon on the active item, handles selection and dismissal', () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		const onSelectView = mock(() => {})
		const views: CalendarView[] = ['day', 'week', 'month', 'year', 'agenda']

		act(() => {
			render(
				<ViewMenu
					activeView="week"
					getViewLabel={(v) => LABELS[v] ?? v}
					onSelectView={onSelectView}
					ownerState={ownerState}
					views={views}
				/>,
				container
			)
		})

		const trigger = container.querySelector(
			'[data-testid="view-menu-btn"]'
		) as HTMLButtonElement
		expect(trigger).not.toBeNull()
		// Active view icon + trailing chevron
		expect(trigger.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2)
		expect(trigger.textContent?.trim()).toBe('Week')

		// Open dropdown
		act(() => {
			trigger.click()
		})
		const dropdown = container.querySelector(
			'[data-ilamy-part="view-menu-dropdown"]'
		)
		expect(dropdown).not.toBeNull()

		for (const view of views) {
			const item = dropdown?.querySelector(
				`[data-testid="view-menu-item-${view}"]`
			) as HTMLButtonElement
			expect(item).not.toBeNull()
			const svgs = item.querySelectorAll('svg[aria-hidden="true"]')
			expect(svgs).toHaveLength(view === 'week' ? 2 : 1)
			expect(item.textContent?.trim()).toBe(LABELS[view])
		}

		// Selecting another view invokes callback and closes dropdown
		const monthItem = dropdown?.querySelector(
			'[data-testid="view-menu-item-month"]'
		) as HTMLButtonElement
		act(() => {
			monthItem.click()
		})
		expect(onSelectView).toHaveBeenCalledWith('month')
		expect(
			container.querySelector('[data-ilamy-part="view-menu-dropdown"]')
		).toBeNull()

		// Reopen and close with Escape
		act(() => {
			trigger.click()
		})
		expect(
			container.querySelector('[data-ilamy-part="view-menu-dropdown"]')
		).not.toBeNull()
		act(() => {
			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
		})
		expect(
			container.querySelector('[data-ilamy-part="view-menu-dropdown"]')
		).toBeNull()

		// Reopen and close with outside pointerdown
		act(() => {
			trigger.click()
		})
		act(() => {
			document.body.dispatchEvent(
				new PointerEvent('pointerdown', { bubbles: true })
			)
		})
		expect(
			container.querySelector('[data-ilamy-part="view-menu-dropdown"]')
		).toBeNull()

		render(null, container)
		container.remove()
	})

	it('renders unknown custom views gracefully without an icon', () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		const onSelectView = mock(() => {})

		act(() => {
			render(
				<ViewMenu
					activeView="custom"
					getViewLabel={(v) => LABELS[v] ?? v}
					onSelectView={onSelectView}
					ownerState={ownerState}
					views={['custom']}
				/>,
				container
			)
		})

		const trigger = container.querySelector(
			'[data-testid="view-menu-btn"]'
		) as HTMLButtonElement
		// Only the trailing chevron (no view icon)
		expect(trigger.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1)
		act(() => {
			trigger.click()
		})
		const item = container.querySelector(
			'[data-testid="view-menu-item-custom"]'
		) as HTMLButtonElement
		// Only CheckIcon on active custom view
		expect(item.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1)
		expect(item.textContent?.trim()).toBe('Custom')

		render(null, container)
		container.remove()
	})
})
