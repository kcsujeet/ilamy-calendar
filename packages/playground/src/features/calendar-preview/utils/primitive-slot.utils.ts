import type { CalendarEvent } from '@ilamy/calendar'

const BG_TOKEN_RE = /(?:^|\s)(?:[a-z0-9-]+:)*bg-/
const TEXT_TOKEN_RE = /(?:^|\s)(?:[a-z0-9-]+:)*text-/

export const resolveMoreEventDot = (event: CalendarEvent) => {
	const bg = event.backgroundColor?.trim()
	const fg = event.color?.trim()
	const bgClass = bg && BG_TOKEN_RE.test(bg) ? bg : undefined
	if (bgClass) return { className: bgClass, style: undefined }
	if (bg) return { className: '', style: { backgroundColor: bg } }
	const fgBgClass = fg && BG_TOKEN_RE.test(fg) ? fg : undefined
	if (fgBgClass) return { className: fgBgClass, style: undefined }
	if (fg && !TEXT_TOKEN_RE.test(fg)) {
		return { className: '', style: { backgroundColor: fg } }
	}
	return { className: 'bg-primary', style: undefined }
}
