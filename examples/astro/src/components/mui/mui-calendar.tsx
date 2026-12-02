'use client'

import { IlamyCalendar } from '@ilamy/calendar/react'
import { createTheme, ThemeProvider, useTheme } from '@mui/material'
import { useMemo, useState } from 'react'
import { calendarPlugins, sampleEvents } from '../sample-data'
import { MuiEventForm } from './event-form'
import { MuiHeader } from './header'
import { muiThemeToSlotProps } from './theme'

function MuiCalendarInner({ useCustomSlots }: { useCustomSlots: boolean }) {
	const theme = useTheme()
	return (
		<div className="h-[600px] w-full">
			<IlamyCalendar
				dayMaxEvents={3}
				editable
				events={sampleEvents}
				nowIndicator
				onEventsChange={(change) => console.log(change)}
				plugins={calendarPlugins}
				slotProps={muiThemeToSlotProps(theme)}
				slots={
					useCustomSlots
						? { header: MuiHeader, eventForm: MuiEventForm }
						: undefined
				}
			/>
		</div>
	)
}

export function MuiCalendar() {
	const [mode, setMode] = useState<'light' | 'dark'>('light')
	const [useCustomSlots, setUseCustomSlots] = useState(true)
	const theme = useMemo(
		() =>
			createTheme({
				palette: {
					mode,
					primary: { main: mode === 'dark' ? '#90caf9' : '#1976d2' },
				},
				shape: { borderRadius: 8 },
				typography: { fontFamily: 'inherit' },
			}),
		[mode]
	)

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between gap-4">
				<p className="text-sm text-muted-foreground">
					Maps <code>@mui/material</code> theme tokens into{' '}
					<code>--ilamy-*</code> variables and uses MUI <code>Dialog</code>,{' '}
					<code>Popover</code>, and <code>ButtonGroup</code> slots (toggle off
					to use built-in UI).
				</p>
				<div className="flex shrink-0 items-center gap-2">
					<button
						className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
						data-testid="toggle-custom-slots"
						onClick={() => setUseCustomSlots((prev) => !prev)}
						type="button"
					>
						Custom Slots: {useCustomSlots ? 'On' : 'Off'}
					</button>
					<button
						className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
						onClick={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))}
						type="button"
					>
						{mode === 'light' ? 'MUI Dark' : 'MUI Light'}
					</button>
				</div>
			</div>
			<ThemeProvider theme={theme}>
				<MuiCalendarInner useCustomSlots={useCustomSlots} />
			</ThemeProvider>
		</div>
	)
}
