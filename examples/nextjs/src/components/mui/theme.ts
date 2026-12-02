import type { CalendarSlotProps } from '@ilamy/calendar'
import type { createTheme } from '@mui/material'

export function muiThemeToSlotProps(
	theme: ReturnType<typeof createTheme>
): CalendarSlotProps {
	const radius =
		typeof theme.shape.borderRadius === 'number'
			? `${theme.shape.borderRadius}px`
			: String(theme.shape.borderRadius)

	return {
		root: {
			style: {
				'--ilamy-bg': theme.palette.background.paper,
				'--ilamy-fg': theme.palette.text.primary,
				'--ilamy-surface': theme.palette.background.default,
				'--ilamy-muted':
					theme.palette.mode === 'dark'
						? theme.palette.background.default
						: theme.palette.grey[100],
				'--ilamy-muted-fg': theme.palette.text.secondary,
				'--ilamy-border': theme.palette.divider,
				'--ilamy-primary': theme.palette.primary.main,
				'--ilamy-primary-fg': theme.palette.primary.contrastText,
				'--ilamy-danger': theme.palette.error.main,
				'--ilamy-radius': radius,
				'--ilamy-font': theme.typography.fontFamily ?? 'inherit',
				colorScheme: theme.palette.mode,
			},
		},
	}
}
