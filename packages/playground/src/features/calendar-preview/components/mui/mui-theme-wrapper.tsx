import type { CalendarThemeAdapter } from '@ilamy/calendar/react'
import {
	createTheme,
	ThemeProvider as MuiThemeProvider,
	type Theme,
} from '@mui/material/styles'
import { type ReactNode, useMemo } from 'react'
import type { ThemeAccent } from '@/types/settings-form.types'
import { THEME_ACCENTS } from '@/constants/themes.constants'
import {
	MuiEventFormSlot,
	MuiMoreEventsDialogSlot,
	MuiRecurrenceScopeDialogSlot,
} from './mui-dialog-slots'
import { MuiHeaderSlot } from './mui-header-slot'

/** Maps a MUI Theme object purely into `--ilamy-*` CSS variables (zero calendar dependency). */
const buildMuiCssVars = (theme: Theme): Record<string, string> => {
	let mutedBg = theme.palette.grey[100]
	if (theme.palette.mode === 'dark') {
		mutedBg = theme.palette.background.default
	}
	let borderRadius = String(theme.shape.borderRadius)
	if (typeof theme.shape.borderRadius === 'number') {
		borderRadius = `${theme.shape.borderRadius}px`
	}
	return {
		'--ilamy-background': theme.palette.background.paper,
		'--ilamy-foreground': theme.palette.text.primary,
		'--ilamy-card': theme.palette.background.default,
		'--ilamy-muted': mutedBg,
		'--ilamy-muted-foreground': theme.palette.text.secondary,
		'--ilamy-border': theme.palette.divider,
		'--ilamy-primary': theme.palette.primary.main,
		'--ilamy-primary-foreground': theme.palette.primary.contrastText,
		'--ilamy-destructive': theme.palette.error.main,
		'--ilamy-radius': borderRadius,
		'--ilamy-font-sans': theme.typography.fontFamily ?? 'inherit',
		'--background': theme.palette.background.paper,
		'--foreground': theme.palette.text.primary,
		'--card': theme.palette.background.paper,
		'--card-foreground': theme.palette.text.primary,
		'--popover': theme.palette.background.paper,
		'--popover-foreground': theme.palette.text.primary,
		'--primary': theme.palette.primary.main,
		'--primary-foreground': theme.palette.primary.contrastText,
		'--secondary': mutedBg,
		'--secondary-foreground': theme.palette.text.primary,
		'--muted': mutedBg,
		'--muted-foreground': theme.palette.text.secondary,
		'--accent': theme.palette.action.hover,
		'--accent-foreground': theme.palette.text.primary,
		'--destructive': theme.palette.error.main,
		'--border': theme.palette.divider,
		'--input': theme.palette.divider,
		'--ring': theme.palette.primary.main,
		colorScheme: theme.palette.mode,
	}
}

interface MuiThemeWrapperProps {
	mode: 'light' | 'dark'
	accent: ThemeAccent
	applyThemeVars: boolean
	children: (
		muiVarsAdapter: CalendarThemeAdapter | undefined,
		muiSlots: {
			header: typeof MuiHeaderSlot
			eventForm: typeof MuiEventFormSlot
			moreEventsDialog: typeof MuiMoreEventsDialogSlot
			recurrenceScopeDialog: typeof MuiRecurrenceScopeDialogSlot
		}
	) => ReactNode
}

export function MuiThemeWrapper({
	mode,
	accent,
	applyThemeVars,
	children,
}: MuiThemeWrapperProps) {
	const palette = THEME_ACCENTS[accent]
	let primaryMain = mode === 'dark' ? palette.primaryDark : palette.primary
	if (accent === 'default') {
		primaryMain = mode === 'dark' ? '#90caf9' : '#1976d2'
	}
	const muiTheme = useMemo(
		() =>
			createTheme({
				palette: { mode, primary: { main: primaryMain } },
				shape: { borderRadius: 10 },
				typography: { fontFamily: 'inherit' },
			}),
		[mode, primaryMain]
	)
	const adapter = useMemo<CalendarThemeAdapter | undefined>(() => {
		if (!applyThemeVars) return undefined
		return {
			unstyled: false,
			slotProps: {
				root: {
					style: {
						...buildMuiCssVars(muiTheme),
						fontFamily: muiTheme.typography.fontFamily,
					},
				},
			},
		}
	}, [applyThemeVars, muiTheme])

	const muiSlots = useMemo(
		() => ({
			header: MuiHeaderSlot,
			eventForm: MuiEventFormSlot,
			moreEventsDialog: MuiMoreEventsDialogSlot,
			recurrenceScopeDialog: MuiRecurrenceScopeDialogSlot,
		}),
		[]
	)

	return (
		<MuiThemeProvider theme={muiTheme}>
			{children(adapter, muiSlots)}
		</MuiThemeProvider>
	)
}
