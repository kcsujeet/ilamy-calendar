const SELECTION_BG_COLOR =
	'var(--ilamy-selection-background, rgba(59, 130, 246, 0.16))'
const SELECTION_BORDER_COLOR =
	'var(--ilamy-selection-border, rgba(59, 130, 246, 0.6))'
const SELECTION_BORDER_WIDTH = '1.5px'
const SELECTION_CORNER_RADIUS = '4px'

interface AdjacentEdges {
	top: boolean
	right: boolean
	bottom: boolean
	left: boolean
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

export const attachSelectionTint = (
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
