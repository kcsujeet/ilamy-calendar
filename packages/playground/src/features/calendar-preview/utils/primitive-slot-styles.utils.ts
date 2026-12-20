import type { CssMode } from '@/types/settings-form.types'

export interface HeaderSlotStyleTokens {
	header: string
	arrowGroup: string
	arrowBtn: string
	todayBtn: string
	titleBtn: string
	switcherGroup: string
	viewBtn: string
	viewBtnActive: string
	newBtn: string
	menuDropdown: string
	menuItem: string
	menuItemActive: string
}

export function resolvePrimitiveHeaderStyles(
	cssMode: CssMode,
	_variant: 'radix' | 'base-ui'
): HeaderSlotStyleTokens {
	const controlRadius = 'rounded-lg'
	const innerRadius = 'rounded-md'
	const groupRadius = 'rounded-lg'

	if (cssMode === 'unstyled') {
		return {
			header: 'w-full min-h-9',
			arrowGroup:
				'inline-flex shrink-0 items-center h-9 border border-current/25 rounded overflow-hidden',
			arrowBtn:
				'inline-flex items-center justify-center h-9 min-w-6 px-2 text-sm cursor-pointer hover:bg-current/10',
			todayBtn:
				'items-center justify-center h-9 px-2.5 text-sm font-medium border border-current/25 rounded cursor-pointer hover:bg-current/10',
			titleBtn:
				'h-9 px-2.5 min-w-0 inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap border border-current/25 rounded cursor-pointer hover:bg-current/10',
			switcherGroup: 'items-center h-9 p-0.5 border border-current/25 rounded',
			viewBtn:
				'inline-flex items-center justify-center h-8 px-2.5 text-sm cursor-pointer rounded',
			viewBtnActive:
				'inline-flex items-center justify-center h-8 px-2.5 text-sm font-semibold underline cursor-pointer',
			newBtn:
				'inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-sm font-medium border border-current/25 rounded cursor-pointer hover:bg-current/10',
			menuDropdown:
				'min-w-36 rounded border border-current/25 bg-[var(--ilamy-background)] p-1 shadow-lg',
			menuItem:
				'flex items-center justify-between w-full px-2.5 py-1.5 text-sm rounded cursor-pointer hover:bg-current/10',
			menuItemActive:
				'flex items-center justify-between w-full px-2.5 py-1.5 text-sm font-semibold underline rounded cursor-pointer bg-current/10',
		}
	}

	if (cssMode === 'tailwind') {
		return {
			header: 'w-full min-h-9 bg-background text-foreground',
			arrowGroup: `inline-flex shrink-0 items-center h-9 border border-border bg-background overflow-hidden ${groupRadius}`,
			arrowBtn:
				'inline-flex items-center justify-center h-9 min-w-6 px-2 text-sm font-medium text-foreground hover:bg-muted cursor-pointer transition-colors',
			todayBtn: `items-center justify-center h-9 px-2.5 text-sm font-medium border border-border bg-background text-foreground hover:bg-muted cursor-pointer transition-colors ${controlRadius}`,
			titleBtn: `h-9 px-2.5 min-w-0 inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap border border-border bg-background text-foreground hover:bg-muted cursor-pointer transition-colors ${controlRadius}`,
			switcherGroup: `items-center h-9 p-0.5 bg-muted border border-border/70 ${groupRadius}`,
			viewBtn: `inline-flex items-center justify-center h-8 px-2.5 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors ${innerRadius}`,
			viewBtnActive: `inline-flex items-center justify-center h-8 px-2.5 text-sm font-medium bg-background text-foreground shadow-xs cursor-pointer ${innerRadius}`,
			newBtn: `inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer transition-colors ${controlRadius}`,
			menuDropdown:
				'min-w-36 rounded-md border border-border bg-background text-foreground p-1 shadow-lg',
			menuItem:
				'flex items-center justify-between w-full px-2.5 py-1.5 text-sm font-medium rounded-sm cursor-pointer hover:bg-muted',
			menuItemActive:
				'flex items-center justify-between w-full px-2.5 py-1.5 text-sm font-medium rounded-sm cursor-pointer bg-muted',
		}
	}

	// Plain CSS & StyleX honor --ilamy-* CSS variables set on the calendar root.
	return {
		header: 'w-full min-h-9 text-[var(--ilamy-foreground)]',
		arrowGroup: `inline-flex shrink-0 items-center h-9 border border-[var(--ilamy-border)] bg-[var(--ilamy-background)] overflow-hidden ${groupRadius}`,
		arrowBtn:
			'inline-flex items-center justify-center h-9 min-w-6 px-2 text-sm font-medium text-[var(--ilamy-foreground)] hover:bg-[var(--ilamy-muted)] cursor-pointer transition-colors',
		todayBtn: `items-center justify-center h-9 px-2.5 text-sm font-medium border border-[var(--ilamy-border)] bg-[var(--ilamy-background)] text-[var(--ilamy-foreground)] hover:bg-[var(--ilamy-muted)] cursor-pointer transition-colors ${controlRadius}`,
		titleBtn: `h-9 px-2.5 min-w-0 inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap border border-[var(--ilamy-border)] bg-[var(--ilamy-background)] text-[var(--ilamy-foreground)] hover:bg-[var(--ilamy-muted)] cursor-pointer transition-colors ${controlRadius}`,
		switcherGroup: `items-center h-9 p-0.5 bg-[var(--ilamy-muted)] border border-[var(--ilamy-border)] ${groupRadius}`,
		viewBtn: `inline-flex items-center justify-center h-8 px-2.5 text-sm font-medium text-[var(--ilamy-muted-foreground)] hover:text-[var(--ilamy-foreground)] cursor-pointer transition-colors ${innerRadius}`,
		viewBtnActive: `inline-flex items-center justify-center h-8 px-2.5 text-sm font-medium bg-[var(--ilamy-background)] text-[var(--ilamy-foreground)] shadow-xs cursor-pointer ${innerRadius}`,
		newBtn: `inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-sm font-medium bg-[var(--ilamy-primary)] text-[var(--ilamy-primary-foreground)] hover:opacity-90 cursor-pointer transition-opacity ${controlRadius}`,
		menuDropdown:
			'min-w-36 rounded-md border border-[var(--ilamy-border)] bg-[var(--ilamy-background)] text-[var(--ilamy-foreground)] p-1 shadow-lg',
		menuItem:
			'flex items-center justify-between w-full px-2.5 py-1.5 text-sm font-medium rounded-sm cursor-pointer hover:bg-[var(--ilamy-muted)]',
		menuItemActive:
			'flex items-center justify-between w-full px-2.5 py-1.5 text-sm font-medium rounded-sm cursor-pointer bg-[var(--ilamy-muted)]',
	}
}
