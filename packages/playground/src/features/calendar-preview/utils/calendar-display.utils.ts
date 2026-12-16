import type {
	CalendarEvent,
	CalendarSlotProps,
	CalendarSlots,
	CalendarTheme,
	CalendarView,
	CellInfo,
	DateRange,
	DomCalendarOptions,
	EventsChange,
	IsoDateString,
	SlotDuration,
	SlotStyleProps,
	TimeFormat,
	Translations,
	WeekDays,
	WeekNumberCalculation,
} from '@ilamy/calendar'
import type { IlamyPlugin, ReactCalendarSlots } from '@ilamy/calendar/react'
import type { PlaygroundSettings } from '../../../types/settings-form.types'
import {
	handleDateClick,
	handleEventClick,
	handleMoreEventsClick,
} from '../../../utils/demo-data.utils'
import {
	CustomCalendarHeader,
	CustomCurrentTimeIndicatorSlot,
	CustomEventForm,
	CustomEventSlot,
	CustomHourSlot,
} from './custom-renderers'
import { createWeekendCellDisabled } from './dom-custom-renderers'

type BusinessHours = {
	daysOfWeek: WeekDays[]
	startTime: number
	endTime: number
}[]

export type EventHandler = (event: CalendarEvent) => void

export type LifecycleHandlers = {
	onEventAdd: EventHandler
	onEventUpdate: EventHandler
	onEventDelete: EventHandler
	onEventsChange: (change: EventsChange) => void
	onDateNavigate: (date: IsoDateString, range: DateRange) => void
}

export interface SharedCalendarProps {
	businessHours: BusinessHours | undefined
	disableNonBusinessHours: boolean
	isCellDisabled: ((cell: CellInfo) => boolean) | undefined
	dayMaxEvents: number
	eventHeight: number
	eventSpacing: number
	plugins: IlamyPlugin[]
	disableCellClick: boolean
	disableEventClick: boolean
	firstDayOfWeek: WeekDays
	hiddenDays: WeekDays[]
	hideNonBusinessHours: boolean
	initialDate: IsoDateString | undefined
	locale: string
	scrollTime: string | undefined
	scrollToNow: boolean
	slotDuration: SlotDuration
	slotMinTime: string
	slotMaxTime: string
	weekends: boolean
	allDaySlot: boolean
	nowIndicator: boolean
	weekNumbers: boolean | undefined
	weekNumberCalculation: WeekNumberCalculation
	displayEventTime: boolean
	displayEventEnd: boolean | undefined
	stickyViewHeader: boolean
	timeFormat: TimeFormat
	timezone: string
	translations: Translations
	theme: CalendarTheme | undefined
	unstyled: boolean
	slotProps: CalendarSlotProps | undefined
	slots: ReactCalendarSlots | undefined
	onCellClick: ((info: CellInfo) => void) | undefined
	onMoreEventsClick:
		((day: IsoDateString, events: CalendarEvent[]) => void) | undefined
	onDateChange: (date: IsoDateString, range: DateRange) => void
	onViewChange: (view: CalendarView) => void
	onEventAdd: EventHandler | undefined
	onEventUpdate: EventHandler | undefined
	onEventDelete: EventHandler | undefined
	onEventsChange: (change: EventsChange) => void
}

const DISABLED_CELL_SLOT_STYLE: SlotStyleProps = {
	className:
		'bg-red-50 dark:bg-red-950 text-red-400 dark:text-red-600 pointer-events-none opacity-50',
}

const mergeDisabledCellSlotProps = (
	base: CalendarSlotProps | undefined,
	useCustomClasses: boolean
): CalendarSlotProps | undefined => {
	if (!useCustomClasses) return base
	return {
		...base,
		cellDisabled: DISABLED_CELL_SLOT_STYLE,
	}
}

const WEEK_NUMBERS_PROP = {
	default: undefined,
	show: true,
	hide: false,
} as const

