/** @jsxImportSource preact */
import { describe, expect, it, mock } from 'bun:test'
import { act } from 'preact/test-utils'
import { render } from 'preact'
import type {
	CalendarOwnerState,
	CalendarPlugin,
	PluginToolbarContext,
} from '@/'
import { SLOT_TOOLBAR } from '@/constants/plugin.constants'
import { HeaderOverflowMenu } from './header-overflow-menu'

const ownerState: CalendarOwnerState = {
	view: 'month',
	currentDate: '2026-12-18T00:00:00Z',
	timezone: 'UTC',
	locale: 'en-US',
	unstyled: false,
	hasResourceAxis: false,
	orientation: 'horizontal',
}

const makeToolbarContext = (): PluginToolbarContext => ({
	placement: 'mobile',
	events: [],
	resources: [],
	currentDate: '2026-12-18T00:00:00Z',
	view: 'month',
	timezone: 'UTC',
	locale: 'en-US',
	t: (key) => key,
	collect: () => [],
	ownerState,
})

describe('HeaderOverflowMenu', () => {
	it('opens on click, triggers Today and closes, mounts SLOT_TOOLBAR plugins, and closes on Escape or outside click', () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		const onToday = mock(() => {})
		const onExport = mock(() => {})

		const testPlugin: CalendarPlugin = {
			name: 'test-export',
			mountSlot: (slotName, host) => {
				if (slotName !== SLOT_TOOLBAR) return null
				const btn = document.createElement('button')
				btn.type = 'button'
				btn.textContent = 'Export'
				btn.dataset.testid = 'plugin-export-btn'
				btn.addEventListener('click', onExport)
				host.appendChild(btn)
				return {
					update: () => {},
					destroy: () => btn.remove(),
				}
			},
		}

		act(() => {
			render(
				<HeaderOverflowMenu
					onToday={onToday}
					ownerState={ownerState}
					plugins={[testPlugin]}
					todayLabel="Today"
					toolbarContext={makeToolbarContext()}
				/>,
				container
			)
		})

		const trigger = container.querySelector(
			'[data-testid="header-overflow-btn"]'
		) as HTMLButtonElement
		expect(trigger).not.toBeNull()
		expect(
			container.querySelector('[data-ilamy-part="overflow-menu-dropdown"]')
		).toBeNull()

		// Open menu -> shows Today & mounts SLOT_TOOLBAR plugin
		act(() => {
			trigger.click()
		})
		const dropdown = container.querySelector(
			'[data-ilamy-part="overflow-menu-dropdown"]'
		)
		expect(dropdown).not.toBeNull()
		const exportBtn = dropdown?.querySelector(
			'[data-testid="plugin-export-btn"]'
		) as HTMLButtonElement
		expect(exportBtn).not.toBeNull()

		act(() => {
			exportBtn.click()
		})
		expect(onExport).toHaveBeenCalledTimes(1)

		// Clicking Today renders a decorative icon and label, invokes callback, and closes dropdown
		const todayBtn = dropdown?.querySelector(
			'[data-testid="overflow-today-btn"]'
		) as HTMLButtonElement
		expect(todayBtn.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
		expect(todayBtn.textContent?.trim()).toBe('Today')
		act(() => {
			todayBtn.click()
		})
		expect(onToday).toHaveBeenCalledTimes(1)
		expect(
			container.querySelector('[data-ilamy-part="overflow-menu-dropdown"]')
		).toBeNull()

		// Reopen and close with Escape
		act(() => {
			trigger.click()
		})
		expect(
			container.querySelector('[data-ilamy-part="overflow-menu-dropdown"]')
		).not.toBeNull()
		act(() => {
			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
		})
		expect(
			container.querySelector('[data-ilamy-part="overflow-menu-dropdown"]')
		).toBeNull()

		// Reopen and close with outside pointerdown
		act(() => {
			trigger.click()
		})
		expect(
			container.querySelector('[data-ilamy-part="overflow-menu-dropdown"]')
		).not.toBeNull()
		act(() => {
			document.body.dispatchEvent(
				new PointerEvent('pointerdown', { bubbles: true })
			)
		})
		expect(
			container.querySelector('[data-ilamy-part="overflow-menu-dropdown"]')
		).toBeNull()

		render(null, container)
		container.remove()
	})
})
