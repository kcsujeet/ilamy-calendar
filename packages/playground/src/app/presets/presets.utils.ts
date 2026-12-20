import { defaultSettings } from '@/constants/settings-form.constants'
import type { PlaygroundSettings } from '@/types/settings-form.types'
import type { DemoPresetId } from './presets.types'

export function detectActivePreset(
	values: PlaygroundSettings
): DemoPresetId | null {
	if (values.calendarType === 'multi-zone') {
		return 'multi-zone'
	}
	if (values.calendarType === 'resource') {
		return 'resource'
	}
	if (!values.enableInteractionPlugin) {
		return 'read-only'
	}
	if (values.enableBusinessHours) {
		return 'business-hours'
	}
	if (
		values.calendarType === defaultSettings.calendarType &&
		!values.enableBusinessHours &&
		values.enableInteractionPlugin
	) {
		return 'standard'
	}
	return null
}
