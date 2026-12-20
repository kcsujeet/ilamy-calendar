export interface ZonedDate {
	readonly calendarId: string
	readonly epochMilliseconds: number
	readonly epochNanoseconds: bigint
	readonly timeZoneId: string
	readonly era: string | undefined
	readonly eraYear: number | undefined
	readonly year: number
	readonly month: number
	readonly monthCode: string
	readonly day: number
	readonly hour: number
	readonly minute: number
	readonly second: number
	readonly millisecond: number
	readonly microsecond: number
	readonly nanosecond: number
	toJSON(): string
}

export type DateInput = ZonedDate | Date | string | number

export type DateUnit =
	| 'year'
	| 'month'
	| 'week'
	| 'day'
	| 'hour'
	| 'minute'
	| 'second'
	| 'millisecond'

export type BoundaryUnit = 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute'

export interface DateFieldsInput {
	year: number
	month: number
	day: number
	hour?: number
	minute?: number
	second?: number
	millisecond?: number
}

export interface TimeFieldsInput {
	hour?: number
	minute?: number
	second?: number
	millisecond?: number
}

export interface DateFields {
	year: number
	month: number
	day: number
	hour: number
	minute: number
	second: number
	millisecond: number
	/** 0 = Sunday .. 6 = Saturday, matching JS `Date.getDay()`. */
	dayOfWeek: number
	daysInMonth: number
}

export interface ZonedInterval {
	start: ZonedDate
	end: ZonedDate
}
