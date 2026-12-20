import type { CalendarSlotProps } from '@ilamy/calendar'
import type { CalendarThemeAdapter } from '@ilamy/calendar/react'
import {
	CUSTOM_SLOT_PROPS_DARK,
	CUSTOM_SLOT_PROPS_LIGHT,
} from '@/constants/custom-slots.constants'
import { TAILWIND_SLOT_PROPS } from '@/constants/tailwind-slots.constants'
import {
	SHADCN_MODE_VARS,
	STYLEX_DARK_TOKENS,
	STYLEX_LIGHT_TOKENS,
	THEME_ACCENTS,
} from '@/constants/themes.constants'
import type {
	CssMode,
	ThemeAccent,
	ThemeColorMode,
} from '@/types/settings-form.types'
import { buildStylexTokenVars } from './theme-tokens.utils'

interface ResolvedDemoTheme {
	adapter: CalendarThemeAdapter | undefined
	label: string
}

const buildModeAccentVars = (
	themeMode: ThemeColorMode,
	resolvedMode: 'light' | 'dark',
	accent: ThemeAccent
): Record<string, string> | undefined => {
	const hasExplicitMode = themeMode !== 'auto'
	const hasAccent = accent !== 'default'
	if (!hasExplicitMode && !hasAccent) return undefined

	let vars: Record<string, string> = {}
	if (hasExplicitMode) vars = { ...SHADCN_MODE_VARS[resolvedMode] }

	if (hasAccent) {
		const palette = THEME_ACCENTS[accent]
		const primary =
			resolvedMode === 'dark' ? palette.primaryDark : palette.primary
		const primaryFg = resolvedMode === 'dark' ? '#0f172a' : '#ffffff'
		vars['--ilamy-primary'] = primary
		vars['--ilamy-primary-foreground'] = primaryFg
		vars['--primary'] = primary
		vars['--primary-foreground'] = primaryFg
		vars['--ring'] = primary
	}

	return vars
}

const resolveAccentColors = (mode: 'light' | 'dark', accent: ThemeAccent) => {
	const palette = THEME_ACCENTS[accent]
	const isDark = mode === 'dark'
	return {
		palette,
		primary: isDark ? palette.primaryDark : palette.primary,
		primaryFg: isDark ? '#0f172a' : '#ffffff',
		todayBackground: isDark ? palette.todayDark : palette.todayLight,
	}
}

const resolveStylexDemoCss = (
	mode: 'light' | 'dark',
	accent: ThemeAccent
): ResolvedDemoTheme => {
	const baseTokens = mode === 'dark' ? STYLEX_DARK_TOKENS : STYLEX_LIGHT_TOKENS
	const { primary: accentPrimary, todayBackground } = resolveAccentColors(
		mode,
		accent
	)
	const primary = accent === 'default' ? baseTokens.primary : accentPrimary
	const slotProps = buildStylexTokenVars(
		{ ...baseTokens, primary, todayBackground },
		mode
	)
	return {
		adapter: { unstyled: false, slotProps },
		label: `StyleX (${mode})`,
	}
}

const resolveTailwindDemoCss = (
	themeMode: ThemeColorMode,
	mode: 'light' | 'dark',
	accent: ThemeAccent
): ResolvedDemoTheme => {
	const extraVars = buildModeAccentVars(themeMode, mode, accent)
	if (!extraVars) {
		return {
			adapter: { unstyled: true, slotProps: TAILWIND_SLOT_PROPS },
			label: 'Tailwind',
		}
	}
	const slotProps: CalendarSlotProps = {
		...TAILWIND_SLOT_PROPS,
		root: {
			...TAILWIND_SLOT_PROPS.root,
			style: { ...TAILWIND_SLOT_PROPS.root?.style, ...extraVars },
		},
	}
	return { adapter: { unstyled: true, slotProps }, label: 'Tailwind' }
}

const resolveUnstyledDemoCss = (
	mode: 'light' | 'dark',
	accent: ThemeAccent,
	useCustomSlotProps: boolean
): ResolvedDemoTheme => {
	const baseSlotProps =
		mode === 'dark' ? CUSTOM_SLOT_PROPS_DARK : CUSTOM_SLOT_PROPS_LIGHT
	let slotProps: CalendarSlotProps | undefined
	if (useCustomSlotProps) {
		if (accent === 'default') {
			slotProps = baseSlotProps
		} else {
			const { primary, primaryFg } = resolveAccentColors(mode, accent)
			slotProps = {
				...baseSlotProps,
				root: {
					...baseSlotProps.root,
					style: {
						...baseSlotProps.root?.style,
						'--ilamy-primary': primary,
						'--ilamy-primary-foreground': primaryFg,
						'--primary': primary,
						'--primary-foreground': primaryFg,
					},
				},
				viewButtonActive: {
					...baseSlotProps.viewButtonActive,
					style: {
						...baseSlotProps.viewButtonActive?.style,
						backgroundColor: primary,
						color: primaryFg,
					},
				},
			}
		}
	}
	return {
		adapter: { unstyled: true, slotProps },
		label: useCustomSlotProps ? 'Unstyled + slotProps' : 'Unstyled',
	}
}

export function resolveDemoCss(options: {
	cssMode: CssMode
	themeMode?: ThemeColorMode
	mode: 'light' | 'dark'
	accent: ThemeAccent
	useCustomSlotProps: boolean
}): ResolvedDemoTheme {
	const {
		cssMode,
		themeMode = 'auto',
		mode,
		accent,
		useCustomSlotProps,
	} = options
	if (cssMode === 'stylex') return resolveStylexDemoCss(mode, accent)
	if (cssMode === 'tailwind') {
		return resolveTailwindDemoCss(themeMode, mode, accent)
	}
	if (cssMode === 'unstyled') {
		return resolveUnstyledDemoCss(mode, accent, useCustomSlotProps)
	}
	const plainVars = buildModeAccentVars(themeMode, mode, accent)
	if (!plainVars) return { adapter: undefined, label: 'Plain CSS' }
	return {
		adapter: { unstyled: false, slotProps: { root: { style: plainVars } } },
		label: 'Plain CSS',
	}
}