export function resolveSharedCalendarProps(
	values: PlaygroundSettings,
	plugins: IlamyPlugin[],
	translations: Translations,
	themeAdapter: {
		unstyled?: boolean
		slotProps?: CalendarSlotProps
	},
	slots: ReactCalendarSlots | undefined,
	onDateChange: (date: IsoDateString, range: DateRange) => void,
	onViewChange: (view: CalendarView) => void,
	lifecycle: LifecycleHandlers
): SharedCalendarProps {
	const lifecycleOn = values.useEventLifecycleCallbacks
	let businessHours: BusinessHours | undefined
	if (values.enableBusinessHours) {
		businessHours = [
			{
				daysOfWeek: values.businessHoursDays,
				startTime: values.businessHoursStart,
				endTime: values.businessHoursEnd,
			},
		]
	}

	const isCellDisabled = values.useCustomClasses
		? createWeekendCellDisabled(values.timezone)
		: undefined
	const onMoreEventsClick = values.useCustomOnMoreEventsClick
		? handleMoreEventsClick
		: undefined
	const mergedSlots: ReactCalendarSlots = {
		...slots,
		...(values.useCustomCalendarHeader ? { header: CustomCalendarHeader } : {}),
		...(values.useCustomEventForm ? { eventForm: CustomEventForm } : {}),
		...(values.useCustomEventRenderer ? { event: CustomEventSlot } : {}),
		...(values.useCustomHourRenderer ? { hour: CustomHourSlot } : {}),
		...(values.useCustomCurrentTimeIndicator
			? { currentTimeIndicator: CustomCurrentTimeIndicatorSlot }
			: {}),
	}

	return {
		businessHours,
		disableNonBusinessHours: Boolean(
			values.enableBusinessHours && values.disableNonBusinessHours
		),
		dayMaxEvents: values.dayMaxEvents,
		eventHeight: values.eventHeight,
		eventSpacing: values.eventSpacing,
		plugins,
		disableCellClick: values.disableCellClick,
		disableEventClick: values.disableEventClick,
		firstDayOfWeek: values.firstDayOfWeek,
		hiddenDays: values.hiddenDays,
		hideNonBusinessHours: values.hideNonBusinessHours,
		initialDate: values.initialDate,
		locale: values.locale,
		scrollTime: values.scrollTime === 'none' ? undefined : values.scrollTime,
		scrollToNow: values.scrollToNow,
		slotDuration: values.slotDuration,
		slotMinTime: values.slotMinTime,
		slotMaxTime: values.slotMaxTime,
		weekends: values.weekends,
		allDaySlot: values.allDaySlot,
		nowIndicator: values.nowIndicator,
		weekNumbers: WEEK_NUMBERS_PROP[values.weekNumbers],
		weekNumberCalculation: values.weekNumberCalculation,
		displayEventTime: values.showEventTimes,
		displayEventEnd: values.showEventEnd ? true : undefined,
		stickyViewHeader: values.stickyViewHeader,
		timeFormat: values.timeFormat,
		timezone: values.timezone,
		translations,
		theme: values.themeMode === 'auto' ? undefined : values.themeMode,
		unstyled: Boolean(themeAdapter.unstyled),
		slotProps: mergeDisabledCellSlotProps(
			themeAdapter.slotProps,
			values.useCustomClasses
		),
		slots: Object.keys(mergedSlots).length > 0 ? mergedSlots : undefined,
		onDateChange,
		onViewChange,
		isCellDisabled,
		onCellClick: values.useCustomOnDateClick ? handleDateClick : undefined,
		onMoreEventsClick,
		onEventAdd: lifecycleOn ? lifecycle.onEventAdd : undefined,
		onEventUpdate: lifecycleOn ? lifecycle.onEventUpdate : undefined,
		onEventDelete: lifecycleOn ? lifecycle.onEventDelete : undefined,
		onEventsChange: lifecycle.onEventsChange,
	}
}

export function buildDomCalendarOptions(params: {
	values: PlaygroundSettings
	shared: SharedCalendarProps
	customEvents: CalendarEvent[]
	themeAdapter:
		{ unstyled?: boolean; slotProps?: CalendarSlotProps } | undefined
	domSlots?: CalendarSlots
	onDateChange: (date: IsoDateString, range: DateRange) => void
	onViewChange: (view: CalendarView) => void
	lifecycle: Pick<
		LifecycleHandlers,
		'onEventAdd' | 'onEventUpdate' | 'onEventDelete' | 'onEventsChange'
	>
	override?: Partial<DomCalendarOptions>
}): DomCalendarOptions {
	const {
		values,
		shared,
		customEvents,
		themeAdapter,
		domSlots,
		onDateChange,
		onViewChange,
		lifecycle,
		override = {},
	} = params
	const lifecycleOn = values.useEventLifecycleCallbacks

	return {
		events: customEvents,
		initialView: values.initialView,
		initialDate: values.initialDate,
		firstDayOfWeek: values.firstDayOfWeek,
		hiddenDays: values.hiddenDays,
		weekends: values.weekends,
		timezone: values.timezone,
		locale: values.locale,
		translations: shared.translations as Partial<Record<string, string>>,
		timeFormat: values.timeFormat,
		dayMaxEvents: values.dayMaxEvents,
		eventHeight: values.eventHeight,
		eventSpacing: values.eventSpacing,
		slotDuration: values.slotDuration,
		slotMinTime: values.slotMinTime,
		slotMaxTime: values.slotMaxTime,
		scrollTime: shared.scrollTime,
		scrollToNow: values.scrollToNow,
		allDaySlot: values.allDaySlot,
		businessHours: shared.businessHours,
		hideNonBusinessHours: values.hideNonBusinessHours,
		disableNonBusinessHours: shared.disableNonBusinessHours,
		nowIndicator: values.nowIndicator,
		displayEventTime: values.showEventTimes,
		displayEventEnd: values.showEventEnd,
		weekNumbers: shared.weekNumbers,
		weekNumberCalculation: values.weekNumberCalculation,
		orientation: values.orientation,
		weekViewGranularity: values.weekViewGranularity,
		plugins: shared.plugins,
		stickyViewHeader: values.stickyViewHeader,
		disableCellClick: values.disableCellClick,
		disableEventClick: values.disableEventClick,
		theme: shared.theme,
		unstyled: Boolean(themeAdapter?.unstyled),
		slotProps: mergeDisabledCellSlotProps(
			themeAdapter?.slotProps,
			values.useCustomClasses
		),
		slots: domSlots,
		isCellDisabled: shared.isCellDisabled,
		onMoreEventsClick: shared.onMoreEventsClick,
		onDateChange,
		onViewChange,
		onEventAdd: lifecycleOn ? lifecycle.onEventAdd : undefined,
		onEventUpdate: lifecycleOn ? lifecycle.onEventUpdate : undefined,
		onEventDelete: lifecycleOn ? lifecycle.onEventDelete : undefined,
		onEventsChange: lifecycle.onEventsChange,
		onCellClick: values.useCustomOnDateClick ? handleDateClick : undefined,
		onEventClick: values.useCustomOnEventClick ? handleEventClick : undefined,
		...override,
	}
}
