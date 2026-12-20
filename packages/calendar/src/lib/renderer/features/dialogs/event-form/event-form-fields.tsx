/** @jsxImportSource preact */
import { useEffect, useState } from 'preact/hooks'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { readableTextColor } from '@/utils/helpers.utils'
import type { RendererActions } from '@/lib/renderer/types/renderer.types'
import { DatePickerButton, TimePickerButton } from './event-form-pickers'
import {
	COLOR_SWATCHES,
	HEX_COLOR_RE,
} from '@/lib/renderer/constants/renderer.constants'
import { toSixDigitHex } from './event-form.utils'

export const EventScheduleFields = ({
	allDay,
	startDate,
	endDate,
	startTime,
	endTime,
	firstDayOfWeek,
	locale,
	timeFormat,
	t,
	onChangeStartDate,
	onChangeEndDate,
	onChangeStartTime,
	onChangeEndTime,
}: {
	allDay: boolean
	startDate: ZonedDate
	endDate: ZonedDate
	startTime: { hour: number; minute: number }
	endTime: { hour: number; minute: number }
	firstDayOfWeek: number
	locale: string
	timeFormat: '12-hour' | '24-hour'
	t: RendererActions['t']
	onChangeStartDate: (d: ZonedDate) => void
	onChangeEndDate: (d: ZonedDate) => void
	onChangeStartTime: (h: number, m: number) => void
	onChangeEndTime: (h: number, m: number) => void
}) => (
	<>
		<div data-ilamy-part="form-grid-2">
			<div>
				<label data-ilamy-part="form-label" htmlFor="start-date">
					{t('startDate')}
				</label>
				<DatePickerButton
					date={startDate}
					firstDayOfWeek={firstDayOfWeek}
					id="start-date"
					locale={locale}
					onChange={onChangeStartDate}
				/>
			</div>
			<div>
				<label data-ilamy-part="form-label" htmlFor="end-date">
					{t('endDate')}
				</label>
				<DatePickerButton
					date={endDate}
					firstDayOfWeek={firstDayOfWeek}
					id="end-date"
					locale={locale}
					onChange={onChangeEndDate}
				/>
			</div>
		</div>

		{!allDay && (
			<div data-ilamy-part="form-grid-2">
				<div>
					<label data-ilamy-part="form-label" htmlFor="start-time">
						{t('startTime')}
					</label>
					<TimePickerButton
						hour={startTime.hour}
						id="start-time"
						locale={locale}
						minute={startTime.minute}
						onChange={onChangeStartTime}
						t={t}
						timeFormat={timeFormat}
					/>
				</div>
				<div>
					<label data-ilamy-part="form-label" htmlFor="end-time">
						{t('endTime')}
					</label>
					<TimePickerButton
						hour={endTime.hour}
						id="end-time"
						locale={locale}
						minute={endTime.minute}
						onChange={onChangeEndTime}
						t={t}
						timeFormat={timeFormat}
					/>
				</div>
			</div>
		)}
	</>
)

export const EventColorSwatches = ({
	bgColor,
	t,
	onPick,
}: {
	bgColor: string
	t: RendererActions['t']
	onPick: (bg: string, fg: string) => void
}) => {
	const [hexDraft, setHexDraft] = useState(bgColor)

	useEffect(() => {
		setHexDraft(bgColor)
	}, [bgColor])

	const handleHexInput = (nextValue: string) => {
		setHexDraft(nextValue)
		const trimmed = nextValue.trim()
		if (HEX_COLOR_RE.test(trimmed)) {
			onPick(trimmed, readableTextColor(trimmed))
		}
	}

	const handlePickerChange = (event: Event) => {
		const colorValue = (event.target as HTMLInputElement).value
		onPick(colorValue, readableTextColor(colorValue))
	}

	return (
		<div>
			<span data-ilamy-part="form-label">{t('color')}</span>
			<div data-ilamy-part="color-swatches">
				{COLOR_SWATCHES.map((sw) => (
					<button
						aria-label={sw.label}
						data-ilamy-part="color-swatch"
						data-selected={bgColor.toLowerCase() === sw.bg ? 'true' : undefined}
						key={sw.bg}
						onClick={() => onPick(sw.bg, sw.fg)}
						style={{ backgroundColor: sw.bg }}
						type="button"
					/>
				))}
			</div>
			<div data-ilamy-part="color-custom-row">
				<input
					aria-label="Custom color picker"
					data-ilamy-part="color-picker-input"
					data-testid="event-color-picker"
					onChange={handlePickerChange}
					onInput={handlePickerChange}
					type="color"
					value={toSixDigitHex(bgColor)}
				/>
				<input
					aria-label="Custom color hex"
					data-ilamy-part="color-hex-input"
					data-testid="event-color-hex-input"
					maxLength={7}
					onInput={(event) =>
						handleHexInput((event.target as HTMLInputElement).value)
					}
					placeholder="#3b82f6"
					type="text"
					value={hexDraft}
				/>
			</div>
		</div>
	)
}

export const EventFormFooter = ({
	hasExisting,
	t,
	onDelete,
	onClose,
}: {
	hasExisting: boolean
	t: RendererActions['t']
	onDelete: () => void
	onClose: () => void
}) => (
	<div data-ilamy-part="dialog-footer">
		{hasExisting && (
			<button
				data-ilamy-part="btn"
				data-testid="dom-event-delete-btn"
				data-variant="danger"
				onClick={onDelete}
				type="button"
			>
				{t('delete')}
			</button>
		)}
		<button data-ilamy-part="btn" onClick={onClose} type="button">
			{t('cancel')}
		</button>
		<button
			data-ilamy-part="btn"
			data-testid="dom-event-save-btn"
			data-variant="primary"
			type="submit"
		>
			{hasExisting ? t('update') : t('create')}
		</button>
	</div>
)
