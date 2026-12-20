/** @jsxImportSource preact */
import type { RefObject } from 'preact'
import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import {
	clampCoord,
	findFlipFocusTarget,
	isElementRtl,
	resolveGridNavigationStep,
	resolveMonthFlipDateKey,
} from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import type {
	GridCellKeyboardProps,
	GridCoord,
	GridNavigationMode,
	PendingFocusTarget,
} from '@/lib/renderer/types/renderer-ui.types'

export const useGridKeyboardNavigation = ({
	containerRef,
	mode,
	rowCount,
	colCount,
	initialCell,
	currentPeriodKey,
	onPrevPeriod,
	onNextPeriod,
}: {
	containerRef: RefObject<HTMLElement | null>
	mode: GridNavigationMode
	rowCount: number
	colCount: number
	initialCell: GridCoord
	currentPeriodKey: string
	onPrevPeriod: () => void
	onNextPeriod: () => void
}) => {
	const [activeCoord, setActiveCoord] = useState<GridCoord>(() =>
		clampCoord(initialCell, rowCount, colCount)
	)
	const pendingFocusRef = useRef<PendingFocusTarget | null>(null)
	const prevPeriodRef = useRef(currentPeriodKey)
	const resolvedActive = clampCoord(activeCoord, rowCount, colCount)

	const focusCellElement = useCallback(
		(target: GridCoord) => {
			const clamped = clampCoord(target, rowCount, colCount)
			setActiveCoord(clamped)
			containerRef.current
				?.querySelector<HTMLElement>(
					`[data-grid-row="${clamped.row}"][data-grid-col="${clamped.col}"]`
				)
				?.focus()
		},
		[containerRef, rowCount, colCount]
	)

	useEffect(() => {
		if (prevPeriodRef.current === currentPeriodKey) return
		prevPeriodRef.current = currentPeriodKey
		const pending = pendingFocusRef.current
		pendingFocusRef.current = null
		if (!pending) {
			setActiveCoord(clampCoord(initialCell, rowCount, colCount))
			return
		}
		const { el, coord } = findFlipFocusTarget(
			containerRef.current,
			pending,
			rowCount
		)
		if (el) {
			setActiveCoord(clampCoord(coord, rowCount, colCount))
			el.focus()
			return
		}
		focusCellElement(coord)
	}, [
		currentPeriodKey,
		containerRef,
		focusCellElement,
		initialCell,
		rowCount,
		colCount,
	])

	const getCellKeyboardProps = (
		row: number,
		col: number,
		onActivate: () => void,
		cellDate?: ZonedDate
	): GridCellKeyboardProps => {
		const isCurrent = row === resolvedActive.row && col === resolvedActive.col
		return {
			tabIndex: isCurrent ? 0 : -1,
			'data-grid-row': String(row),
			'data-grid-col': String(col),
			onFocus: () => {
				setActiveCoord((prev) =>
					prev.row === row && prev.col === col ? prev : { row, col }
				)
			},
			onKeyDown: (evt: KeyboardEvent) => {
				if (evt.target !== evt.currentTarget) return
				const isRtl = isElementRtl(containerRef.current)
				const step = resolveGridNavigationStep({
					key: evt.key,
					mode,
					row,
					col,
					rowCount,
					colCount,
					isRtl,
				})
				if (step.kind === 'none') return
				evt.preventDefault()
				if (step.kind === 'activate') {
					onActivate()
					return
				}
				if (step.kind === 'focus') {
					focusCellElement({ row: step.row, col: step.col })
					return
				}
				let dateKey: string | undefined
				if (mode === 'month') {
					dateKey = resolveMonthFlipDateKey(evt.key, cellDate, isRtl)
				}
				pendingFocusRef.current = {
					row: step.row,
					col: step.col,
					dateKey,
				}
				if (step.direction < 0) {
					onPrevPeriod()
				} else {
					onNextPeriod()
				}
			},
		}
	}

	return {
		activeCoord: resolvedActive,
		getCellKeyboardProps,
	}
}
