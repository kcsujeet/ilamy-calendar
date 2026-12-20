import type { InteractionPreview } from '@ilamy/calendar'
import { computeSelectionRange } from './cell-hit-test.utils'
import type { SnappedCell } from '@/features/plugins/interaction/interaction.types'
import { attachSelectionTint } from './selection-highlight.utils'

const INVALID_OUTLINE = '2px dashed var(--ilamy-destructive, #ef4444)'
const VALID_TINT_COLOR = 'rgba(188, 232, 241, 0.3)'

interface HighlightRegion {
	resourceId?: string | number
	allDay?: boolean
}

/** Clears drop, selection, and drag-origin DOM highlights under `root`. */
export const clearHighlights = (root: HTMLElement | null): void => {
	if (!root) return
	delete root.dataset.dragging
	const tints = root.querySelectorAll(
		'[data-ilamy-drop-tint], [data-ilamy-select-tint]'
	)
	for (const tint of tints) {
		tint.remove()
	}
	const nodes = root.querySelectorAll<HTMLElement>(
		'[data-drop-target], [data-select-range], [data-drag-origin]'
	)
	for (const node of nodes) {
		delete node.dataset.dropTarget
		delete node.dataset.selectRange
		delete node.dataset.dragOrigin
		node.style.outline = ''
		node.style.opacity = ''
	}
}

const attachDropTint = (cell: HTMLElement) => {
	cell.dataset.dropTarget = 'true'
	const tint = document.createElement('div')
	tint.setAttribute('aria-hidden', 'true')
	tint.dataset.ilamyDropTint = 'true'
	tint.style.position = 'absolute'
	tint.style.inset = '0'
	tint.style.pointerEvents = 'none'
	tint.style.backgroundColor = VALID_TINT_COLOR
	tint.style.zIndex = '5'
	cell.appendChild(tint)
}

const matchesCellBand = (
	cell: HTMLElement,
	region: HighlightRegion
): boolean => {
	if (
		region.resourceId !== undefined &&
		cell.dataset.resourceId !== String(region.resourceId)
	) {
		return false
	}
	const isAllDayRowCell = cell.dataset.ilamyPart === 'all-day-cell'
	const isTimeSlot =
		cell.dataset.ilamyPart === 'time-slot' ||
		cell.dataset.ilamyPart === 'res-h-hour-slot'
	if (region.allDay === false && isAllDayRowCell) return false
	if (region.allDay === true && isTimeSlot) return false
	return true
}

const cellOverlapsRange = (
	cell: HTMLElement,
	startMs: number,
	endMs: number,
	region: HighlightRegion
): boolean => {
	if (!matchesCellBand(cell, region)) return false
	const cStartMs = Date.parse(cell.dataset.start ?? '')
	const cEndMs = Date.parse(cell.dataset.end ?? '')
	return cStartMs < endMs && cEndMs > startMs
}

const collectCoveredCells = (
	root: HTMLElement,
	startMs: number,
	endMs: number,
	region: HighlightRegion,
	fallback: HTMLElement[]
): HTMLElement[] => {
	const candidates = Array.from(
		root.querySelectorAll<HTMLElement>(
			'[data-cell="true"][data-start][data-end]'
		)
	)
	const matched = candidates.filter((cell) =>
		cellOverlapsRange(cell, startMs, endMs, region)
	)
	return matched.length > 0 ? matched : fallback
}

/** Highlights candidate drop cells and dims the origin bar during drag/resize. */
export const applyPreviewHighlight = (
	root: HTMLElement | null,
	preview: InteractionPreview
): void => {
	clearHighlights(root)
	if (!root) return
	root.dataset.dragging = 'true'
	if (!preview.allowed) {
		preview.cellEl.dataset.dropTarget = 'invalid'
		preview.cellEl.style.outline = INVALID_OUTLINE
	} else {
		let cells = [preview.cellEl]
		if (preview.start && preview.end) {
			cells = collectCoveredCells(
				root,
				preview.start.epochMilliseconds,
				preview.end.epochMilliseconds,
				{ resourceId: preview.resourceId, allDay: preview.allDay },
				[preview.cellEl]
			)
		}
		for (const cell of cells) {
			attachDropTint(cell)
		}
	}
	if (preview.mode === 'move' && preview.eventId !== undefined) {
		const bar = root.querySelector<HTMLElement>(
			`[data-event-id="${preview.eventId}"]`
		)
		if (bar) {
			bar.dataset.dragOrigin = 'true'
			bar.style.opacity = '0.55'
		}
	}
}

/** Highlights every cell/sub-slot covered by an active drag-to-create selection. */
export const applySelectionHighlight = (
	root: HTMLElement | null,
	startCell: SnappedCell,
	endCell: SnappedCell
): void => {
	clearHighlights(root)
	if (!root) return
	const range = computeSelectionRange(startCell, endCell)
	const startMs = range.start.epochMilliseconds
	const endMs = range.end.epochMilliseconds
	let fallback = [startCell.element, endCell.element]
	if (startCell.element === endCell.element) fallback = [startCell.element]
	const covered = collectCoveredCells(
		root,
		startMs,
		endMs,
		{ resourceId: range.resourceId, allDay: range.allDay },
		fallback
	)
	const selectedSet = new Set(covered)
	for (const cell of covered) {
		attachSelectionTint(cell, startMs, endMs, selectedSet)
	}
}
