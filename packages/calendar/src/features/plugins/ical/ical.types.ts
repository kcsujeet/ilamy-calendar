import type { CalendarEvent } from '@ilamy/calendar'

export type CollectFn = (point: string, event: CalendarEvent) => unknown[]

export interface ExportICalendarOptions {
	/** `X-WR-CALNAME` / description label. Defaults to `'ilamy Calendar'`. */
	calendarName?: string
	/**
	 * Calendar IANA timezone (e.g. `'America/New_York'`). When set (or when an
	 * event specifies `event.timezone`), timed events emit `DTSTART;TZID=` /
	 * `DTEND;TZID=` paired with RFC 5545 §3.6.5 `VTIMEZONE` definitions.
	 */
	timezone?: string
}
