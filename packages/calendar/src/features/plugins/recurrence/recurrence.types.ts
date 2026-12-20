import type { Options } from 'rrule'
import type {
	IsoDateString,
	TranslatorFunction,
	ZonedDate,
} from '@ilamy/calendar'
import type { RRule, Weekday } from 'rrule'

type MonthlyMode = 'day' | 'weekday'

export type EndType = 'never' | 'count' | 'until'

export interface RecurrenceEditorContextValue {
	opts: RRuleOptions | null
	custom: boolean
	reference: Date
	timezone: string
	locale: string
	firstDayOfWeek: number
	t: TranslatorFunction
	update: (changes: Partial<RRuleOptions>) => void
	selectPreset: (preset: RecurrencePreset) => void
	toggleDay: (day: Weekday) => void
	setMonthlyMode: (mode: MonthlyMode) => void
	setEndType: (type: EndType) => void
	setUntil: (date: Date | undefined) => void
}

export type RecurrencePreset =
	| 'once'
	| 'daily'
	| 'weekdays'
	| 'weeklyOnDay'
	| 'monthlyOnDay'
	| 'monthlyOnWeekday'
	| 'customize'

export interface SeriesMemo {
	rruleOptions: RRuleOptions
	start: IsoDateString
	zone: string
	floatingUntilMs: number | undefined
	rule: RRule
	windowStartMs: number
	windowEndMs: number
	windowOccurrences: number[]
	instants: Map<number, ZonedDate>
}

/**
 * Scope options for recurring event operations (Google Calendar style)
 * Determines how many events in a recurring series should be affected
 */
export type RecurrenceEditScope =
	| 'this' // Only this specific event instance
	| 'following' // This event and all following events in the series
	| 'all' // All events in the recurring series

/**
 * Re-export rrule.js Options with practical TypeScript interface.
 * Makes all properties optional except freq and dtstart (which are required by RFC 5545).
 * This allows clean object creation without needing explicit null values.
 *
 * @see https://tools.ietf.org/html/rfc5545 - RFC 5545 iCalendar specification
 * @see https://github.com/jakubroztocil/rrule - rrule.js library documentation
 */
export type RRuleOptions = {
	/**
	 * The frequency of the event. Must be one of the following: DAILY, WEEKLY, MONTHLY, etc.
	 */
	freq: Options['freq'] // Required: DAILY, WEEKLY, MONTHLY, etc.
	/**
	 * The start date of the recurrence rule. This defines when the recurrence pattern begins.
	 * Required for proper RRULE functionality according to RFC 5545.
	 * @important Same as the event start date.
	 */
	dtstart: Date
} & Partial<Omit<Options, 'freq' | 'dtstart'>> // All other properties optional
