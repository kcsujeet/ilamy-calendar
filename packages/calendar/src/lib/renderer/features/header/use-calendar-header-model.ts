/** @jsxImportSource preact */
import { useMemo } from 'preact/hooks'
import {
	add,
	type CalendarView,
	type HeaderSlotContext,
	type HeadlessCalendarController,
	now,
	type PluginToolbarContext,
	parseDate,
	startOf,
	toOffsetIso,
} from '@/'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import {
	formatCalendarHeaderTitle,
	formatCompactCalendarHeaderTitle,
} from '@/utils/date-time-formatters.utils'
import {
	resolveAvailableViews,
	resolveOpenEventSeed,
} from './calendar-header.utils'
import { VIEW_LABELS } from '@/lib/renderer/constants/renderer.constants'

export const useCalendarHeaderModel = ({
	controller,
	options,
	actions,
	formatters,
}: {
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => {
	const state = controller.getState()
	const { ownerState, t } = actions
	const views = resolveAvailableViews(
		options,
		actions.pluginRuntime,
		ownerState.hasResourceAxis
	)
	const activePluginView = actions.pluginRuntime.getView(state.view)

	let pluginTitle: string | undefined
	if (!options.titleFormat) {
		pluginTitle = activePluginView?.headerTitle?.(state.currentDate, {
			firstDayOfWeek: state.firstDayOfWeek,
			timezone: state.timezone,
			locale: state.locale,
			hiddenDays: state.hiddenDays,
		})
	}

	const title =
		pluginTitle ??
		formatCalendarHeaderTitle({
			currentDateIso: state.currentDate,
			visibleRange: state.visibleRange,
			view: state.view,
			firstDayOfWeek: state.firstDayOfWeek,
			hiddenDays: state.hiddenDays,
			timezone: state.timezone,
			locale: state.locale,
			hasResources: ownerState.hasResourceAxis,
			formatters,
		})

	const compactTitle = formatCompactCalendarHeaderTitle({
		currentDateIso: state.currentDate,
		view: state.view,
		timezone: state.timezone,
		locale: state.locale,
		hasCustomTitleFormat: Boolean(options.titleFormat),
	})

	const openNewEventForm = useMemo(
		() => () => {
			const current =
				parseDate(state.currentDate, state.timezone) ?? now(state.timezone)
			const start = add(startOf(current, 'day'), 9, 'hour')
			actions.openCreateDialog({
				start: toOffsetIso(start),
				end: toOffsetIso(add(start, 1, 'hour')),
				allDay: false,
				resource: state.resources.at(0),
			})
		},
		[state.currentDate, state.timezone, state.resources, actions]
	)

	const headerSlotContext = useMemo<HeaderSlotContext>(
		() => ({
			currentDate: state.currentDate,
			visibleRange: state.visibleRange,
			view: state.view,
			views,
			title,
			locale: state.locale,
			timezone: state.timezone,
			nextPeriod: () => controller.nextPeriod(),
			prevPeriod: () => controller.prevPeriod(),
			today: () => controller.today(),
			selectDate: (date) => controller.selectDate(date),
			setView: (view, date) => controller.setView(view, date),
			openEventForm: (seed) => {
				actions.openCreateDialog(
					resolveOpenEventSeed(controller.getState(), seed)
				)
			},
			t,
		}),
		[
			state.currentDate,
			state.visibleRange,
			state.view,
			state.locale,
			state.timezone,
			views,
			title,
			controller,
			actions,
			t,
		]
	)

	const toolbarContext = useMemo<PluginToolbarContext>(
		() => ({
			placement: 'desktop',
			events: actions.rawEvents as PluginToolbarContext['events'],
			resources: state.resources,
			currentDate: state.currentDate,
			view: state.view,
			timezone: state.timezone,
			locale: state.locale,
			t,
			collect: (point, ctx) => actions.pluginRuntime.collect(point, ctx),
			slotProps: options.slotProps,
			ownerState,
		}),
		[actions, state, t, options.slotProps, ownerState]
	)

	const mobileToolbarContext = useMemo<PluginToolbarContext>(
		() => ({ ...toolbarContext, placement: 'mobile' }),
		[toolbarContext]
	)

	const getViewLabel = (view: CalendarView) =>
		t(view) !== view ? t(view) : (VIEW_LABELS[view] ?? view)

	return {
		state,
		ownerState,
		t,
		views,
		title,
		compactTitle,
		openNewEventForm,
		headerSlotContext,
		toolbarContext,
		mobileToolbarContext,
		getViewLabel,
	}
}
