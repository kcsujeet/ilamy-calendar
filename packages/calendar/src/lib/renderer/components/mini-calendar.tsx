/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { add, formatDate, startOf, withTime } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'

interface PopoverShellProps {
	open: boolean
	anchorRef: { current: HTMLElement | null }
	onClose: () => void
	minWidth?: number
	children: ComponentChildren
}

/** Positioned dropdown shell anchored to a trigger element; closes on Escape or outside click. */
export const PopoverShell = ({
	open,
	anchorRef,
	onClose,
	minWidth = 240,
	children,
}: PopoverShellProps) => {
	const panelRef = useRef<HTMLDivElement>(null)
	const [coords, setCoords] = useState<{ top: number; left: number }>({
		top: 0,
		left: 0,
	})

	useLayoutEffect(() => {
		if (!open) return
		const rect = anchorRef.current?.getBoundingClientRect()
		if (rect) {
			const effectiveWidth = Math.max(minWidth, 272)
			const clampedLeft = Math.max(
				8,
				Math.min(
					rect.left,
					Math.max(8, window.innerWidth - effectiveWidth - 16)
				)
			)
			const estimatedHeight = 320
			const fitsBelow =
				rect.bottom + 4 + estimatedHeight <= window.innerHeight - 8
			let top = Math.max(8, rect.top - estimatedHeight - 4)
			if (fitsBelow) top = rect.bottom + 4
			setCoords({
				top: Math.round(top),
				left: Math.round(clampedLeft),
			})
		}
		const handleKey = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.preventDefault()
				evt.stopPropagation()
				onClose()
			}
		}
		const handlePointerDown = (evt: PointerEvent) => {
			const target = evt.target as Node | null
			if (
				target &&
				!panelRef.current?.contains(target) &&
				!anchorRef.current?.contains(target)
			) {
				onClose()
			}
		}
		document.addEventListener('keydown', handleKey, true)
		document.addEventListener('pointerdown', handlePointerDown, true)
		return () => {
			document.removeEventListener('keydown', handleKey, true)
			document.removeEventListener('pointerdown', handlePointerDown, true)
		}
	}, [open, anchorRef, minWidth, onClose])

	if (!open) return null

	return (
		<div
			data-ilamy-part="popover"
			ref={panelRef}
			style={{
				top: `${coords.top}px`,
				left: `${coords.left}px`,
				minWidth: `${minWidth}px`,
			}}
		>
			{children}
		</div>
	)
}

export const MonthPickerGrid = ({
	selected,
	locale,
	onSelect,
}: {
	selected: ZonedDate
	locale: string
	onSelect: (monthDate: ZonedDate) => void
}) => {
	const [yearCursor, setYearCursor] = useState(selected.year)
	const yearAnchor = add(
		startOf(selected, 'year'),
		yearCursor - selected.year,
		'year'
	)
	const months = Array.from({ length: 12 }, (_, idx) =>
		add(yearAnchor, idx, 'month')
	)

	return (
		<div data-ilamy-part="mini-calendar" data-slot="month-grid">
			<div data-ilamy-part="picker-nav">
				<button
					aria-label="Previous year"
					data-ilamy-part="btn"
					onClick={() => setYearCursor((year) => year - 1)}
					type="button"
				>
					<ChevronLeftIcon size={14} />
				</button>
				<span data-ilamy-part="picker-title">{yearCursor}</span>
				<button
					aria-label="Next year"
					data-ilamy-part="btn"
					onClick={() => setYearCursor((year) => year + 1)}
					type="button"
				>
					<ChevronRightIcon size={14} />
				</button>
			</div>
			<div data-cols="3" data-ilamy-part="picker-grid">
				{months.map((month) => {
					const isSelected =
						month.year === selected.year && month.month === selected.month
					return (
						<button
							data-ilamy-part="picker-cell"
							data-selected={isSelected ? 'true' : undefined}
							key={month.month}
							onClick={() =>
								onSelect(
									withTime(month, {
										hour: selected.hour,
										minute: selected.minute,
										second: selected.second,
										millisecond: selected.millisecond,
									})
								)
							}
							type="button"
						>
							{formatDate(month, { month: 'short' }, locale)}
						</button>
					)
				})}
			</div>
		</div>
	)
}

export const YearPickerGrid = ({
	selected,
	onSelect,
}: {
	selected: ZonedDate
	onSelect: (yearDate: ZonedDate) => void
}) => {
	const [decadeStart, setDecadeStart] = useState(
		Math.floor(selected.year / 12) * 12
	)
	const years = Array.from({ length: 12 }, (_, idx) => decadeStart + idx)

	return (
		<div data-ilamy-part="mini-calendar" data-slot="year-grid">
			<div data-ilamy-part="picker-nav">
				<button
					aria-label="Previous years"
					data-ilamy-part="btn"
					onClick={() => setDecadeStart((startYear) => startYear - 12)}
					type="button"
				>
					<ChevronLeftIcon size={14} />
				</button>
				<span data-ilamy-part="picker-title">
					{decadeStart} - {decadeStart + 11}
				</span>
				<button
					aria-label="Next years"
					data-ilamy-part="btn"
					onClick={() => setDecadeStart((startYear) => startYear + 12)}
					type="button"
				>
					<ChevronRightIcon size={14} />
				</button>
			</div>
			<div data-cols="3" data-ilamy-part="picker-grid">
				{years.map((year) => (
					<button
						data-ilamy-part="picker-cell"
						data-selected={year === selected.year ? 'true' : undefined}
						key={year}
						onClick={() =>
							onSelect(add(selected, year - selected.year, 'year'))
						}
						type="button"
					>
						{year}
					</button>
				))}
			</div>
		</div>
	)
}
