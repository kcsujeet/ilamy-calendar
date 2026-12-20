import type { CalendarSlotProps } from '@ilamy/calendar'

interface StylexTokenSet {
	background: string
	surface: string
	surfaceMuted: string
	border: string
	text: string
	textMuted: string
	primary: string
	primaryForeground: string
	todayBackground: string
	danger: string
	radius: string
	fontFamily: string
}

export const buildStylexTokenVars = (
	tokens: StylexTokenSet,
	mode: 'light' | 'dark'
): CalendarSlotProps => ({
	root: {
		style: {
			'--ilamy-background': tokens.background,
			'--ilamy-foreground': tokens.text,
			'--ilamy-card': tokens.surface,
			'--ilamy-muted': tokens.surfaceMuted,
			'--ilamy-muted-foreground': tokens.textMuted,
			'--ilamy-border': tokens.border,
			'--ilamy-primary': tokens.primary,
			'--ilamy-primary-foreground': tokens.primaryForeground,
			'--ilamy-destructive': tokens.danger,
			'--ilamy-radius': tokens.radius,
			'--ilamy-font-sans': tokens.fontFamily,
			'--background': tokens.background,
			'--foreground': tokens.text,
			'--card': tokens.surface,
			'--card-foreground': tokens.text,
			'--popover': tokens.background,
			'--popover-foreground': tokens.text,
			'--primary': tokens.primary,
			'--primary-foreground': tokens.primaryForeground,
			'--secondary': tokens.surfaceMuted,
			'--secondary-foreground': tokens.text,
			'--muted': tokens.surfaceMuted,
			'--muted-foreground': tokens.textMuted,
			'--accent': tokens.surfaceMuted,
			'--accent-foreground': tokens.text,
			'--destructive': tokens.danger,
			'--border': tokens.border,
			'--input': tokens.border,
			'--ring': tokens.primary,
			colorScheme: mode,
		},
	},
})
