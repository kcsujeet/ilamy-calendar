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
				'--ilamy-background': theme.palette.background.paper,
				'--ilamy-foreground': theme.palette.text.primary,
				'--ilamy-card': theme.palette.background.default,
				'--ilamy-muted':
					theme.palette.mode === 'dark'
						? theme.palette.background.default
						: theme.palette.grey[100],
				'--ilamy-muted-foreground': theme.palette.text.secondary,
				'--ilamy-border': theme.palette.divider,
				'--ilamy-primary': theme.palette.primary.main,
				'--ilamy-primary-foreground': theme.palette.primary.contrastText,
				'--ilamy-destructive': theme.palette.error.main,
				'--ilamy-radius': radius,
				'--ilamy-font-sans': theme.typography.fontFamily ?? 'inherit',
				colorScheme: theme.palette.mode,
			},
		},
	}
}
