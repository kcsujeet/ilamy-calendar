import type { FrameworkId } from '@/types/settings-form.types'

export const FRAMEWORK_CODE_TAB_LABELS: Record<FrameworkId, string> = {
	react: 'React 19',
	vue: 'Vue 3.5',
	svelte: 'Svelte 5',
	solid: 'Solid 2',
	angular: 'Angular 22',
}

export const TAILWIND_SLOT_DECL =
	"tailwindSlotProps = { root: { className: 'bg-background text-foreground' }, grid: { className: 'bg-background border border-border rounded-none' }, dayHeader: { className: 'py-2 text-sm font-medium' }, eventBar: { className: 'rounded-md text-xs font-medium bg-primary text-primary-foreground' } }"
