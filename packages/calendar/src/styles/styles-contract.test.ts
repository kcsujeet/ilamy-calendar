import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pkgRoot = resolve(import.meta.dir, '../..')
const baseCss = readFileSync(resolve(pkgRoot, 'dist/styles/base.css'), 'utf8')
const themeCss = readFileSync(resolve(pkgRoot, 'dist/styles/theme.css'), 'utf8')
const combinedCss = readFileSync(resolve(pkgRoot, 'dist/styles.css'), 'utf8')

describe('Layered CSS contract (@ilamy/calendar/styles.css)', () => {
	it('declares cascade layers upfront and never uses !important', () => {
		expect(
			combinedCss.startsWith(
				'@layer theme, base, ilamy.base, ilamy.theme, components, utilities;'
			)
		).toBe(true)
		expect(baseCss).toContain('@layer ilamy.base')
		expect(themeCss).toContain('@layer ilamy.theme')
		expect(combinedCss).not.toContain('!important')
	})

	it('bridges shadcn CSS variables with light/dark fallbacks and no layout-spacing tokens', () => {
		expect(baseCss).toContain('var(--background,')
		expect(baseCss).toContain('var(--foreground,')
		expect(baseCss).toContain('var(--border,')
		expect(baseCss).toContain('var(--primary,')
		expect(baseCss).toContain('var(--radius,')
		expect(baseCss).toContain('--ilamy-background:')
		expect(baseCss).toContain('--ilamy-foreground:')
		expect(baseCss).toContain('--ilamy-card:')
		expect(baseCss).toContain('--ilamy-muted:')
		expect(baseCss).toContain('--ilamy-muted-foreground:')
		expect(baseCss).toContain('--ilamy-border:')
		expect(baseCss).toContain('--ilamy-primary:')
		expect(baseCss).toContain('--ilamy-primary-foreground:')
		expect(baseCss).toContain('--ilamy-destructive:')
		expect(baseCss).toContain('--ilamy-radius:')
		expect(baseCss).toContain('--ilamy-font-sans:')
		expect(combinedCss).not.toMatch(
			/--ilamy-(?:bg|fg|surface|muted-fg|primary-fg|danger|font|selection-bg)(?:[^a-z0-9-]|$)/
		)
		expect(baseCss).not.toContain('--ilamy-header-gap')
		expect(baseCss).toContain('--ilamy-border-dark: #3f3f46')
		expect(baseCss).toContain("[data-theme='dark']")
		expect(baseCss).toContain("[data-theme='light']")
		expect(baseCss).toContain("[data-theme='system']")
		expect(baseCss).toContain('@media (prefers-color-scheme: dark)')
		expect(themeCss).toContain("[data-slot-divider='true']")
	})

	it('hides scrollbar gutters on grid-scroll while preserving scrolling', () => {
		expect(baseCss).toContain('scrollbar-width: none')
		expect(baseCss).toContain('::-webkit-scrollbar')
		expect(baseCss).toContain('display: none')
	})

	it('gates visual theme rules on :not([data-unstyled]) and avoids double outer borders', () => {
		expect(themeCss).toContain(":not([data-unstyled='true'])")
		expect(themeCss).toContain(':not(:last-child)')
		expect(themeCss).toContain('[data-ilamy-today-badge]')
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]col-header-label['"]\]\)\s*\{[^}]*line-height:\s*1\.5rem/
		)

		const selectorHeaders = themeCss
			.split('\n')
			.map((line) => line.trim())
			.filter(
				(line) =>
					line.startsWith(':where(') &&
					line.includes('[data-ilamy-') &&
					!line.includes('[data-unstyled=')
			)
		expect(selectorHeaders).toEqual([])
	})

	it('enforces 24px minimum touch height on +N more buttons and CSS inline-time gap', () => {
		expect(baseCss).toMatch(
			/\[data-ilamy-slot=['"]more-link['"]\]\)\s*\{[^}]*min-height:\s*1\.5rem/
		)
		expect(baseCss).toMatch(
			/\[data-ilamy-part=['"]event-label['"]\]\s*>\s*\[data-ilamy-part=['"]event-time['"]\]\)\s*\{[^}]*margin-inline-end:/
		)
	})

	it('keeps agenda titles inline-flexed, year-grid 3-col at 48rem, distinct year dots, and 1.5px event borders', () => {
		expect(baseCss).toMatch(
			/\[data-ilamy-part=['"]agenda-title['"]\]\)\s*\{[^}]*flex:\s*0\s+1\s+auto/
		)
		expect(baseCss).toContain('@container ilamy-grid (min-width: 48rem)')
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]year-day-btn['"]\]\[data-outside-month=['"]true['"]\]\)\s*\{[^}]*color:\s*var\(--ilamy-muted-foreground\)/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]year-day-btn['"]\]\[data-selected=['"]true['"]\]:not\(\[data-today=['"]true['"]\]\)\)\s*\{[^}]*background-color:\s*var\(--ilamy-muted\)/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]year-day-dot['"]\]:nth-child\(2\)\)\s*\{[^}]*background-color:\s*#3b82f6/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]year-day-dot['"]\]:nth-child\(3\)\)\s*\{[^}]*background-color:\s*#22c55e/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]year-day-btn['"]\]\[data-today=['"]true['"]\]\s*\[data-ilamy-part=['"]year-day-dot['"]\]\)\s*\{[^}]*background-color:\s*var\(--ilamy-primary-foreground\)/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]event-bar-content['"]\]\)\s*\{[^}]*border:\s*1\.5px solid var\(--ilamy-card\)/
		)
	})

	it('centers stacked header clusters on narrow widths and scales cleanly across 36rem, 42rem, and 50rem tiers', () => {
		expect(baseCss).toMatch(
			/\[data-ilamy-slot=['"]toolbar['"]\]\)\s*\{[^}]*flex-direction:\s*column;[^}]*align-items:\s*center/
		)
		expect(baseCss).toMatch(
			/\[data-ilamy-slot=['"]nav-group['"]\]\)\s*\{[^}]*justify-content:\s*center/
		)
		expect(baseCss).toMatch(
			/\[data-ilamy-slot=['"]actions-group['"]\]\)\s*\{[^}]*justify-content:\s*center/
		)
		expect(baseCss).toMatch(
			/\[data-ilamy-part=['"]new-btn-label['"]\],\s*\[data-ilamy-part=['"]export-btn-label['"]\]\)\s*\{[^}]*display:\s*none/
		)
		expect(baseCss).toMatch(
			/@container ilamy-header \(min-width:\s*36rem\)\s*\{[^}]*\[data-ilamy-slot=['"]toolbar['"]\]\)\s*\{[^}]*flex-direction:\s*row;[^}]*justify-content:\s*space-between/
		)
		expect(baseCss).toMatch(
			/@container ilamy-header \(min-width:\s*42rem\)\s*\{[^}]*\[data-ilamy-part=['"]new-btn-label['"]\],\s*\[data-ilamy-part=['"]export-btn-label['"]\]\)\s*\{[^}]*display:\s*inline/
		)
		expect(baseCss).toMatch(
			/@container ilamy-header \(min-width:\s*50rem\)\s*\{[\s\S]*\[data-ilamy-slot=['"]view-switcher['"]\]\)\s*\{[^}]*display:\s*inline-flex[\s\S]*\[data-ilamy-part=['"]view-menu['"]\]\)\s*\{[^}]*display:\s*none/
		)
	})

	it('applies primary tint to drag-to-create selection overlays and keeps drop-target cells outline-free', () => {
		expect(themeCss).not.toMatch(
			/\[data-drop-target=['"](?:true|valid)['"]\]\)\s*\{[^}]*outline:/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-slot=['"]cell['"]\]\[data-drop-target=['"]invalid['"]\]\)\s*\{[^}]*outline:\s*2px dashed var\(--ilamy-destructive\)/
		)
		expect(themeCss).toMatch(
			/--ilamy-selection-background:\s*color-mix\(in srgb,\s*var\(--ilamy-primary\)/
		)
		expect(themeCss).toMatch(
			/--ilamy-selection-border:\s*color-mix\(in srgb,\s*var\(--ilamy-primary\)/
		)
	})

	it('stretches month-row elements vertically inside flex-column month-grid scroll container', () => {
		expect(baseCss).toMatch(
			/\[data-ilamy-part=['"]month-grid['"]\]\)\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column/
		)
		expect(baseCss).toMatch(
			/\[data-ilamy-part=['"]month-row['"]\]\)\s*\{[^}]*flex:\s*1\s+1\s+0%/
		)
	})

	it('avoids double borders on day-banner, time-axis-hour, res-h-day-group, week-num-cell, and agenda-day', () => {
		expect(themeCss).not.toMatch(
			/\[data-ilamy-part=['"]day-banner['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-slot=['"]day-header['"]\]:not\(:last-child\):not\(\[data-last-col=['"]true['"]\]\):not\(\[data-ilamy-part=['"]day-banner['"]\]\)/
		)
		expect(themeCss).not.toMatch(
			/\[data-ilamy-part=['"]time-axis-hour['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]time-axis-hour['"]\]:not\(:last-child\)\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).not.toMatch(
			/\[data-ilamy-part=['"]res-h-day-group['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]res-h-day-group['"]\]\[data-hourly=['"]true['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).not.toMatch(
			/\[data-unstyled=['"]true['"]\]\)\s*\[data-ilamy-part=['"]week-num-cell['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]month-row['"]\]:not\(:last-child\)\s*\[data-ilamy-part=['"]week-num-cell['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).not.toMatch(
			/\[data-ilamy-part=['"]agenda-day['"]\]\)\s*\{[^}]*border-block-end:/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]agenda-day['"]\]:not\(:last-child\)\)\s*\{[^}]*border-block-end:/
		)
	})

	it('uses WCAG AA default blue (#2563eb / #ffffff) for uncolored event bars and keeps labels 600 / time 400', () => {
		expect(themeCss).toMatch(
			/\[data-ilamy-slot=['"]event-bar['"]\]:not\(\[data-custom-color=['"]true['"]\]\)\)\s*\{[^}]*background-color:\s*#2563eb;[^}]*color:\s*#ffffff/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]event-label['"]\]\)\s*\{[^}]*font-weight:\s*600/
		)
		expect(themeCss).toMatch(
			/\[data-ilamy-part=['"]event-time['"]\]\)\s*\{[^}]*font-weight:\s*400/
		)
	})
})
