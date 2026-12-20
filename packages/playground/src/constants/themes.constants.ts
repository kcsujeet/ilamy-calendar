import type { ThemeAccent } from '@/types/settings-form.types'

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

export const STYLEX_LIGHT_TOKENS: StylexTokenSet = {
	background: '#ffffff',
	surface: '#f8fafc',
	surfaceMuted: '#f1f5f9',
	border: '#e2e8f0',
	text: '#0f172a',
	textMuted: '#475569',
	primary: '#2563eb',
	primaryForeground: '#ffffff',
	todayBackground: '#eff6ff',
	danger: '#ef4444',
	radius: '8px',
	fontFamily: 'inherit',
}

export const STYLEX_DARK_TOKENS: StylexTokenSet = {
	background: '#0f172a',
	surface: '#1e293b',
	surfaceMuted: '#1e293b',
	border: '#334155',
	text: '#f8fafc',
	textMuted: '#94a3b8',
	primary: '#3b82f6',
	primaryForeground: '#ffffff',
	todayBackground: '#1e3a5f',
	danger: '#f87171',
	radius: '8px',
	fontFamily: 'inherit',
}

interface AccentPalette {
	label: string
	primary: string
	primaryDark: string
	todayLight: string
	todayDark: string
	swatch: string
}

export const THEME_ACCENTS: Record<ThemeAccent, AccentPalette> = {
	default: {
		label: 'Default',
		primary: '#2563eb',
		primaryDark: '#3b82f6',
		todayLight: '#eff6ff',
		todayDark: '#1e3a5f',
		swatch: '#2563eb',
	},
	indigo: {
		label: 'Indigo',
		primary: '#4f46e5',
		primaryDark: '#818cf8',
		todayLight: '#eef2ff',
		todayDark: '#1e1b4b',
		swatch: '#4f46e5',
	},
	emerald: {
		label: 'Emerald',
		primary: '#059669',
		primaryDark: '#34d399',
		todayLight: '#ecfdf5',
		todayDark: '#064e3b',
		swatch: '#059669',
	},
	rose: {
		label: 'Rose',
		primary: '#e11d48',
		primaryDark: '#fb7185',
		todayLight: '#fff1f2',
		todayDark: '#4c0519',
		swatch: '#e11d48',
	},
	amber: {
		label: 'Amber',
		primary: '#d97706',
		primaryDark: '#fbbf24',
		todayLight: '#fffbeb',
		todayDark: '#451a03',
		swatch: '#d97706',
	},
}

export const SHADCN_MODE_VARS: Record<
	'light' | 'dark',
	Record<string, string>
> = {
	light: {
		'--ilamy-background': '#ffffff',
		'--ilamy-foreground': '#09090b',
		'--ilamy-card': '#ffffff',
		'--ilamy-muted': '#f4f4f5',
		'--ilamy-muted-foreground': '#71717a',
		'--ilamy-border': '#e4e4e7',
		'--ilamy-primary': '#18181b',
		'--ilamy-primary-foreground': '#fafafa',
		'--ilamy-destructive': '#ef4444',
		'--background': '#ffffff',
		'--foreground': '#09090b',
		'--card': '#ffffff',
		'--card-foreground': '#09090b',
		'--popover': '#ffffff',
		'--popover-foreground': '#09090b',
		'--primary': '#18181b',
		'--primary-foreground': '#fafafa',
		'--secondary': '#f4f4f5',
		'--secondary-foreground': '#09090b',
		'--muted': '#f4f4f5',
		'--muted-foreground': '#71717a',
		'--accent': '#f4f4f5',
		'--accent-foreground': '#09090b',
		'--destructive': '#ef4444',
		'--border': '#e4e4e7',
		'--input': '#e4e4e7',
		'--ring': '#18181b',
		colorScheme: 'light',
	},
	dark: {
		'--ilamy-background': '#09090b',
		'--ilamy-foreground': '#fafafa',
		'--ilamy-card': '#18181b',
		'--ilamy-muted': '#27272a',
		'--ilamy-muted-foreground': '#a1a1aa',
		'--ilamy-border': 'rgba(255, 255, 255, 0.12)',
		'--ilamy-primary': '#fafafa',
		'--ilamy-primary-foreground': '#18181b',
		'--ilamy-destructive': '#f87171',
		'--background': '#09090b',
		'--foreground': '#fafafa',
		'--card': '#18181b',
		'--card-foreground': '#fafafa',
		'--popover': '#18181b',
		'--popover-foreground': '#fafafa',
		'--primary': '#fafafa',
		'--primary-foreground': '#18181b',
		'--secondary': '#27272a',
		'--secondary-foreground': '#fafafa',
		'--muted': '#27272a',
		'--muted-foreground': '#a1a1aa',
		'--accent': '#27272a',
		'--accent-foreground': '#fafafa',
		'--destructive': '#f87171',
		'--border': 'rgba(255, 255, 255, 0.12)',
		'--input': 'rgba(255, 255, 255, 0.16)',
		'--ring': '#d4d4d8',
		colorScheme: 'dark',
	},
}
