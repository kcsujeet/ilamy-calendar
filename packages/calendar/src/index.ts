// Temporal date primitives (zero global state, framework-agnostic)

export { createCalendarController } from './lib/controller/calendar-controller'
export { pickControllerActions } from './lib/controller/calendar-controller.utils'
export {
	countAtOrBelow,
	countBelow,
	createDayColumnSpanner,
	createHourColumnSpanner,
	wallClockMs,
} from './lib/layout/layout-columns.utils'
export { MS_PER_HOUR } from './lib/layout/layout.constants'
export type { ZonedBounds } from './lib/layout/layout.types'
export type {
	ColumnSpan,
	HorizontalCellLayout,
	HorizontalPositionedEvent,
	VerticalPositionedEvent,
} from './lib/layout/layout.types'
export {
	getHorizontalBarStyle,
	getVerticalBarStyle,
} from './lib/layout/layout-geometry.utils'
export type {
	HorizontalLayoutInput,
	HorizontalLayoutResult,
} from './lib/layout/layout.types'
export { layoutHorizontal } from './lib/layout/layout-horizontal.utils'
export { layoutVertical } from './lib/layout/layout-vertical.utils'
export type { VerticalLayoutInput } from './lib/layout/layout.types'
export { createPluginRuntime } from './lib/plugins/create-plugin-runtime'
export type {
	AgendaDayGroup,
	AgendaEventEntry,
	AgendaStep,
	AgendaViewModel,
	AgendaWindow,
	AgendaZonedRange,
	BuildAgendaViewModelInput,
} from './lib/view-models/calendar-views.types'
export {
	buildAgendaViewModel,
	resolveAgendaWindowRange,
	resolveAgendaWindowStep,
} from './lib/view-models/agenda-view-model'
export type {
	BuildMonthViewModelInput,
	MonthCellViewModel,
	MonthViewModel,
	MonthWeekViewModel,
} from './lib/view-models/calendar-views.types'
export { buildMonthViewModel } from './lib/view-models/month-view-model'
export type {
	BuildResourceTimelineViewModelInput,
	HourlyTimelineBar,
	ResourceTimelineRowViewModel,
	ResourceTimelineViewModel,
	TimelineGranularity,
} from './lib/view-models/time-resource-views.types'
export {
	buildResourceTimelineViewModel,
	resolveTimelineGranularity,
} from './lib/view-models/resource-timeline-view-model'
export type {
	BuildTimeGridViewModelInput,
	TimeGridColumnViewModel,
	TimeGridViewModel,
} from './lib/view-models/time-resource-views.types'
export {
	buildTimeGridViewModel,
	isAllDayOrMultiDay,
} from './lib/view-models/time-grid-view-model'
export type {
	BuildYearViewModelInput,
	YearDayViewModel,
	YearMonthViewModel,
	YearViewModel,
	YearWeekdayHeader,
} from './lib/view-models/calendar-views.types'
export { buildYearViewModel } from './lib/view-models/year-view-model'
export type {
	BusinessHours,
	CalendarEvent,
	CalendarEventInput,
	CalendarOwnerState,
	CalendarSlotName,
	CalendarSlotProps,
	CalendarTheme,
	CalendarView,
	CellInfo,
	DateRange,
	EventDelta,
	EventDropInfo,
	EventSegment,
	EventsChange,
	EventsFetcher,
	EventsFetchInfo,
	HeadlessCalendarActions,
	HeadlessCalendarController,
	HeadlessCalendarOptions,
	HeadlessCalendarState,
	IsoDateString,
	NavigationStep,
	OpenEventFormInput,
	PluginDateRange,
	PluginMutationArgs,
	PluginMutationResult,
	PluginViewRangeSpec,
	PublicDateInput,
	Resource,
	ResourcesFetcher,
	SlotDuration,
	SlotPropsEntry,
	SlotStyleProps,
	SnapDuration,
	StyleRecord,
	TimeFormat,
	ViewConfig,
	WeekDays,
	WeekNumberCalculation,
} from './types/calendar.types'
export type {
	CalendarPlugin,
	CalendarPluginView,
	EventResizeEdges,
	EventResizeMode,
	InteractionMode,
	InteractionPreview,
	PluginEventFormContext,
	PluginInteractionAttachConfig,
	PluginInteractionContract,
	PluginInteractionHostState,
	PluginInteractionOptionsState,
	PluginMutationScopeContext,
	PluginRuntime,
	PluginSlotName,
	PluginToolbarContext,
	PluginViewContext,
} from './types/plugin.types'
export {
	SLOT_EVENT_FORM,
	SLOT_EVENT_MUTATION_SCOPE,
	SLOT_TOOLBAR,
} from './constants/plugin.constants'
export type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	DomMutationScope,
	MountedCalendar,
	MountedCalendarSnapshot,
} from './types/renderer.types'
export type {
	CalendarSlots,
	CurrentTimeIndicatorSlotContext,
	EventFormSlotContext,
	EventSlotContext,
	HeaderSlotContext,
	HourSlotContext,
	MoreEventsDialogSlotContext,
	RecurrenceScope,
	RecurrenceScopeDialogSlotContext,
	ResourceSlotContext,
	SlotContextMap,
	SlotMount,
	SlotMountHandle,
	SlotName,
	WideCalendarSlotProps,
} from './types/slot.types'
export { DEFAULT_BUSINESS_DAYS } from './utils/calendar-grid.constants'
export type { IsBusinessHourOptions } from './utils/calendar-utils.types'
export {
	isBusinessDay,
	isBusinessHour,
	isRangeWithinBusinessHours,
} from './utils/business-hours/business-hours.utils'
export type {
	BusinessHoursRange,
	SelectionConstraintOptions,
} from './utils/calendar-utils.types'
export {
	calculateBusinessHoursRange,
	isSelectionAllowed,
} from './utils/business-hours/business-hours-range.utils'
export {
	DAYS_IN_WEEK,
	HOURS_IN_DAY,
	MONTH_GRID_WEEKS,
	WEEK_DAYS_NUMBER_MAP,
} from './utils/calendar-grid.constants'
export type { GetDayHoursOptions } from './utils/calendar-utils.types'
export {
	getDayHours,
	getMonthDays,
	getMonthGridRange,
	getMonthWeeks,
	getVisibleDateRange,
	getWeekDays,
	isToday,
	skipHiddenDays,
	toHiddenDaysSet,
	withoutHiddenDays,
} from './utils/date-grid.utils'
export {
	normalizeEvent,
	normalizeEvents,
	resolveEventDate,
} from './utils/normalize-event.utils'
export {
	bucketEventsByResource,
	filterEventsForResource,
	getEventResourceIds,
	getResourceEvents,
	shareInDevBuild,
} from './utils/resource-filter.utils'
export { isSameResourceList } from './utils/resource-list.utils'
export {
	collectResourceBusinessHours,
	getViewHours,
	parseSlotRange,
} from './utils/view-hours.utils'
export type { GetViewHoursOptions } from './utils/calendar-utils.types'
export { createTranslator } from './utils/i18n/translations.utils'
export { defaultTranslations } from './utils/i18n/translations.constants'
export type {
	TranslationKey,
	Translations,
	TranslationsInput,
	TranslatorFunction,
} from './utils/i18n/translations.types'
export {
	add,
	dayKey,
	endOf,
	fromFields,
	getFields,
	now,
	parseDate,
	resolveZone,
	startOf,
	subtract,
	toDate,
	toEpochMs,
	toOffsetIso,
	toUtcIso,
	withTime,
	withZone,
} from './utils/temporal/temporal.utils'
export type {
	BoundaryUnit,
	DateFields,
	DateFieldsInput,
	DateInput,
	DateUnit,
	TimeFieldsInput,
	ZonedDate,
	ZonedInterval,
} from './utils/temporal/temporal.types'
export {
	elapsedDiff,
	isAfter,
	isBefore,
	isSameDay,
	isSameInstant,
	isSameOrAfter,
	isSameOrBefore,
	maxDate,
	minDate,
	overlapsRange,
	wallClockDiff,
} from './utils/temporal/temporal-compare.utils'
export {
	diffDayAndTime,
	formatDate,
	formatDateRange,
	getWeekNumber,
} from './utils/temporal/temporal-format.utils'
export {
	getOffsetString,
	getTransition,
	isValidTimeZone,
	offsetMinutes,
} from './utils/temporal/temporal-zone.utils'
