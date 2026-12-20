import { HEX_COLOR_RE } from '@/lib/renderer/constants/renderer.constants'
import type {
	TimeOption,
	ScheduleFieldsState,
} from '@/lib/renderer/types/renderer-ui.types'
import {
	add,
	formatDate,
	fromFields,
	isBefore,
	now,
	type OpenEventFormInput,
	type Resource,
	startOf,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type { DomCalendarEvent } from '@/lib/renderer/types/renderer.types'

export const toSixDigitHex = (value: string): string => {
	const trimmed = value.trim()
	if (!HEX_COLOR_RE.test(trimmed)) return '#3b82f6'
	if (trimmed.length === 7) return trimmed.toLowerCase()
	const [red, green, blue] = trimmed.slice(1).split('')
	return `#${red}${red}${green}${green}${blue}${blue}`.toLowerCase()
}

export const formatTimeLabel = (
	hour: number,
	minute: number,
	timeFormat: '12-hour' | '24-hour',
	locale: string
): string => {
	const anchor = startOf(now('UTC'), 'day')
	const zoned = add(add(anchor, hour, 'hour'), minute, 'minute')
	return formatDate(
		zoned,
		{
			hour: timeFormat === '24-hour' ? '2-digit' : 'numeric',
			minute: '2-digit',
			hour12: timeFormat !== '24-hour',
		},
		locale
	)
}

export const buildTimeOptions = (
	timeFormat: '12-hour' | '24-hour',
	locale: string
): TimeOption[] => {
	const list: TimeOption[] = []
	for (let hour = 0; hour < 24; hour += 1) {
		for (const minute of [0, 15, 30, 45]) {
			const hourStr = String(hour).padStart(2, '0')
			const minStr = String(minute).padStart(2, '0')
			list.push({
				key: `${hourStr}:${minStr}`,
				label: formatTimeLabel(hour, minute, timeFormat, locale),
				hour,
				minute,
			})
		}
	}
	return list
}

const MS_PER_MINUTE = 60_000
const FALLBACK_LENGTH_MINUTES = 60

const wallMinutes = (
	date: ZonedDate,
	time: { hour: number; minute: number }
): number =>
	Date.UTC(date.year, date.month - 1, date.day, time.hour, time.minute) /
	MS_PER_MINUTE

const fromWallMinutes = (minutes: number, timezone: string) => {
	const utcDate = new Date(minutes * MS_PER_MINUTE)
	return {
		date: fromFields(
			{
				year: utcDate.getUTCFullYear(),
				month: utcDate.getUTCMonth() + 1,
				day: utcDate.getUTCDate(),
			},
			timezone
		),
		time: { hour: utcDate.getUTCHours(), minute: utcDate.getUTCMinutes() },
	}
}

export const openedLengthMinutes = (
	start: ZonedDate,
	end: ZonedDate,
	allDay: boolean
): number => {
	if (allDay) return FALLBACK_LENGTH_MINUTES
	const diff =
		wallMinutes(end, { hour: end.hour, minute: end.minute }) -
		wallMinutes(start, { hour: start.hour, minute: start.minute })
	return diff > 0 ? diff : FALLBACK_LENGTH_MINUTES
}

export const keepEndAfterStart = <T extends ScheduleFieldsState>(
	schedule: T,
	movedEdge: 'start' | 'end',
	lengthMinutes: number,
	timezone: string
): T => {
	if (schedule.allDay) {
		if (!isBefore(schedule.endDate, schedule.startDate, 'day')) {
			return schedule
		}
		if (movedEdge === 'start') {
			return { ...schedule, endDate: schedule.startDate }
		}
		return { ...schedule, startDate: schedule.endDate }
	}
	const start = wallMinutes(schedule.startDate, schedule.startTime)
	const end = wallMinutes(schedule.endDate, schedule.endTime)
	if (end > start) return schedule
	if (movedEdge === 'start') {
		const movedEnd = fromWallMinutes(start + lengthMinutes, timezone)
		return { ...schedule, endDate: movedEnd.date, endTime: movedEnd.time }
	}
	const movedStart = fromWallMinutes(end - lengthMinutes, timezone)
	return { ...schedule, startDate: movedStart.date, startTime: movedStart.time }
}

const resolveDefaultResourceId = (
	initialResourceId: string | number | undefined,
	resources: Resource[]
): string => {
	if (initialResourceId !== undefined) return String(initialResourceId)
	const first = resources[0]
	return first ? String(first.id) : ''
}

type DraftTextSource = Partial<
	Pick<
		DomCalendarEvent,
		'title' | 'description' | 'location' | 'backgroundColor' | 'color'
	>
>

export const createInitialEventDraft = ({
	initialAllDay,
	initialStart,
	initialEnd,
	initialResourceId,
	resources,
	fallbackTitle,
	existing,
	seedDraft,
}: {
	initialAllDay: boolean
	initialStart: ZonedDate
	initialEnd: ZonedDate
	initialResourceId: string | number | undefined
	resources: Resource[]
	fallbackTitle: string
	existing: DomCalendarEvent | null
	seedDraft?: OpenEventFormInput
}) => {
	const source: DraftTextSource = existing ?? seedDraft ?? {}
	return {
		allDay: initialAllDay,
		startDate: initialStart,
		endDate: initialEnd,
		startTime: { hour: initialStart.hour, minute: initialStart.minute },
		endTime: { hour: initialEnd.hour, minute: initialEnd.minute },
		resourceId: resolveDefaultResourceId(initialResourceId, resources),
		colorChanged: false,
		scheduleDirty: false,
		resourceDirty: false,
		title: source.title ?? fallbackTitle,
		description: source.description ?? '',
		location: source.location ?? '',
		bgColor: source.backgroundColor ?? '#dbeafe',
		fgColor: source.color ?? '#1e40af',
	}
}
