/** @jsxImportSource preact */
import { RRule } from 'rrule'
import { listKey } from '@/utils/helpers.utils'
import { fromFields } from '@/utils/temporal/temporal.utils'
import { formatDate } from '@/utils/temporal/temporal-format.utils'
import { useRecurrenceEditor } from '@/features/plugins/recurrence/stores/use-recurrence-editor'
import { resolveByweekday } from '@/features/plugins/recurrence/utils/recurrence-presets.utils'

const WEEKDAYS = [
	RRule.SU,
	RRule.MO,
	RRule.TU,
	RRule.WE,
	RRule.TH,
	RRule.FR,
	RRule.SA,
]

const SUNDAY_ANCHOR_DAY = 5

export const RecurrenceWeekdayPicker = () => {
	const { opts, custom, firstDayOfWeek, locale, t, toggleDay } =
		useRecurrenceEditor()
	if (!custom || opts?.freq !== RRule.WEEKLY) {
		return null
	}
	const selected = resolveByweekday(opts?.byweekday)
	const options = WEEKDAYS.map((value, index) => ({
		value,
		label: formatDate(
			fromFields(
				{ year: 2025, month: 1, day: SUNDAY_ANCHOR_DAY + index },
				'UTC'
			),
			{ weekday: 'short' },
			locale
		),
	}))
	const ordered = WEEKDAYS.map(
		(_weekday, i) => options[(i + firstDayOfWeek) % 7]
	)

	return (
		<div>
			<span data-ilamy-part="form-label">{t('repeatOn')}</span>
			<div data-ilamy-part="repeat-weekday-list">
				{ordered.map((day, i) => {
					if (!day) return null
					const inputId = listKey('recurrence-day', i)
					return (
						<label
							data-ilamy-part="form-checkbox-row"
							htmlFor={inputId}
							key={listKey('weekday', i)}
						>
							<input
								checked={selected.includes(day.value)}
								id={inputId}
								onChange={() => toggleDay(day.value)}
								type="checkbox"
							/>
							<span>{day.label}</span>
						</label>
					)
				})}
			</div>
		</div>
	)
}
