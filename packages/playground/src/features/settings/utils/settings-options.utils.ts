import type { AgendaWindow } from '@ilamy/calendar/plugins/agenda'

export function parseAgendaWindow(value: string): AgendaWindow {
	if (value === 'day' || value === 'week' || value === 'month') {
		return value
	}
	const parsed = Number(value)
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 'week'
}

const isSameLocalDay = (a: Date, b: Date): boolean =>
	a.getFullYear() === b.getFullYear() &&
	a.getMonth() === b.getMonth() &&
	a.getDate() === b.getDate()

export function resolveInitialDateOption(
	initialDate: string | undefined
): string {
	if (initialDate === undefined) return 'today'
	const parsed = new Date(initialDate)
	if (Number.isNaN(parsed.getTime())) return 'custom'
	const now = new Date()
	if (isSameLocalDay(parsed, now)) {
		return 'today'
	}
	if (isSameLocalDay(parsed, new Date(now.getFullYear(), now.getMonth(), 1))) {
		return 'start-of-month'
	}
	if (isSameLocalDay(parsed, new Date(now.getFullYear(), 0, 1))) {
		return 'start-of-year'
	}
	const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
	if (
		parsed.getFullYear() === nextMonth.getFullYear() &&
		parsed.getMonth() === nextMonth.getMonth()
	) {
		return 'next-month'
	}
	return 'custom'
}

export function optionToInitialDate(option: string): string | undefined {
	const now = new Date()
	if (option === 'start-of-month') {
		return new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
	}
	if (option === 'start-of-year') {
		return new Date(now.getFullYear(), 0, 1).toISOString()
	}
	if (option === 'next-month') {
		return new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()
	}
	return undefined
}
