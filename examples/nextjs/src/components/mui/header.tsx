'use client'

import {
	formatDate,
	fromFields,
	type HeaderSlotContext,
	now,
	parseDate,
	toOffsetIso,
} from '@ilamy/calendar'
import {
	Box,
	Button,
	ButtonGroup,
	Popover,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material'
import { type MouseEvent, useState } from 'react'

export function MuiHeader({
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
	const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
	const [pickerYear, setPickerYear] = useState(activeDate.year)

	const months = Array.from({ length: 12 }, (_, idx) =>
		fromFields(
			{ year: pickerYear, month: idx + 1, day: 1 },
			activeDate.timeZoneId
		)
	)

	const handleOpenPicker = (e: MouseEvent<HTMLButtonElement>) => {
		setPickerYear(activeDate.year)
		setAnchorEl(e.currentTarget)
	}

	return (
		<Box
			data-testid="calendar-header"
			sx={{
				width: '100%',
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: 1,
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<ButtonGroup
					size="small"
					sx={{
						height: 36,
						'& .MuiButton-root': { minWidth: 36, height: 36, px: 1 },
					}}
					variant="outlined"
				>
					<Button aria-label="Previous" onClick={prevPeriod}>
						&lt;
					</Button>
					<Button aria-label="Next" onClick={nextPeriod}>
						&gt;
					</Button>
				</ButtonGroup>
				<Button
					onClick={today}
					size="small"
					sx={{ height: 36, textTransform: 'none', fontWeight: 500 }}
					variant="outlined"
				>
					{t('today')}
				</Button>
				<Button
					onClick={handleOpenPicker}
					size="small"
					sx={{
						height: 36,
						textTransform: 'none',
						fontWeight: 600,
						gap: 0.75,
					}}
					variant="outlined"
				>
					<span>{title}</span>
					<Box aria-hidden="true" component="span" sx={{ fontSize: 11 }}>
						▾
					</Box>
				</Button>
				<Popover
					anchorEl={anchorEl}
					anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
					onClose={() => setAnchorEl(null)}
					open={Boolean(anchorEl)}
					slotProps={{ paper: { sx: { mt: 0.75, p: 1.5, width: 224 } } }}
				>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							mb: 1,
						}}
					>
						<Button
							aria-label="Previous year"
							onClick={() => setPickerYear((y) => y - 1)}
							size="small"
							sx={{ minWidth: 28, height: 28, p: 0 }}
							variant="outlined"
						>
							&lt;
						</Button>
						<Typography sx={{ fontWeight: 600 }} variant="body2">
							{pickerYear}
						</Typography>
						<Button
							aria-label="Next year"
							onClick={() => setPickerYear((y) => y + 1)}
							size="small"
							sx={{ minWidth: 28, height: 28, p: 0 }}
							variant="outlined"
						>
							&gt;
						</Button>
					</Box>
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: 'repeat(3, 1fr)',
							gap: 0.5,
						}}
					>
						{months.map((monthDate) => {
							const isSelected =
								monthDate.year === activeDate.year &&
								monthDate.month === activeDate.month
							return (
								<Button
									color={isSelected ? 'primary' : 'inherit'}
									key={monthDate.month}
									onClick={() => {
										selectDate(toOffsetIso(monthDate))
										setAnchorEl(null)
									}}
									size="small"
									sx={{ minWidth: 0, textTransform: 'none', py: 0.5 }}
									variant={isSelected ? 'contained' : 'text'}
								>
									{formatDate(monthDate, { month: 'short' }, locale)}
								</Button>
							)
						})}
					</Box>
				</Popover>
			</Box>

			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<ToggleButtonGroup
					exclusive
					onChange={(_, next) => {
						if (next) setView(next)
					}}
					size="small"
					sx={{
						height: 36,
						'& .MuiToggleButton-root': {
							height: 36,
							px: 1.5,
							textTransform: 'none',
						},
					}}
					value={view}
				>
					{views.map((item) => (
						<ToggleButton key={item} value={item}>
							{t(item)}
						</ToggleButton>
					))}
				</ToggleButtonGroup>
				<Button
					data-testid="new-event-button"
					onClick={() => openEventForm()}
					size="small"
					sx={{ height: 36, textTransform: 'none', fontWeight: 600 }}
					variant="contained"
				>
					+ {t('new')}
				</Button>
			</Box>
		</Box>
	)
}
