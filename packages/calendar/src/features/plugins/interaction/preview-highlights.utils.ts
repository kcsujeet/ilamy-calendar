import type { InteractionPreview } from '@ilamy/calendar'
import { computeSelectionRange, type SnappedCell } from './cell-hit-test.utils'

const INVALID_OUTLINE = '2px dashed var(--ilamy-destructive, #ef4444)'
const VALID_TINT_COLOR = 'rgba(188, 232, 241, 0.3)'
const SELECTION_BG_COLOR =
	'var(--ilamy-selection-background, rgba(59, 130, 246, 0.16))'
const SELECTION_BORDER_COLOR =
	'var(--ilamy-selection-border, rgba(59, 130, 246, 0.6))'
const SELECTION_BORDER_WIDTH = '1.5px'
const SELECTION_CORNER_RADIUS = '4px'

interface HighlightRegion {
	resourceId?: string | number
	allDay?: boolean
}

interface AdjacentEdges {
	top: boolean
	right: boolean
	bottom: boolean
	left: boolean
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

const getCellAxis = (cell: HTMLElement): 'vertical' | 'horizontal' | 'grid' => {
	if (
		cell.dataset.ilamyPart === 'time-slot' ||
		cell.dataset.timeAxis === 'vertical' ||
		cell.parentElement?.dataset.ilamyPart === 'time-col'
	) {
		return 'vertical'
	}
	if (
		cell.dataset.ilamyPart === 'res-h-hour-slot' ||
		cell.dataset.timeAxis === 'horizontal'
	) {
		return 'horizontal'
	}
	return 'grid'
}

const findMonthRowNeighbor = (
	row: HTMLElement,
	colIdx: number,
	direction: 'prev' | 'next'
): HTMLElement | null => {
	const sibling =
		direction === 'prev' ? row.previousElementSibling : row.nextElementSibling
	if (
		!(sibling instanceof HTMLElement) ||
		sibling.dataset.ilamyPart !== 'month-row'
	) {
		return null
	}
	const cells = sibling.querySelectorAll<HTMLElement>(
		'[data-cell="true"][data-start]'
	)
	return cells.item(colIdx)
}

const EDGE_BORDER_KEYS = [
	['top', 'borderTopWidth'],
	['right', 'borderRightWidth'],
	['bottom', 'borderBottomWidth'],
	['left', 'borderLeftWidth'],
] as const

const CORNER_RADIUS_KEYS = [
	['top', 'left', 'borderTopLeftRadius'],
	['top', 'right', 'borderTopRightRadius'],
	['bottom', 'right', 'borderBottomRightRadius'],
	['bottom', 'left', 'borderBottomLeftRadius'],
] as const

const isElementInSet = (el: Element | null, set: Set<HTMLElement>): boolean =>
	el instanceof HTMLElement && set.has(el)

const resolveMonthRowEdges = (
	cell: HTMLElement,
	monthRow: HTMLElement,
	selectedSet: Set<HTMLElement>,
	leftSelected: boolean,
	rightSelected: boolean
): AdjacentEdges => {
	const rowCells = Array.from(
		monthRow.querySelectorAll<HTMLElement>('[data-cell="true"][data-start]')
	)
	const colIdx = rowCells.indexOf(cell)
	if (colIdx < 0) {
		return {
			top: false,
			right: rightSelected,
			bottom: false,
			left: leftSelected,
		}
	}
	const above = findMonthRowNeighbor(monthRow, colIdx, 'prev')
	const below = findMonthRowNeighbor(monthRow, colIdx, 'next')
	return {
		top: isElementInSet(above, selectedSet),
		right: rightSelected,
		bottom: isElementInSet(below, selectedSet),
		left: leftSelected,
	}
}

const resolveAdjacentEdges = (
	cell: HTMLElement,
	axis: 'vertical' | 'horizontal' | 'grid',
	selectedSet: Set<HTMLElement>,
	touchesStart: boolean,
	touchesEnd: boolean
): AdjacentEdges => {
	const prevSelected = isElementInSet(cell.previousElementSibling, selectedSet)
	const nextSelected = isElementInSet(cell.nextElementSibling, selectedSet)

	if (axis === 'vertical') {
		return {
			top: touchesStart && prevSelected,
			right: false,
			bottom: touchesEnd && nextSelected,
			left: false,
		}
	}
	if (axis === 'horizontal') {
		return {
			top: false,
			right: touchesEnd && nextSelected,
			bottom: false,
			left: touchesStart && prevSelected,
		}
	}

	const monthRow = cell.closest<HTMLElement>('[data-ilamy-part="month-row"]')
	if (!monthRow) {
		return {
			top: false,
			right: nextSelected,
			bottom: false,
			left: prevSelected,
		}
	}
	return resolveMonthRowEdges(
		cell,
		monthRow,
		selectedSet,
		prevSelected,
		nextSelected
	)
}

const applySelectionSliceGeometry = (
	tint: HTMLElement,
	axis: 'vertical' | 'horizontal' | 'grid',
	cStartMs: number,
	cEndMs: number,
	overlapStart: number,
	overlapEnd: number
): void => {
	const duration = cEndMs - cStartMs
	if (Number.isFinite(duration) && duration > 0 && overlapEnd > overlapStart) {
		if (axis === 'vertical') {
			tint.style.left = '0'
			tint.style.right = '0'
			tint.style.top = `${((overlapStart - cStartMs) / duration) * 100}%`
			tint.style.height = `${((overlapEnd - overlapStart) / duration) * 100}%`
			return
		}
		if (axis === 'horizontal') {
			tint.style.top = '0'
			tint.style.bottom = '0'
			tint.style.left = `${((overlapStart - cStartMs) / duration) * 100}%`
			tint.style.width = `${((overlapEnd - overlapStart) / duration) * 100}%`
			return
		}
	}
	tint.style.inset = '0'
}

const applySelectionBorders = (tint: HTMLElement, adj: AdjacentEdges): void => {
	tint.style.borderStyle = 'solid'
	tint.style.borderColor = SELECTION_BORDER_COLOR
	for (const [edge, prop] of EDGE_BORDER_KEYS) {
		tint.style[prop] = adj[edge] ? '0px' : SELECTION_BORDER_WIDTH
	}
	for (const [verticalEdge, horizontalEdge, prop] of CORNER_RADIUS_KEYS) {
		if (!(adj[verticalEdge] || adj[horizontalEdge])) {
			tint.style[prop] = SELECTION_CORNER_RADIUS
		}
	}
}

const resolveCellSelectionBounds = (
	cell: HTMLElement,
	rangeStartMs: number,
	rangeEndMs: number
) => {
	const cStartMs = Date.parse(cell.dataset.start ?? '')
	const cEndMs = Date.parse(cell.dataset.end ?? '')
	if (!(Number.isFinite(cStartMs) && Number.isFinite(cEndMs))) {
		return {
			cStartMs,
			cEndMs,
			overlapStart: rangeStartMs,
			overlapEnd: rangeEndMs,
			touchesStart: false,
			touchesEnd: false,
		}
	}
	const overlapStart = Math.max(cStartMs, rangeStartMs)
	const overlapEnd = Math.min(cEndMs, rangeEndMs)
	return {
		cStartMs,
		cEndMs,
		overlapStart,
		overlapEnd,
		touchesStart: overlapStart === cStartMs,
		touchesEnd: overlapEnd === cEndMs,
	}
}

const attachSelectionTint = (
	cell: HTMLElement,
	rangeStartMs: number,
	rangeEndMs: number,
	selectedSet: Set<HTMLElement>
): void => {
	cell.dataset.selectRange = 'true'
	const bounds = resolveCellSelectionBounds(cell, rangeStartMs, rangeEndMs)
	const axis = getCellAxis(cell)
	const adj = resolveAdjacentEdges(
		cell,
		axis,
		selectedSet,
		bounds.touchesStart,
		bounds.touchesEnd
	)

	const tint = document.createElement('div')
	tint.setAttribute('aria-hidden', 'true')
	tint.dataset.ilamySelectTint = 'true'
	tint.style.position = 'absolute'
	tint.style.pointerEvents = 'none'
	tint.style.boxSizing = 'border-box'
	tint.style.zIndex = '12'
	tint.style.backgroundColor = SELECTION_BG_COLOR

	applySelectionSliceGeometry(
		tint,
		axis,
		bounds.cStartMs,
		bounds.cEndMs,
		bounds.overlapStart,
		bounds.overlapEnd
	)
	applySelectionBorders(tint, adj)
	cell.appendChild(tint)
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
		const cells =
			preview.start && preview.end
				? collectCoveredCells(
						root,
						preview.start.epochMilliseconds,
						preview.end.epochMilliseconds,
						{ resourceId: preview.resourceId, allDay: preview.allDay },
						[preview.cellEl]
					)
				: [preview.cellEl]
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
	const fallback =
		startCell.element === endCell.element
			? [startCell.element]
			: [startCell.element, endCell.element]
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
