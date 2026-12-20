/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { formatDate } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { DayPickerGrid } from '@/lib/renderer/components/day-picker-grid'
import { PopoverShell } from '@/lib/renderer/components/mini-calendar'
import type { RendererActions } from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildTimeOptions, formatTimeLabel } from './event-form.utils'
import type { TimeOption } from '@/lib/renderer/types/renderer-ui.types'

export const DatePickerButton = ({
	id,
	date,
	locale,
	firstDayOfWeek,
	onChange,
}: {
	id: string
	date: ZonedDate
	locale: string
	firstDayOfWeek: number
	onChange: (next: ZonedDate) => void
}) => {
	const [open, setOpen] = useState(false)
	const btnRef = useRef<HTMLButtonElement>(null)
	const close = useCallback(() => setOpen(false), [])
	return (
		<>
			<button
				aria-expanded={open}
				aria-haspopup="dialog"
				data-ilamy-slot="input"
				data-testid={rendererKeys.testId.datePicker(id)}
				id={id}
				onClick={() => setOpen((prev) => !prev)}
				ref={btnRef}
				style={{ textAlign: 'left', cursor: 'pointer' }}
				type="button"
			>
				{formatDate(
					date,
					{ month: 'short', day: 'numeric', year: 'numeric' },
					locale
				)}
			</button>
			<PopoverShell
				anchorRef={btnRef}
				minWidth={250}
				onClose={close}
				open={open}
			>
				<DayPickerGrid
					firstDayOfWeek={firstDayOfWeek}
					locale={locale}
					onSelect={(picked) => {
						onChange(picked)
						setOpen(false)
					}}
					selected={date}
				/>
			</PopoverShell>
		</>
	)
}

const TimePickerPanel = ({
	options,
	currentKey,
	t,
	onSelect,
}: {
	options: TimeOption[]
	currentKey: string
	t: RendererActions['t']
	onSelect: (hour: number, minute: number) => void
}) => {
	const [search, setSearch] = useState('')
	const inputRef = useRef<HTMLInputElement>(null)

	useEffect(() => {
		const timer = setTimeout(() => {
			inputRef.current?.focus()
		}, 0)
		return () => clearTimeout(timer)
	}, [])

	const query = search.trim().toLowerCase()
	let matching = options
	if (query) {
		matching = options.filter((opt) => opt.label.toLowerCase().includes(query))
	}
	let listContent: ComponentChildren = matching.map((opt) => (
		<button
			data-ilamy-part="picker-cell"
			data-selected={opt.key === currentKey ? 'true' : undefined}
			key={opt.key}
			onClick={() => onSelect(opt.hour, opt.minute)}
			style={{ textAlign: 'left' }}
			type="button"
		>
			{opt.label}
		</button>
	))
	if (matching.length === 0) {
		listContent = (
			<div data-ilamy-part="time-picker-empty">{t('noTimeFound')}</div>
		)
	}

	return (
		<>
			<div data-ilamy-part="time-picker-search">
				<input
					data-ilamy-slot="input"
					onInput={(evt) => setSearch((evt.target as HTMLInputElement).value)}
					placeholder={t('searchTime')}
					ref={inputRef}
					type="text"
					value={search}
				/>
			</div>
			<div data-ilamy-part="time-picker-list">{listContent}</div>
		</>
	)
}

export const TimePickerButton = ({
	id,
	hour,
	minute,
	timeFormat,
	locale,
	t,
	onChange,
}: {
	id: string
	hour: number
	minute: number
	timeFormat: '12-hour' | '24-hour'
	locale: string
	t: RendererActions['t']
	onChange: (nextHour: number, nextMinute: number) => void
}) => {
	const [open, setOpen] = useState(false)
	const btnRef = useRef<HTMLButtonElement>(null)
	const close = useCallback(() => setOpen(false), [])
	const options = useMemo(
		() => buildTimeOptions(timeFormat, locale),
		[timeFormat, locale]
	)
	const hourStr = String(hour).padStart(2, '0')
	const minStr = String(minute).padStart(2, '0')
	const currentKey = `${hourStr}:${minStr}`
	const currentLabel =
		options.find((opt) => opt.key === currentKey)?.label ??
		formatTimeLabel(hour, minute, timeFormat, locale)

	return (
		<>
			<button
				aria-expanded={open}
				data-ilamy-slot="input"
				data-testid={rendererKeys.testId.timePicker(id)}
				id={id}
				onClick={() => setOpen((prev) => !prev)}
				ref={btnRef}
				role="combobox"
				style={{ textAlign: 'left', cursor: 'pointer' }}
				type="button"
			>
				{currentLabel}
			</button>
			<PopoverShell
				anchorRef={btnRef}
				minWidth={180}
				onClose={close}
				open={open}
			>
				{open && (
					<TimePickerPanel
						currentKey={currentKey}
						onSelect={(pickedHour, pickedMinute) => {
							onChange(pickedHour, pickedMinute)
							setOpen(false)
						}}
						options={options}
						t={t}
					/>
				)}
			</PopoverShell>
		</>
	)
}
