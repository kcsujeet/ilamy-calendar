import { cn } from '@/lib/cn.utils'
import { useFormContext, useWatch } from 'react-hook-form'
import { FormButtonGroup } from '@/components/form/form-button-group'
import { FormCheckbox } from '@/components/form/form-checkbox'
import type {
	PlaygroundSettings,
	ThemeAccent,
} from '@/types/settings-form.types'
import { THEME_ACCENTS } from '@/constants/themes.constants'
import { THEME_MODE_OPTIONS } from '../constants/settings-options.constants'
import { SectionHeading } from './settings-fields'

interface RenderPropToggle {
	name: keyof PlaygroundSettings
	label: string
	resourceOnly?: boolean
}

const RENDER_PROP_TOGGLES: RenderPropToggle[] = [
	{
		name: 'useCustomEventRenderer',
		label: 'Custom event slot (slots.event)',
	},
	{
		name: 'useCustomResourceRenderer',
		label: 'Custom resource slot (slots.resource)',
		resourceOnly: true,
	},
	{
		name: 'useCustomCalendarHeader',
		label: 'Custom header slot (slots.header)',
	},
	{
		name: 'useCustomEventForm',
		label: 'Custom event form slot (slots.eventForm)',
	},
	{
		name: 'useCustomCurrentTimeIndicator',
		label: 'Custom now indicator (slots.currentTimeIndicator)',
	},
	{
		name: 'useCustomHourRenderer',
		label: 'Custom hour labels (slots.hour)',
	},
	{
		name: 'useCustomClasses',
		label: 'Custom disabled cell (slotProps.cellDisabled)',
	},
]

const ACCENT_KEYS = Object.keys(THEME_ACCENTS) as ThemeAccent[]

function AccentSwatchPicker({
	themeAccent,
	onSelect,
}: {
	themeAccent: ThemeAccent
	onSelect: (accent: ThemeAccent) => void
}) {
	return (
		<div className="space-y-1.5">
			<span className="block text-sm font-medium">Accent Token</span>
			<div className="grid grid-cols-3 gap-1.5">
				{ACCENT_KEYS.map((key) => {
					const accent = THEME_ACCENTS[key]
					const isSelected = themeAccent === key
					let swatchTone = 'border-border hover:bg-accent/40'
					if (isSelected) {
						swatchTone = 'border-primary ring-2 ring-primary/25 bg-accent/60'
					}
					return (
						<button
							aria-pressed={isSelected}
							className={cn(
								'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium cursor-pointer transition-all',
								swatchTone
							)}
							key={key}
							onClick={() => onSelect(key)}
							type="button"
						>
							<span
								className="size-3 rounded-full shrink-0"
								style={{ backgroundColor: accent.swatch }}
							/>
							{accent.label}
						</button>
					)
				})}
			</div>
		</div>
	)
}

function resolveShadcnNote(
	framework: PlaygroundSettings['framework'],
	cssMode: PlaygroundSettings['cssMode'],
	componentLibrary: PlaygroundSettings['componentLibrary']
): string {
	const isShadcn =
		framework === 'react' &&
		cssMode === 'tailwind' &&
		(componentLibrary === 'radix' || componentLibrary === 'base-ui')
	if (!isShadcn) return ''
	const primitiveLabel = componentLibrary === 'base-ui' ? 'Base UI' : 'Radix UI'
	return ` (shadcn/ui setup over ${primitiveLabel} primitives)`
}

export function ThemePanel() {
	const { control, setValue } = useFormContext<PlaygroundSettings>()
	const framework = useWatch({ control, name: 'framework' })
	const cssMode = useWatch({ control, name: 'cssMode' })
	const componentLibrary = useWatch({ control, name: 'componentLibrary' })
	const themeAccent = useWatch({ control, name: 'themeAccent' })
	const useCustomSlotProps = useWatch({ control, name: 'useCustomSlotProps' })
	const calendarType = useWatch({ control, name: 'calendarType' })
	const isResource = calendarType === 'resource'
	const usesMuiVars = framework === 'react' && componentLibrary === 'mui'
	const shadcnNote = resolveShadcnNote(framework, cssMode, componentLibrary)
	const showThemeControls = cssMode !== 'unstyled' || useCustomSlotProps
	const showPlainBridgeNote = cssMode === 'plain' && !usesMuiVars

	return (
		<>
			<SectionHeading>Theme Customization</SectionHeading>
			{showPlainBridgeNote && (
				<p className="text-xs text-muted-foreground leading-relaxed">
					Built-in <code className="font-mono">@ilamy/calendar/styles.css</code>{' '}
					tokens automatically bridge page light/dark CSS variables.
				</p>
			)}

			{cssMode === 'tailwind' && (
				<p className="text-xs text-muted-foreground leading-relaxed">
					Running <code className="font-mono">unstyled</code> with Tailwind v4
					utility classes in <code className="font-mono">slotProps</code>
					{shadcnNote}.
				</p>
			)}

			{showThemeControls && (
				<FormButtonGroup
					label="Color Mode"
					name="themeMode"
					options={THEME_MODE_OPTIONS}
				/>
			)}

			{showThemeControls && (
				<AccentSwatchPicker
					onSelect={(accent) => setValue('themeAccent', accent)}
					themeAccent={themeAccent}
				/>
			)}

			{cssMode === 'unstyled' && (
				<div className="rounded-lg border bg-muted/40 p-3 space-y-2">
					<FormCheckbox
						label="Apply custom slotProps theme"
						name="useCustomSlotProps"
					/>
					<p className="text-xs text-muted-foreground leading-relaxed">
						Uncheck to inspect bare structural geometry with zero visual utility
						classes.
					</p>
				</div>
			)}

			<SectionHeading>Custom Render Props</SectionHeading>
			<div className="space-y-2.5">
				{RENDER_PROP_TOGGLES.map((toggle) => {
					if (toggle.resourceOnly && !isResource) return null
					return (
						<FormCheckbox
							key={toggle.name}
							label={toggle.label}
							name={toggle.name}
						/>
					)
				})}
			</div>
		</>
	)
}
