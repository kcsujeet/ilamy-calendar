import { COMPONENT_LIBRARY_OPTIONS } from '@/constants/settings-form.constants'
import type {
	ComponentLibraryId,
	CssMode,
	FrameworkId,
} from '@/types/settings-form.types'

export function getComponentLibraryIncompatibility(
	library: ComponentLibraryId,
	framework: FrameworkId,
	cssMode: CssMode
): string | null {
	const option = COMPONENT_LIBRARY_OPTIONS.find(
		(item) => item.value === library
	)
	if (!option) return null
	if (!option.supportedFrameworks.includes(framework)) {
		return `${option.label} requires React`
	}
	if (!option.supportedCssModes.includes(cssMode)) {
		return `${option.label} brings its own theme; switch CSS to Plain CSS`
	}
	return null
}
