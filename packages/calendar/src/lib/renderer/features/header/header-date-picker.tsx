/** @jsxImportSource preact */
import { useCallback, useRef, useState } from 'preact/hooks'
import {
	type CalendarOwnerState,
	type CalendarSlotProps,
	now,
	parseDate,
	toOffsetIso,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { ChevronDownIcon } from '@/lib/renderer/components/icons'
import { DayPickerGrid } from '@/lib/renderer/components/day-picker-grid'
import {
	MonthPickerGrid,
	PopoverShell,
	YearPickerGrid,
} from '@/lib/renderer/components/mini-calendar'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'

interface HeaderDatePickerProps {
	title: string
	compactTitle?: string
	currentDateIso: string
	view: string
	timezone: string
	locale: string
	firstDayOfWeek: number
	slotProps?: CalendarSlotProps
	ownerState: CalendarOwnerState
	onSelectDate: (iso: string) => void
}

const DatePickerContent = ({
	view,
	selected,
	locale,
	firstDayOfWeek,
	onSelect,
}: {
	view: string
	selected: ZonedDate
	locale: string
	firstDayOfWeek: number
	onSelect: (picked: ZonedDate) => void
}) => {
	if (view === 'year') {
		return <YearPickerGrid onSelect={onSelect} selected={selected} />
	}
	if (view === 'month') {
		return (
			<MonthPickerGrid
				locale={locale}
				onSelect={onSelect}
				selected={selected}
			/>
		)
	}
	return (
		<DayPickerGrid
			firstDayOfWeek={firstDayOfWeek}
			highlightedWeek={view === 'week'}
			locale={locale}
			onSelect={onSelect}
			selected={selected}
		/>
	)
}

const HeaderTitleLabel = ({
	title,
	compactTitle,
}: {
	title: string
	compactTitle?: string
}) => {
	const hasCompact = Boolean(compactTitle && compactTitle !== title)
	return (
		<span
			data-compact-title={hasCompact ? compactTitle : undefined}
			data-ilamy-part="title-label"
		>
			<span data-ilamy-part={hasCompact ? 'title-full' : undefined}>
				{title}
			</span>
		</span>
	)
}

/** Clickable period title button that opens a view-appropriate date/month/year popover. */
export const HeaderDatePicker = ({
	title,
	compactTitle,
	currentDateIso,
	view,
	timezone,
	locale,
	firstDayOfWeek,
	slotProps,
	ownerState,
	onSelectDate,
}: HeaderDatePickerProps) => {
	const [open, setOpen] = useState(false)
	const triggerRef = useRef<HTMLButtonElement>(null)
	const titleSlot = buildSlotProps(slotProps, 'navButton', ownerState)
	const current = parseDate(currentDateIso, timezone) ?? now(timezone)
	const handleClose = useCallback(() => setOpen(false), [])
	const handlePick = (picked: ZonedDate) => {
		onSelectDate(toOffsetIso(picked))
		setOpen(false)
	}
	const hasCompactTitle = Boolean(compactTitle && compactTitle !== title)
	const popoverMinWidth = view === 'day' || view === 'week' ? 260 : 220

	return (
		<>
			<button
				aria-expanded={open}
				aria-haspopup="dialog"
				aria-label={hasCompactTitle ? title : undefined}
				className={titleSlot.className}
				data-ilamy-slot="nav-button"
				data-part="title"
				data-testid="calendar-title"
				onClick={() => setOpen((prev) => !prev)}
				ref={triggerRef}
				style={titleSlot.style}
				type="button"
			>
				<HeaderTitleLabel compactTitle={compactTitle} title={title} />
				<ChevronDownIcon opacity={0.5} size={16} />
			</button>
			<PopoverShell
				anchorRef={triggerRef}
				minWidth={popoverMinWidth}
				onClose={handleClose}
				open={open}
			>
				<DatePickerContent
					firstDayOfWeek={firstDayOfWeek}
					locale={locale}
					onSelect={handlePick}
					selected={current}
					view={view}
				/>
			</PopoverShell>
		</>
	)
}
