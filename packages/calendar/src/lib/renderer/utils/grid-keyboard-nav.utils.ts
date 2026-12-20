import type {
	GridCoord,
	GridNavigationMode,
	PendingFocusTarget,
} from '@/lib/renderer/types/renderer-ui.types'
import { add, dayKey, formatDate, now } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'

type GridNavigationStep =
	| { kind: 'none' }
	| { kind: 'activate' }
	| { kind: 'focus'; row: number; col: number }
	| {
			kind: 'flip'
			direction: -1 | 1
			row: number | 'last'
			col: number
	  }

interface ResolveGridNavigationInput {
	key: string
	mode: GridNavigationMode
	row: number
	col: number
	rowCount: number
	colCount: number
	isRtl?: boolean
}

const FULL_DATE_FORMAT: Intl.DateTimeFormatOptions = {
	weekday: 'long',
	month: 'long',
	day: 'numeric',
	year: 'numeric',
}

/** Localized full-date accessible label for a day cell, optionally prefixed by resource title. */
export const formatDayCellAriaLabel = (
	date: ZonedDate,
	locale: string,
	resourceTitle?: string
): string => {
	const fullDate = formatDate(date, FULL_DATE_FORMAT, locale)
	return resourceTitle ? `${resourceTitle}, ${fullDate}` : fullDate
}

/** Appends inline week-number and overflow-link labels so a cell's accessible name includes all visible text (WCAG 2.5.3). */
export const appendCellContentLabels = (
	baseLabel: string | undefined,
	{
		weekNumber,
		weekLabel,
		hiddenCount,
		moreLabel,
	}: {
		weekNumber?: number
		weekLabel?: string
		hiddenCount?: number
		moreLabel?: string
	}
): string | undefined => {
	if (!baseLabel) return undefined
	const parts = [baseLabel]
	if (weekNumber !== undefined) {
		parts.push(weekLabel ? `${weekLabel} ${weekNumber}` : String(weekNumber))
	}
	if (hiddenCount && hiddenCount > 0 && moreLabel) {
		parts.push(`+${hiddenCount} ${moreLabel}`)
	}
	return parts.join(', ')
}

/** Localized accessible label for an all-day row cell. */
export const formatAllDayCellAriaLabel = (
	date: ZonedDate,
	allDayLabel: string,
	locale: string,
	resourceTitle?: string
): string => {
	const fullDate = formatDate(date, FULL_DATE_FORMAT, locale)
	if (resourceTitle) return `${resourceTitle}, ${allDayLabel}, ${fullDate}`
	return `${allDayLabel}, ${fullDate}`
}

/** Localized full-date + time accessible label for a timed slot cell. */
export const formatTimeSlotAriaLabel = (
	date: ZonedDate,
	timeFormat: '12-hour' | '24-hour',
	locale: string,
	resourceTitle?: string
): string => {
	const fullDate = formatDate(date, FULL_DATE_FORMAT, locale)
	const timeLabel = formatDate(
		date,
		{
			hour: 'numeric',
			minute: '2-digit',
			hour12: timeFormat === '12-hour',
		},
		locale
	)
	if (resourceTitle) return `${resourceTitle}, ${fullDate}, ${timeLabel}`
	return `${fullDate}, ${timeLabel}`
}

const HORIZONTAL_DELTA: Record<string, -1 | 1> = {
	ArrowLeft: -1,
	ArrowRight: 1,
}

const VERTICAL_DELTA: Record<string, -1 | 1> = {
	ArrowUp: -1,
	ArrowDown: 1,
}

const PAGE_DIRECTION: Record<string, -1 | 1> = {
	PageUp: -1,
	PageDown: 1,
}

const stepMonth = (
	row: number,
	col: number,
	rowCount: number,
	colCount: number,
	delta: number
): GridNavigationStep => {
	const nextIndex = row * colCount + col + delta
	const total = rowCount * colCount
	if (nextIndex < 0) {
		return { kind: 'flip', direction: -1, row: 'last', col: colCount - 1 }
	}
	if (nextIndex >= total) {
		return { kind: 'flip', direction: 1, row: 0, col: 0 }
	}
	return {
		kind: 'focus',
		row: Math.floor(nextIndex / colCount),
		col: nextIndex % colCount,
	}
}

const stepHorizontal = (
	mode: GridNavigationMode,
	row: number,
	col: number,
	rowCount: number,
	colCount: number,
	delta: -1 | 1
): GridNavigationStep => {
	if (mode === 'month') {
		return stepMonth(row, col, rowCount, colCount, delta)
	}
	const nextCol = col + delta
	if (nextCol >= 0 && nextCol < colCount) {
		return { kind: 'focus', row, col: nextCol }
	}
	if (mode === 'vertical-daily-resource') {
		return { kind: 'none' }
	}
	return {
		kind: 'flip',
		direction: delta,
		row,
		col: delta > 0 ? 0 : colCount - 1,
	}
}

