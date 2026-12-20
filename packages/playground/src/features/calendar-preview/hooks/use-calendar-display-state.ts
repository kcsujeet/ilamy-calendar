import type {
	CalendarEvent,
	CalendarView,
	DateRange,
	DomCalendarOptions,
	IsoDateString,
	Resource,
} from '@ilamy/calendar'
import { useCallback, useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useResolvedColorMode } from '@/hooks/use-resolved-color-mode'
import { getTranslations } from '@/lib/translations'
import {
	COMPONENT_LIBRARY_OPTIONS,
	defaultSettings,
	FRAMEWORK_OPTIONS,
} from '@/constants/settings-form.constants'
import type {
	ComponentLibraryId,
	CssMode,
	FrameworkId,
	PlaygroundSettings,
} from '@/types/settings-form.types'
import { getComponentLibraryIncompatibility } from '@/utils/settings-form.utils'
import {
	createDemoPlugins,
	handleEventClick,
	handleResourceEventClick,
} from '@/utils/calendar-data.utils'
import { resolveDemoCss } from '@/utils/themes.utils'
import {
	getComponentDisplayLabel,
	resolveReactComponentSlots,
} from '../utils/calendar-display-slots.utils'
import {
	buildDomCalendarOptions,
	resolveSharedCalendarProps,
} from '../utils/calendar-display.utils'
import type { LifecycleHandlers } from '../types/calendar-preview.types'
import { CustomResourceSlot } from '../components/custom-renderers'
import { useDomSlots } from './use-dom-slots'

type UseCalendarDisplayStateArgs = LifecycleHandlers & {
	customEvents: CalendarEvent[]
	resourceEvents: CalendarEvent[]
	activeResources: Resource[]
}

function resolveOptionalCallback<T>(
	enabled: boolean,
	callback: T
): T | undefined {
	if (!enabled) return undefined
	return callback
}

function resolveResourceInitialView(view: CalendarView): CalendarView {
	if (view === 'year' || view === 'agenda') return 'month'
	return view
}

function formatTimezoneLabel(values: PlaygroundSettings): string {
	if (values.calendarType === 'multi-zone') {
		return `${values.timezone} + ${values.secondaryTimezone}`
	}
	return values.timezone
}

