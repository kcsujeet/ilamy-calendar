import { formatDate, fromFields, type ZonedDate } from '@ilamy/calendar'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

const NAV_BTN =
	'inline-flex size-7 items-center justify-center rounded border border-border bg-background text-foreground hover:bg-muted cursor-pointer transition-colors'
const CELL_BASE =
	'w-full rounded py-1.5 text-xs font-medium cursor-pointer transition-colors'

export function MonthPickerSection({
	selected,
	locale,
	onPick,
}: {
	selected: ZonedDate
	locale: string
	onPick: (picked: ZonedDate) => void
}) {
	const [cursorYear, setCursorYear] = useState(selected.year)
	const months = Array.from({ length: 12 }, (_, idx) =>
		fromFields(
			{ year: cursorYear, month: idx + 1, day: 1 },
			selected.timeZoneId
		)
	)

	return (
		<div className="w-56 select-none" data-testid="header-date-picker-grid">
			<div className="mb-2 flex items-center justify-between gap-2">
				<button
					aria-label="Previous year"
					className={NAV_BTN}
					onClick={() => setCursorYear((year) => year - 1)}
					type="button"
				>
					<ChevronLeft className="size-3.5" />
				</button>
				<span className="text-sm font-semibold text-foreground">
					{cursorYear}
				</span>
				<button
					aria-label="Next year"
					className={NAV_BTN}
					onClick={() => setCursorYear((year) => year + 1)}
					type="button"
				>
					<ChevronRight className="size-3.5" />
				</button>
			</div>

			<div className="grid grid-cols-3 gap-1">
				{months.map((month) => {
					const isSelected =
						month.year === selected.year && month.month === selected.month
					let tone = 'text-foreground hover:bg-muted'
					if (isSelected) tone = 'bg-primary text-primary-foreground'
					return (
						<button
							aria-pressed={isSelected}
							className={`${CELL_BASE} ${tone}`}
							key={month.month}
							onClick={() => onPick(month)}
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

export function YearPickerSection({
	selected,
	onPick,
}: {
	selected: ZonedDate
	onPick: (picked: ZonedDate) => void
}) {
	const [startYear, setStartYear] = useState(
		() => Math.floor(selected.year / 12) * 12
	)
	const years = Array.from({ length: 12 }, (_, idx) => startYear + idx)

	return (
		<div className="w-56 select-none" data-testid="header-date-picker-grid">
			<div className="mb-2 flex items-center justify-between gap-2">
				<button
					aria-label="Previous 12 years"
					className={NAV_BTN}
					onClick={() => setStartYear((year) => year - 12)}
					type="button"
				>
					<ChevronLeft className="size-3.5" />
				</button>
				<span className="text-sm font-semibold text-foreground">
					{startYear} – {startYear + 11}
				</span>
				<button
					aria-label="Next 12 years"
					className={NAV_BTN}
					onClick={() => setStartYear((year) => year + 12)}
					type="button"
				>
					<ChevronRight className="size-3.5" />
				</button>
			</div>

			<div className="grid grid-cols-3 gap-1">
				{years.map((year) => {
					const isSelected = year === selected.year
					let tone = 'text-foreground hover:bg-muted'
					if (isSelected) tone = 'bg-primary text-primary-foreground'
					return (
						<button
							aria-pressed={isSelected}
							className={`${CELL_BASE} ${tone}`}
							key={year}
							onClick={() =>
								onPick(
									fromFields({ year, month: 1, day: 1 }, selected.timeZoneId)
								)
							}
							type="button"
						>
							{year}
						</button>
					)
				})}
			</div>
		</div>
	)
}
