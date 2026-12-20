import { CardHeader } from '@/components/ui/card'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/cn.utils'
import {
	COMPONENT_LIBRARY_OPTIONS,
	CSS_MODE_OPTIONS,
	FRAMEWORK_OPTIONS,
} from '@/constants/settings-form.constants'
import type {
	ComponentLibraryId,
	CssMode,
	FrameworkId,
} from '@/types/settings-form.types'
import { getComponentLibraryIncompatibility } from '@/utils/settings-form.utils'

interface PreviewHeaderBarProps {
	framework: FrameworkId
	cssMode: CssMode
	componentLibrary: ComponentLibraryId
	onSelectFramework: (framework: FrameworkId) => void
	onSelectCss: (cssMode: CssMode) => void
	onSelectComponentLibrary: (library: ComponentLibraryId) => void
}

const BUTTON_BASE =
	'inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors min-h-6'
const TRIGGER_CLASS = 'w-full min-w-0 bg-background px-2 text-xs font-medium'
const BUTTON_ACTIVE =
	'bg-primary text-primary-foreground shadow-xs cursor-pointer'
const BUTTON_INACTIVE =
	'text-muted-foreground hover:text-foreground cursor-pointer'
const BUTTON_DISABLED = 'opacity-40 cursor-not-allowed text-muted-foreground'

export function PreviewHeaderBar({
	framework,
	cssMode,
	componentLibrary,
	onSelectFramework,
	onSelectCss,
	onSelectComponentLibrary,
}: PreviewHeaderBarProps) {
	return (
		<CardHeader
			className="@container px-3 py-2 border-b flex flex-row flex-nowrap items-center justify-between gap-2 bg-muted/30"
			data-testid="playground-axes-bar"
		>
			<div className="grid w-full grid-cols-3 gap-1.5 @[50rem]:hidden">
				<Select
					onValueChange={(value) => {
						const next = FRAMEWORK_OPTIONS.find(
							(option) => option.value === value
						)
						if (next) onSelectFramework(next.value)
					}}
					value={framework}
				>
					<SelectTrigger
						aria-label="Framework"
						className={TRIGGER_CLASS}
						data-testid="mobile-framework-select"
						size="sm"
					>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{FRAMEWORK_OPTIONS.map((fw) => (
							<SelectItem className="text-xs" key={fw.value} value={fw.value}>
								{fw.label} {fw.version}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				<Select
					onValueChange={(value) => {
						const next = CSS_MODE_OPTIONS.find(
							(option) => option.value === value
						)
						if (next) onSelectCss(next.value)
					}}
					value={cssMode}
				>
					<SelectTrigger
						aria-label="CSS"
						className={TRIGGER_CLASS}
						data-testid="mobile-css-select"
						size="sm"
					>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{CSS_MODE_OPTIONS.map((option) => (
							<SelectItem
								className="text-xs"
								key={option.value}
								value={option.value}
							>
								{option.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				<Select
					onValueChange={(value) => {
						const next = COMPONENT_LIBRARY_OPTIONS.find(
							(option) => option.value === value
						)
						if (next) onSelectComponentLibrary(next.value)
					}}
					value={componentLibrary}
				>
					<SelectTrigger
						aria-label="Components"
						className={TRIGGER_CLASS}
						data-testid="mobile-components-select"
						size="sm"
					>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{COMPONENT_LIBRARY_OPTIONS.map((option) => {
							const incompatibility = getComponentLibraryIncompatibility(
								option.value,
								framework,
								cssMode
							)
							return (
								<SelectItem
									className="text-xs"
									disabled={incompatibility !== null}
									key={option.value}
									value={option.value}
								>
									{option.label}
								</SelectItem>
							)
						})}
					</SelectContent>
				</Select>
			</div>

			<div className="hidden @[50rem]:flex flex-nowrap items-center gap-1.5 min-w-0">
				<fieldset className="inline-flex flex-nowrap max-w-full overflow-x-auto items-center rounded-lg bg-background p-0.5 border border-border/80 m-0">
					<legend className="sr-only">Framework</legend>
					{FRAMEWORK_OPTIONS.map((fw) => {
						const isActive = framework === fw.value
						let versionTone = 'text-muted-foreground'
						if (isActive) versionTone = 'text-primary-foreground/80'
						return (
							<button
								aria-pressed={isActive}
								className={cn(
									BUTTON_BASE,
									isActive ? BUTTON_ACTIVE : BUTTON_INACTIVE
								)}
								data-testid={`framework-${fw.value}`}
								key={fw.value}
								onClick={() => onSelectFramework(fw.value)}
								type="button"
							>
								<span>{fw.label}</span>
								<span
									className={cn(
										'hidden @[56rem]:inline font-mono text-[10px]',
										versionTone
									)}
								>
									{fw.version}
								</span>
							</button>
						)
					})}
				</fieldset>
			</div>

			<div className="hidden @[50rem]:flex flex-nowrap items-center gap-2 min-w-0">
				<fieldset className="inline-flex flex-nowrap max-w-full overflow-x-auto items-center rounded-lg bg-background p-0.5 border border-border/80 m-0">
					<legend className="sr-only">CSS</legend>
					{CSS_MODE_OPTIONS.map((option) => {
						const isActive = cssMode === option.value
						return (
							<button
								aria-pressed={isActive}
								className={cn(
									BUTTON_BASE,
									isActive ? BUTTON_ACTIVE : BUTTON_INACTIVE
								)}
								data-testid={`css-${option.value}`}
								key={option.value}
								onClick={() => onSelectCss(option.value)}
								title={option.description}
								type="button"
							>
								{option.label}
							</button>
						)
					})}
				</fieldset>

				<fieldset className="inline-flex flex-nowrap max-w-full overflow-x-auto items-center rounded-lg bg-background p-0.5 border border-border/80 m-0">
					<legend className="sr-only">Components</legend>
					{COMPONENT_LIBRARY_OPTIONS.map((option) => {
						const incompatibility = getComponentLibraryIncompatibility(
							option.value,
							framework,
							cssMode
						)
						const isSupported = incompatibility === null
						const isActive = componentLibrary === option.value
						let tone = BUTTON_INACTIVE
						if (!isSupported) {
							tone = BUTTON_DISABLED
						} else if (isActive) {
							tone = BUTTON_ACTIVE
						}
						return (
							<button
								aria-pressed={isActive}
								className={cn(BUTTON_BASE, tone)}
								data-testid={`components-${option.value}`}
								disabled={!isSupported}
								key={option.value}
								onClick={() => onSelectComponentLibrary(option.value)}
								title={incompatibility ?? option.description}
								type="button"
							>
								{option.label}
							</button>
						)
					})}
				</fieldset>
			</div>
		</CardHeader>
	)
}