export function useCalendarDisplayState({
	customEvents,
	resourceEvents,
	activeResources,
	onEventAdd,
	onEventUpdate,
	onEventDelete,
	onEventsChange,
	onDateNavigate,
}: UseCalendarDisplayStateArgs) {
	const { control, setValue } = useFormContext<PlaygroundSettings>()
	const watched = useWatch({ control })
	const values: PlaygroundSettings = { ...defaultSettings, ...watched }
	const resolvedMode = useResolvedColorMode(values.themeMode)

	const resolvedCss = useMemo(
		() =>
			resolveDemoCss({
				cssMode: values.cssMode,
				themeMode: values.themeMode,
				mode: resolvedMode,
				accent: values.themeAccent,
				useCustomSlotProps: values.useCustomSlotProps,
			}),
		[
			values.cssMode,
			values.themeMode,
			resolvedMode,
			values.themeAccent,
			values.useCustomSlotProps,
		]
	)

	const plugins = useMemo(
		() =>
			createDemoPlugins({
				agendaWindow: values.agendaWindow,
				showExportButton: !values.hideExportButton,
				enableRecurrencePlugin: values.enableRecurrencePlugin,
				enableAgendaPlugin: values.enableAgendaPlugin,
				enableInteractionPlugin: values.enableInteractionPlugin,
				draggableEvents: values.draggableEvents,
				resizableEvents: values.resizableEvents,
				dragToCreate: values.dragToCreate,
				snapDuration: values.snapDuration,
				enableYearPlugin: values.enableYearPlugin,
				enableIcalPlugin: values.enableIcalPlugin,
			}),
		[
			values.agendaWindow,
			values.hideExportButton,
			values.enableRecurrencePlugin,
			values.enableAgendaPlugin,
			values.enableInteractionPlugin,
			values.draggableEvents,
			values.resizableEvents,
			values.dragToCreate,
			values.snapDuration,
			values.enableYearPlugin,
			values.enableIcalPlugin,
		]
	)

	const translations = useMemo(
		() => getTranslations(values.locale),
		[values.locale]
	)

	const handleDateChange = useCallback(
		(date: IsoDateString, range: DateRange) => {
			setValue('initialDate', date)
			onDateNavigate(date, range)
		},
		[setValue, onDateNavigate]
	)

	const handleViewChange = useCallback(
		(view: CalendarView) => setValue('initialView', view),
		[setValue]
	)

	const activeFrameworkMeta =
		FRAMEWORK_OPTIONS.find((item) => item.value === values.framework) ??
		FRAMEWORK_OPTIONS[0]
	const activeComponentMeta =
		COMPONENT_LIBRARY_OPTIONS.find(
			(item) => item.value === values.componentLibrary
		) ?? COMPONENT_LIBRARY_OPTIONS[0]
	const isComponentSupported =
		getComponentLibraryIncompatibility(
			values.componentLibrary,
			values.framework,
			values.cssMode
		) === null

	const reactSlots = useMemo(
		() =>
			resolveReactComponentSlots({
				library: values.componentLibrary,
				framework: values.framework,
				cssMode: values.cssMode,
				useCustomCalendarHeader: values.useCustomCalendarHeader,
				useCustomEventForm: values.useCustomEventForm,
			}),
		[
			values.componentLibrary,
			values.framework,
			values.cssMode,
			values.useCustomCalendarHeader,
			values.useCustomEventForm,
		]
	)

	const lifecycle = {
		onEventAdd,
		onEventUpdate,
		onEventDelete,
		onEventsChange,
		onDateNavigate,
	}
	const shared = resolveSharedCalendarProps(
		values,
		plugins,
		translations,
		resolvedCss.adapter ?? {},
		reactSlots,
		handleDateChange,
		handleViewChange,
		lifecycle
	)
	const domSlots = useDomSlots({
		values,
		resourceEvents,
		allDayLabel: translations.allDay ?? 'All day',
	})

	const resourceInitialView = resolveResourceInitialView(values.initialView)

	const buildDomOptions = (override?: Partial<DomCalendarOptions>) =>
		buildDomCalendarOptions({
			values,
			shared,
			customEvents,
			themeAdapter: resolvedCss.adapter,
			domSlots,
			onDateChange: handleDateChange,
			onViewChange: handleViewChange,
			lifecycle,
			override,
		})

	const resetIfIncompatible = (
		library: ComponentLibraryId,
		framework: FrameworkId,
		cssMode: CssMode
	) => {
		if (getComponentLibraryIncompatibility(library, framework, cssMode)) {
			setValue('componentLibrary', 'native')
		}
	}

	const regularEventClick = resolveOptionalCallback(
		values.useCustomOnEventClick,
		handleEventClick
	)
	const resourceEventClick = resolveOptionalCallback(
		values.useCustomOnEventClick,
		handleResourceEventClick
	)
	const resourceSlot = resolveOptionalCallback(
		values.useCustomResourceRenderer,
		CustomResourceSlot
	)

	const stageProps = {
		values,
		activeFrameworkMeta,
		shared,
		calendarKey: `${values.locale}-${values.useCustomCurrentTimeIndicator}-${values.initialDateRevision}`,
		resourceInitialView,
		customEvents,
		resourceEvents,
		activeResources,
		regularEventClick,
		resourceEventClick,
		resourceSlot,
		buildDomOptions,
	}

	const useMuiComponents =
		values.framework === 'react' &&
		values.componentLibrary === 'mui' &&
		isComponentSupported

	const timezoneLabel = formatTimezoneLabel(values)
	const pluginUnit = plugins.length === 1 ? 'plugin' : 'plugins'
	const effectiveComponentLabel = getComponentDisplayLabel(
		values.componentLibrary,
		activeComponentMeta.label,
		values.cssMode
	)

	return {
		values,
		resolvedMode,
		resolvedCss,
		plugins,
		activeFrameworkMeta,
		effectiveComponentLabel,
		pluginUnit,
		timezoneLabel,
		useMuiComponents,
		stageProps,
		setValue,
		resetIfIncompatible,
	}
}
