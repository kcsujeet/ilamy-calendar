/** @jsxImportSource preact */
import { useRecurrenceEditor } from '@/features/plugins/recurrence/stores/use-recurrence-editor'
import {
	detectPreset,
	getPresetLabel,
} from '@/features/plugins/recurrence/utils/recurrence-presets.utils'
import type { RecurrencePreset } from '@/features/plugins/recurrence/recurrence.types'

const PRESET_OPTIONS: RecurrencePreset[] = [
	'daily',
	'weekdays',
	'weeklyOnDay',
	'monthlyOnDay',
	'monthlyOnWeekday',
	'customize',
]

export const RecurrencePresetSelect = () => {
	const { opts, custom, reference, timezone, locale, t, selectPreset } =
		useRecurrenceEditor()
	const preset = custom ? 'customize' : detectPreset(opts, reference, timezone)

	return (
		<div>
			<label data-ilamy-part="form-label" htmlFor="recurrence-preset">
				{t('repeats')}
			</label>
			<select
				data-ilamy-slot="select"
				data-testid="preset-select"
				id="recurrence-preset"
				onChange={(event) =>
					selectPreset(
						(event.target as HTMLSelectElement).value as RecurrencePreset
					)
				}
				value={preset}
			>
				{PRESET_OPTIONS.map((option) => (
					<option key={option} value={option}>
						{getPresetLabel(option, reference, t, locale, timezone)}
					</option>
				))}
			</select>
		</div>
	)
}