const stepVertical = (
	mode: GridNavigationMode,
	row: number,
	col: number,
	rowCount: number,
	delta: -1 | 1
): GridNavigationStep => {
	const nextRow = row + delta
	if (nextRow >= 0 && nextRow < rowCount) {
		return { kind: 'focus', row: nextRow, col }
	}
	const flipsVertically = mode === 'month' || mode === 'vertical-daily-resource'
	if (!flipsVertically) {
		return { kind: 'none' }
	}
	return {
		kind: 'flip',
		direction: delta,
		row: delta > 0 ? 0 : 'last',
		col,
	}
}

/** Resolves the next grid action for a keyboard event according to WAI-ARIA APG calendar grid rules. */
export const resolveGridNavigationStep = ({
	key,
	mode,
	row,
	col,
	rowCount,
	colCount,
	isRtl = false,
}: ResolveGridNavigationInput): GridNavigationStep => {
	if (rowCount <= 0 || colCount <= 0) return { kind: 'none' }
	if (key === 'Enter' || key === ' ') return { kind: 'activate' }
	if (key === 'Home') return { kind: 'focus', row, col: 0 }
	if (key === 'End') return { kind: 'focus', row, col: colCount - 1 }

	const pageDir = PAGE_DIRECTION[key]
	if (pageDir) return { kind: 'flip', direction: pageDir, row, col }

	const rawHorizontal = HORIZONTAL_DELTA[key]
	if (rawHorizontal) {
		const delta = (isRtl ? -rawHorizontal : rawHorizontal) as -1 | 1
		return stepHorizontal(mode, row, col, rowCount, colCount, delta)
	}

	const verticalDelta = VERTICAL_DELTA[key]
	if (verticalDelta) {
		return stepVertical(mode, row, col, rowCount, verticalDelta)
	}

	return { kind: 'none' }
}

export const clampCoord = (
	coord: GridCoord,
	rowCount: number,
	colCount: number
): GridCoord => ({
	row: Math.max(0, Math.min(Math.max(0, rowCount - 1), coord.row)),
	col: Math.max(0, Math.min(Math.max(0, colCount - 1), coord.col)),
})

export const isElementRtl = (el: HTMLElement | null): boolean =>
	el?.closest('[dir]')?.getAttribute('dir') === 'rtl'

/** Finds the initial time row index matching `scrollTime`, `scrollToNow`, or the first visible hour. */
export const resolveInitialTimeRow = ({
	hours,
	slotsPerHour,
	scrollTime,
	scrollToNow,
	timezone,
	hasAllDayRow,
}: {
	hours: ZonedDate[]
	slotsPerHour: number
	scrollTime?: string
	scrollToNow?: boolean
	timezone: string
	hasAllDayRow: boolean
}): number => {
	const rowOffset = hasAllDayRow ? 1 : 0
	const findHourIndex = (targetHour: number) =>
		hours.findIndex((h) => h.hour === targetHour)

	if (scrollTime) {
		const parsedHour = Number.parseInt(scrollTime.split(':')[0] ?? '', 10)
		const idx = Number.isNaN(parsedHour) ? -1 : findHourIndex(parsedHour)
		if (idx >= 0) return rowOffset + idx * slotsPerHour
	}
	if (scrollToNow) {
		const idx = findHourIndex(now(timezone).hour)
		if (idx >= 0) return rowOffset + idx * slotsPerHour
	}
	return rowOffset
}

const MONTH_DAY_STEP: Record<string, number> = {
	ArrowLeft: -1,
	ArrowRight: 1,
	ArrowUp: -7,
	ArrowDown: 7,
}

export const resolveMonthFlipDateKey = (
	key: string,
	cellDate: ZonedDate | undefined,
	isRtl: boolean
): string | undefined => {
	if (!cellDate) return undefined
	const rawDays = MONTH_DAY_STEP[key]
	if (!rawDays) return undefined
	const isHorizontal = key === 'ArrowLeft' || key === 'ArrowRight'
	const dayOffset = isHorizontal && isRtl ? -rawDays : rawDays
	return dayKey(add(cellDate, dayOffset, 'day'))
}

export const findFlipFocusTarget = (
	container: HTMLElement | null,
	pending: PendingFocusTarget,
	rowCount: number
): { el: HTMLElement | null; coord: GridCoord } => {
	if (pending.dateKey) {
		const byDate = container?.querySelector<HTMLElement>(
			`[data-cell="true"][data-date="${pending.dateKey}"]`
		)
		if (byDate) {
			const row = Number.parseInt(byDate.dataset.gridRow ?? '0', 10)
			const col = Number.parseInt(byDate.dataset.gridCol ?? '0', 10)
			return {
				el: byDate,
				coord: {
					row: Number.isNaN(row) ? 0 : row,
					col: Number.isNaN(col) ? 0 : col,
				},
			}
		}
	}
	const fallbackRow = pending.row === 'last' ? rowCount - 1 : pending.row
	return { el: null, coord: { row: fallbackRow, col: pending.col } }
}
