import type {
	CalendarEvent,
	CalendarSlotProps,
	CalendarSlots,
	CalendarTheme,
	CalendarView,
	CellInfo,
	DateRange,
	DomCalendarOptions,
	IsoDateString,
	SlotStyleProps,
	Translations,
	WeekDays,
} from '@ilamy/calendar'
import type { IlamyPlugin, ReactCalendarSlots } from '@ilamy/calendar/react'
import type { PlaygroundSettings } from '@/types/settings-form.types'
import {
	handleDateClick,
	handleEventClick,
	handleMoreEventsClick,
} from '@/utils/calendar-data.utils'
import { CustomEventForm } from '../components/custom-event-form'
import {
	CustomCalendarHeader,
	CustomCurrentTimeIndicatorSlot,
	CustomEventSlot,
	CustomHourSlot,
} from '../components/custom-renderers'
import type {
	LifecycleHandlers,
	SharedCalendarProps,
} from '../types/calendar-preview.types'
import { createWeekendCellDisabled } from './dom-form-slot.utils'

type BusinessHours = {
	daysOfWeek: WeekDays[]
	startTime: number
	endTime: number
}[]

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

const resolveCustomReactSlots = (
	values: PlaygroundSettings,
	baseSlots: ReactCalendarSlots | undefined
): ReactCalendarSlots | undefined => {
	const mergedSlots: ReactCalendarSlots = { ...baseSlots }
	if (values.useCustomCalendarHeader) mergedSlots.header = CustomCalendarHeader
	if (values.useCustomEventForm) mergedSlots.eventForm = CustomEventForm
	if (values.useCustomEventRenderer) mergedSlots.event = CustomEventSlot
	if (values.useCustomHourRenderer) mergedSlots.hour = CustomHourSlot
	if (values.useCustomCurrentTimeIndicator) {
		mergedSlots.currentTimeIndicator = CustomCurrentTimeIndicatorSlot
	}
	if (Object.keys(mergedSlots).length === 0) return undefined
	return mergedSlots
}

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
	let isCellDisabled: ((cell: CellInfo) => boolean) | undefined
	if (values.useCustomClasses) {
		isCellDisabled = createWeekendCellDisabled(values.timezone)
	}
	let onMoreEventsClick:
		((day: IsoDateString, events: CalendarEvent[]) => void) | undefined
	if (values.useCustomOnMoreEventsClick) {
		onMoreEventsClick = handleMoreEventsClick
	}
	const mergedSlots = resolveCustomReactSlots(values, slots)
	let scrollTime: string | undefined
	if (values.scrollTime !== 'none') scrollTime = values.scrollTime
	let theme: CalendarTheme | undefined
	if (values.themeMode !== 'auto') theme = values.themeMode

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
		scrollTime,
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
		theme,
		unstyled: Boolean(themeAdapter.unstyled),
		slotProps: mergeDisabledCellSlotProps(
			themeAdapter.slotProps,
			values.useCustomClasses
		),
		slots: mergedSlots,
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
