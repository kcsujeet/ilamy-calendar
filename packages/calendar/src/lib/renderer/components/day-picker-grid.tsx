/** @jsxImportSource preact */
import { useRef, useState } from 'preact/hooks'
import {
	add,
	dayKey,
	formatDate,
	getMonthDays,
	getWeekDays,
	isSameDay,
	startOf,
	toOffsetIso,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'

export const DayPickerGrid = ({
	selected,
	locale,
	firstDayOfWeek,
	highlightedWeek = false,
	onSelect,
}: {
	selected: ZonedDate
	locale: string
	firstDayOfWeek: number
	highlightedWeek?: boolean
	onSelect: (day: ZonedDate) => void
}) => {
	const gridRef = useRef<HTMLDivElement>(null)
	const [cursorMonth, setCursorMonth] = useState(() =>
		startOf(selected, 'month')
	)
	const gridStart = startOf(
		getMonthDays(cursorMonth).at(0) ?? cursorMonth,
		'week',
		firstDayOfWeek
	)
	const days: ZonedDate[] = []
	for (let i = 0; i < 42; i += 1) {
		days.push(add(gridStart, i, 'day'))
	}
	const weeks: ZonedDate[][] = []
	for (let row = 0; row < 6; row += 1) {
		weeks.push(days.slice(row * 7, row * 7 + 7))
	}
	const weekLabels = getWeekDays(cursorMonth, firstDayOfWeek).map((day) =>
		formatDate(day, { weekday: 'narrow' }, locale)
	)
	const highlightedIsoDates: string[] = []
	if (highlightedWeek) {
		for (const day of getWeekDays(selected, firstDayOfWeek)) {
			highlightedIsoDates.push(toOffsetIso(day).slice(0, 10))
		}
	}
	const weekSet = new Set(highlightedIsoDates)

	const handleGridKeyDown = (evt: KeyboardEvent, index: number) => {
		const offsets: Record<string, number> = {
			ArrowRight: 1,
			ArrowLeft: -1,
			ArrowDown: 7,
			ArrowUp: -7,
		}
		const delta = offsets[evt.key]
		if (!delta) return
		const nextIdx = index + delta
		if (nextIdx < 0 || nextIdx >= days.length) return
		evt.preventDefault()
		const nextKey = dayKey(days[nextIdx])
		gridRef.current
			?.querySelector<HTMLButtonElement>(`button[data-day-key="${nextKey}"]`)
			?.focus()
	}

	return (
		<div data-ilamy-part="mini-calendar" data-slot="calendar">
			<div data-ilamy-part="picker-nav">
				<button
					aria-label="Previous month"
					data-ilamy-part="btn"
					onClick={() => setCursorMonth(add(cursorMonth, -1, 'month'))}
					type="button"
				>
					<ChevronLeftIcon size={14} />
				</button>
				<span data-ilamy-part="picker-title">
					{formatDate(cursorMonth, { month: 'long', year: 'numeric' }, locale)}
				</span>
				<button
					aria-label="Next month"
					data-ilamy-part="btn"
					onClick={() => setCursorMonth(add(cursorMonth, 1, 'month'))}
					type="button"
				>
					<ChevronRightIcon size={14} />
				</button>
			</div>
			<div data-ilamy-part="picker-grid-wrap" ref={gridRef}>
				<table role="grid" tabIndex={-1}>
					<thead>
						<tr>
							{weekLabels.map((lbl, idx) => (
								<th
									data-ilamy-part="year-weekday"
									key={rendererKeys.key.weekdayCol(lbl, idx)}
									scope="col"
								>
									{lbl}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{weeks.map((week, rowIdx) => {
							const isSelectedWeek =
								highlightedWeek &&
								week.some((day) => weekSet.has(toOffsetIso(day).slice(0, 10)))
							return (
								<tr
									data-ilamy-part="picker-week"
									data-selected-week={isSelectedWeek ? 'true' : undefined}
									data-week-hover={highlightedWeek ? 'true' : undefined}
									key={dayKey(week[0])}
								>
									{week.map((day, colIdx) => {
										const isSelected = isSameDay(day, selected)
										const inWeek = weekSet.has(toOffsetIso(day).slice(0, 10))
										const isOutside = day.month !== cursorMonth.month
										const key = dayKey(day)
										return (
											<td
												data-outside={isOutside ? 'true' : 'false'}
												key={toOffsetIso(day)}
											>
												<button
													aria-label={formatDate(
														day,
														{
															weekday: 'long',
															month: 'long',
															day: 'numeric',
															year: 'numeric',
														},
														locale
													)}
													aria-pressed={isSelected}
													data-day-key={key}
													data-ilamy-part="picker-cell"
													data-outside-month={isOutside ? 'true' : undefined}
													data-selected={
														isSelected || inWeek ? 'true' : undefined
													}
													onClick={() => onSelect(day)}
													onKeyDown={(evt) =>
														handleGridKeyDown(evt, rowIdx * 7 + colIdx)
													}
													type="button"
												>
													{day.day}
												</button>
											</td>
										)
									})}
								</tr>
							)
						})}
					</tbody>
				</table>
			</div>
		</div>
	)
}
