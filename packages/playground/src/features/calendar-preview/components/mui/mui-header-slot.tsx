import type { CalendarView, HeaderSlotContext } from '@ilamy/calendar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonGroup from '@mui/material/ButtonGroup'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Popover from '@mui/material/Popover'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import {
	CalendarCheck,
	Check,
	ChevronDown,
	MoreHorizontal,
	Plus,
} from 'lucide-react'
import { useContext, useState } from 'react'
import { HeaderDatePickerGrid } from '../header-date-picker-grid'
import { SlotPreviewOptionsContext } from '@/features/calendar-preview/contexts/primitive-slot.context'
import { VIEW_ICONS } from '@/features/calendar-preview/constants/primitive-slot.constants'
export function MuiHeaderSlot({
	currentDate,
	locale,
	timezone,
	title,
	view,
	views,
	nextPeriod,
	prevPeriod,
	selectDate,
	today,
	setView,
	openEventForm,
	t,
}: HeaderSlotContext) {
	const { hideNewButton } = useContext(SlotPreviewOptionsContext)
	const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
	const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLButtonElement | null>(
		null
	)
	const [overflowAnchorEl, setOverflowAnchorEl] =
		useState<HTMLButtonElement | null>(null)
	const pickerOpen = Boolean(anchorEl)
	const menuOpen = Boolean(menuAnchorEl)
	const overflowOpen = Boolean(overflowAnchorEl)
	const ActiveViewIcon = VIEW_ICONS[view]

	return (
		<Box
			data-component-library="mui"
			data-ilamy-slot="toolbar"
			sx={{ minHeight: 36 }}
		>
			<Box data-ilamy-slot="nav-group">
				<ButtonGroup
					size="small"
					sx={{
						height: 36,
						'& .MuiButton-root': { minWidth: 36, height: 36, px: 1 },
					}}
					variant="outlined"
				>
					<Button aria-label="Previous" onClick={prevPeriod}>
						‹
					</Button>
					<Button aria-label="Next" onClick={nextPeriod}>
						›
					</Button>
				</ButtonGroup>
				<Button
					data-ilamy-part="today-btn"
					onClick={today}
					size="small"
					sx={{
						height: 36,
						textTransform: 'none',
						fontWeight: 500,
						display: 'none',
						'@container ilamy-header (min-width: 32rem)': {
							display: 'inline-flex',
						},
					}}
					variant="outlined"
				>
					{t('today')}
				</Button>
				<Button
					aria-expanded={pickerOpen}
					aria-haspopup="dialog"
					data-part="title"
					data-testid="calendar-title"
					endIcon={<ChevronDown size={14} />}
					onClick={(evt) => setAnchorEl(evt.currentTarget)}
					size="small"
					sx={{
						height: 36,
						minWidth: 0,
						justifyContent: 'flex-start',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
						textTransform: 'none',
						fontWeight: 500,
					}}
					variant="outlined"
				>
					<span
						style={{
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
							minWidth: 0,
						}}
					>
						{title}
					</span>
				</Button>
				<Popover
					anchorEl={anchorEl}
					anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
					onClose={() => setAnchorEl(null)}
					open={pickerOpen}
					slotProps={{
						paper: {
							'data-testid': 'mui-date-picker-popover',
							sx: { mt: 0.75, padding: 1.5 },
						} as Record<string, unknown>,
					}}
				>
					<HeaderDatePickerGrid
						currentDate={currentDate}
						locale={locale}
						onSelectDate={(iso) => {
							selectDate(iso)
							setAnchorEl(null)
						}}
						timezone={timezone}
						view={view}
					/>
				</Popover>
			</Box>

			<Box data-ilamy-slot="actions-group">
				<Box
					data-ilamy-slot="view-switcher"
					sx={{ bgcolor: 'transparent', padding: 0 }}
				>
					<ToggleButtonGroup
						aria-label="View"
						exclusive
						onChange={(_event, next: CalendarView | null) => {
							if (next) setView(next)
						}}
						role="group"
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
							<ToggleButton
								aria-pressed={view === item}
								data-testid={`view-btn-${item}`}
								key={item}
								value={item}
							>
								{t(item)}
							</ToggleButton>
						))}
					</ToggleButtonGroup>
				</Box>
				<Box data-ilamy-part="view-menu">
					<Button
						aria-expanded={menuOpen}
						aria-haspopup="menu"
						data-testid="view-menu-btn"
						endIcon={<ChevronDown size={14} />}
						onClick={(evt) => setMenuAnchorEl(evt.currentTarget)}
						size="small"
						sx={{
							height: 36,
							gap: 0.75,
							textTransform: 'none',
							fontWeight: 500,
						}}
						variant="outlined"
					>
						{ActiveViewIcon && (
							<span data-ilamy-part="view-menu-trigger-icon">
								<ActiveViewIcon aria-hidden="true" size={16} />
							</span>
						)}
						{t(view)}
					</Button>
					<Popover
						anchorEl={menuAnchorEl}
						anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
						onClose={() => setMenuAnchorEl(null)}
						open={menuOpen}
						transformOrigin={{ vertical: 'top', horizontal: 'right' }}
					>
						<List dense role="menu" sx={{ minWidth: 160, padding: 0.5 }}>
							{views.map((item) => {
								const Icon = VIEW_ICONS[item]
								return (
									<ListItemButton
										data-testid={`view-menu-item-${item}`}
										key={item}
										onClick={() => {
											setView(item)
											setMenuAnchorEl(null)
										}}
										role="menuitemradio"
										selected={view === item}
										sx={{ borderRadius: 1, gap: 1 }}
									>
										{Icon && <Icon aria-hidden="true" size={16} />}
										<ListItemText primary={t(item)} />
										{view === item && <Check aria-hidden="true" size={16} />}
									</ListItemButton>
								)
							})}
						</List>
					</Popover>
				</Box>
				{!hideNewButton && (
					<Button
						aria-label={t('new')}
						data-testid="new-event-btn"
						onClick={() => openEventForm()}
						size="small"
						sx={{
							height: 36,
							minWidth: 36,
							px: 1.5,
							gap: 0.75,
							textTransform: 'none',
							fontWeight: 500,
						}}
						variant="contained"
					>
						<Plus size={16} />
						<span data-ilamy-part="new-btn-label">{t('new')}</span>
					</Button>
				)}
				<Box data-ilamy-part="overflow-menu">
					<Button
						aria-expanded={overflowOpen}
						aria-haspopup="menu"
						aria-label="More actions"
						data-testid="header-overflow-btn"
						onClick={(evt) => setOverflowAnchorEl(evt.currentTarget)}
						size="small"
						sx={{ height: 36, minWidth: 36, px: 1 }}
						variant="outlined"
					>
						<MoreHorizontal size={16} />
					</Button>
					<Popover
						anchorEl={overflowAnchorEl}
						anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
						onClose={() => setOverflowAnchorEl(null)}
						open={overflowOpen}
						transformOrigin={{ vertical: 'top', horizontal: 'right' }}
					>
						<List dense role="menu" sx={{ minWidth: 144, padding: 0.5 }}>
							<ListItemButton
								data-testid="overflow-today-btn"
								onClick={() => {
									today()
									setOverflowAnchorEl(null)
								}}
								role="menuitem"
								sx={{ borderRadius: 1, gap: 1 }}
							>
								<CalendarCheck aria-hidden="true" size={16} />
								<ListItemText primary={t('today')} />
							</ListItemButton>
						</List>
					</Popover>
				</Box>
			</Box>
		</Box>
	)
}

/** Material UI `Dialog` region slot for `slots.moreEventsDialog` in React. */
