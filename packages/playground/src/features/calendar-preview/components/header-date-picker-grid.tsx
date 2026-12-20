import {
	add,
	dayKey,
	formatDate,
	getMonthDays,
	getWeekDays,
	isSameDay,
	now,
	parseDate,
	startOf,
	toOffsetIso,
	type ZonedDate,
} from '@ilamy/calendar'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import {
	MonthPickerSection,
	YearPickerSection,
} from './header-date-picker-sections'

interface HeaderDatePickerGridProps {
	view: string
	currentDate: string
	timezone: string
	locale: string
	onSelectDate: (iso: string) => void
}

const NAV_BTN =
	'inline-flex size-7 items-center justify-center rounded border border-border bg-background text-foreground hover:bg-muted cursor-pointer transition-colors'
const CELL_BASE =
	'w-full rounded py-1.5 text-xs font-medium cursor-pointer transition-colors'

function DayPickerSection({
	selected,
	highlightedWeek,
	locale,
	onPick,
}: {
	selected: ZonedDate
	highlightedWeek: boolean
	locale: string
	onPick: (picked: ZonedDate) => void
}) {
	const [cursorMonth, setCursorMonth] = useState(() =>
		startOf(selected, 'month')
	)
	const gridStart = startOf(
		getMonthDays(cursorMonth).at(0) ?? cursorMonth,
		'week',
		0
	)
	const days: ZonedDate[] = []
	for (let i = 0; i < 42; i += 1) {
		days.push(add(gridStart, i, 'day'))
	}
	const weeks: ZonedDate[][] = []
	for (let row = 0; row < 6; row += 1) {
		weeks.push(days.slice(row * 7, row * 7 + 7))
	}
	const weekLabels = getWeekDays(cursorMonth, 0).map((day) =>
		formatDate(day, { weekday: 'narrow' }, locale)
	)
	const highlightedIsoDates: string[] = []
	if (highlightedWeek) {
		for (const day of getWeekDays(selected, 0)) {
			highlightedIsoDates.push(toOffsetIso(day).slice(0, 10))
		}
	}
	const weekSet = new Set(highlightedIsoDates)

	return (
		<div className="w-64 select-none" data-testid="header-date-picker-grid">
			<div className="mb-2 flex items-center justify-between gap-2">
				<button
					aria-label="Previous month"
					className={NAV_BTN}
					onClick={() => setCursorMonth(add(cursorMonth, -1, 'month'))}
					type="button"
				>
					<ChevronLeft className="size-3.5" />
				</button>
				<span className="text-sm font-semibold text-foreground">
					{formatDate(cursorMonth, { month: 'long', year: 'numeric' }, locale)}
				</span>
				<button
					aria-label="Next month"
					className={NAV_BTN}
					onClick={() => setCursorMonth(add(cursorMonth, 1, 'month'))}
					type="button"
				>
					<ChevronRight className="size-3.5" />
				</button>
			</div>

			<div className="text-center">
				<div className="grid grid-cols-7 gap-0.5">
					{weekLabels.map((lbl, idx) => (
						<div
							className="py-1 text-[11px] font-medium text-muted-foreground"
							key={`${lbl}-${String(idx)}`}
						>
							{lbl}
						</div>
					))}
				</div>
				<div className="space-y-0.5">
					{weeks.map((week) => {
						const isSelectedWeek =
							highlightedWeek &&
							week.some((day) => weekSet.has(toOffsetIso(day).slice(0, 10)))
						let rowClass = 'grid grid-cols-7 gap-0.5'
						if (highlightedWeek) {
							rowClass = 'group/week grid grid-cols-7'
							if (isSelectedWeek) rowClass = 'grid grid-cols-7'
						}
						return (
							<div
								className={rowClass}
								data-selected-week={isSelectedWeek ? 'true' : undefined}
								data-week-hover={highlightedWeek ? 'true' : undefined}
								key={dayKey(week[0])}
							>
								{week.map((day) => {
									const isSelected =
										isSameDay(day, selected) ||
										weekSet.has(toOffsetIso(day).slice(0, 10))
									const isOutside = day.month !== cursorMonth.month
									let shapeClass = CELL_BASE
									let hoverClass = 'hover:bg-muted'
									if (highlightedWeek) {
										shapeClass =
											'w-full py-1.5 text-xs font-medium cursor-pointer transition-colors rounded-none first:rounded-l last:rounded-r'
										hoverClass = 'group-hover/week:bg-muted'
									}
									let tone = `text-foreground ${hoverClass}`
									if (isSelected) {
										tone = 'bg-primary text-primary-foreground'
									} else if (isOutside) {
										tone = `text-muted-foreground ${hoverClass}`
									}
									return (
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
											className={`${shapeClass} ${tone}`}
											data-day-key={dayKey(day)}
											key={toOffsetIso(day)}
											onClick={() => onPick(day)}
											type="button"
										>
											{day.day}
										</button>
									)
								})}
							</div>
						)
					})}
				</div>
			</div>
		</div>
	)
}

/** Shared Temporal-powered date/month/year selector used inside header Popover slots. */
export function HeaderDatePickerGrid({
	view,
	currentDate,
	timezone,
	locale,
	onSelectDate,
}: HeaderDatePickerGridProps) {
	const selected = parseDate(currentDate, timezone) ?? now(timezone)
	const handlePick = (picked: ZonedDate) => onSelectDate(toOffsetIso(picked))

	if (view === 'year') {
		return <YearPickerSection onPick={handlePick} selected={selected} />
	}
	if (view === 'month') {
		return (
			<MonthPickerSection
				locale={locale}
				onPick={handlePick}
				selected={selected}
			/>
		)
	}
	return (
		<DayPickerSection
			highlightedWeek={view === 'week'}
			locale={locale}
			onPick={handlePick}
			selected={selected}
		/>
	)
}
