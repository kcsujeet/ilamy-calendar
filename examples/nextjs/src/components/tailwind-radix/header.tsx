'use client'

import {
	formatDate,
	fromFields,
	type HeaderSlotContext,
	now,
	parseDate,
	toOffsetIso,
} from '@ilamy/calendar'
import * as Popover from '@radix-ui/react-popover'
import { useState } from 'react'

export function RadixHeader({
	title,
	currentDate,
	locale,
	timezone,
	view,
	views,
	prevPeriod,
	nextPeriod,
	today,
	selectDate,
	setView,
	openEventForm,
	t,
}: HeaderSlotContext) {
	const activeDate = parseDate(currentDate, timezone) ?? now(timezone)
	const [open, setOpen] = useState(false)
	const [pickerYear, setPickerYear] = useState(activeDate.year)

	const months = Array.from({ length: 12 }, (_, idx) =>
		fromFields(
			{ year: pickerYear, month: idx + 1, day: 1 },
			activeDate.timeZoneId
		)
	)

	const handleOpenChange = (nextOpen: boolean) => {
		if (nextOpen) setPickerYear(activeDate.year)
		setOpen(nextOpen)
	}

	return (
		<div
			className="flex w-full flex-wrap items-center justify-between gap-2"
			data-testid="calendar-header"
		>
			<div className="flex items-center gap-2">
				<button
					aria-label="Previous"
					className="h-9 rounded-md border border-border px-2.5 text-sm hover:bg-muted"
					onClick={prevPeriod}
					type="button"
				>
					&lt;
				</button>
				<button
					aria-label="Next"
					className="h-9 rounded-md border border-border px-2.5 text-sm hover:bg-muted"
					onClick={nextPeriod}
					type="button"
				>
					&gt;
				</button>
				<button
					className="h-9 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
					onClick={today}
					type="button"
				>
					{t('today')}
				</button>
				<Popover.Root onOpenChange={handleOpenChange} open={open}>
					<Popover.Trigger asChild>
						<button
							className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-semibold hover:bg-muted"
							type="button"
						>
							<span>{title}</span>
							<span aria-hidden="true" className="text-xs text-muted-foreground">
								▾
							</span>
						</button>
					</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content
							align="start"
							className="z-50 w-56 rounded-lg border border-border bg-background p-3 text-sm shadow-lg"
							sideOffset={6}
						>
							<div className="mb-2 flex items-center justify-between">
								<button
									aria-label="Previous year"
									className="h-7 w-7 rounded border border-border text-xs hover:bg-muted"
									onClick={() => setPickerYear((y) => y - 1)}
									type="button"
								>
									&lt;
								</button>
								<span className="font-semibold">{pickerYear}</span>
								<button
									aria-label="Next year"
									className="h-7 w-7 rounded border border-border text-xs hover:bg-muted"
									onClick={() => setPickerYear((y) => y + 1)}
									type="button"
								>
									&gt;
								</button>
							</div>
							<div className="grid grid-cols-3 gap-1">
								{months.map((monthDate) => {
									const isSelected =
										monthDate.year === activeDate.year &&
										monthDate.month === activeDate.month
									return (
										<button
											className={`rounded px-2 py-1.5 text-xs font-medium ${
												isSelected
													? 'bg-primary text-primary-foreground'
													: 'hover:bg-muted'
											}`}
											key={monthDate.month}
											onClick={() => {
												selectDate(toOffsetIso(monthDate))
												setOpen(false)
											}}
											type="button"
										>
											{formatDate(monthDate, { month: 'short' }, locale)}
										</button>
									)
								})}
							</div>
						</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			</div>

			<div className="flex items-center gap-2">
				<div className="inline-flex rounded-md bg-muted p-0.5">
					{views.map((item) => (
						<button
							className={`h-8 rounded-sm px-2.5 text-sm font-medium capitalize ${
								view === item
									? 'bg-background text-foreground shadow-xs'
									: 'text-muted-foreground hover:text-foreground'
							}`}
							key={item}
							onClick={() => setView(item)}
							type="button"
						>
							{t(item)}
						</button>
					))}
				</div>
				<button
					className="h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
					data-testid="new-event-button"
					onClick={() => openEventForm()}
					type="button"
				>
					+ {t('new')}
				</button>
			</div>
		</div>
	)
}
