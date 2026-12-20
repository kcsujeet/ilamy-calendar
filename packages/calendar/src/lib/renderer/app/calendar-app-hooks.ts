import type { CalendarAppProps } from '@/lib/renderer/types/renderer-ui.types'
import type { RefObject } from 'preact'
import { useEffect, useMemo, useRef } from 'preact/hooks'
import {
	type CalendarOwnerState,
	createTranslator,
	formatDate,
	type HeadlessCalendarController,
	type HeadlessCalendarState,
	type InteractionPreview,
	parseDate,
	resolveZone,
} from '@/'
import { resolveSlotDuration } from '@/utils/helpers.utils'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	RendererActions,
} from '../types/renderer.types'
import { handleCalendarEventClick } from '../utils/constraints.utils'
import { createCalendarFormatters } from '@/utils/date-time-formatters.utils'
const LIVE_DATE_FORMATS: Record<string, Intl.DateTimeFormatOptions> = {
	year: { year: 'numeric' },
	month: { month: 'long', year: 'numeric' },
}

const DEFAULT_LIVE_DATE_FORMAT: Intl.DateTimeFormatOptions = {
	month: 'long',
	day: 'numeric',
	year: 'numeric',
}

export const useLiveAnnouncement = (state: HeadlessCalendarState): string => {
	const initialKeyRef = useRef<string | null>(null)
	const textRef = useRef('')
	const liveKey = `${state.view}:${state.currentDate}`
	if (initialKeyRef.current === null) {
		initialKeyRef.current = liveKey
		textRef.current = ''
	} else if (initialKeyRef.current !== liveKey) {
		initialKeyRef.current = liveKey
		const parsed = parseDate(state.currentDate, state.timezone)
		if (parsed) {
			const fmt = LIVE_DATE_FORMATS[state.view] ?? DEFAULT_LIVE_DATE_FORMAT
			textRef.current = `${state.view}, ${formatDate(parsed, fmt, state.locale)}`
		}
	}
	return textRef.current
}

export const useCombinedLoading = (loading?: (isLoading: boolean) => void) => {
	const loadingRef = useRef(loading)
	loadingRef.current = loading
	const sourcesRef = useRef({ events: false, resources: false })
	const wasLoadingRef = useRef(false)

	return useMemo(
		() => ({
			events: (next: boolean) => {
				sourcesRef.current.events = next
				const any = sourcesRef.current.events || sourcesRef.current.resources
				if (any !== wasLoadingRef.current) {
					wasLoadingRef.current = any
					loadingRef.current?.(any)
				}
			},
			resources: (next: boolean) => {
				sourcesRef.current.resources = next
				const any = sourcesRef.current.events || sourcesRef.current.resources
				if (any !== wasLoadingRef.current) {
					wasLoadingRef.current = any
					loadingRef.current?.(any)
				}
			},
		}),
		[]
	)
}

export const useCalendarFormattersAndActions = ({
	state,
	options,
	props,
}: {
	state: HeadlessCalendarState
	options: DomCalendarOptions
	props: CalendarAppProps
}) => {
	const hasResourceAxis =
		typeof options.resources === 'function' || state.resources.length > 0
	const orientation = options.orientation ?? 'horizontal'

	const ownerState = useMemo<CalendarOwnerState>(
		() => ({
			view: state.view,
			currentDate: state.currentDate,
			timezone: resolveZone(state.timezone),
			locale: state.locale,
			unstyled: Boolean(options.unstyled),
			hasResourceAxis,
			orientation,
		}),
		[
			state.view,
			state.currentDate,
			state.timezone,
			state.locale,
			options.unstyled,
			hasResourceAxis,
			orientation,
		]
	)

	const t = useMemo(
		() => createTranslator(options.translations),
		[options.translations]
	)

	const actions = useMemo<RendererActions>(
		() => ({
			ownerState,
			t,
			pluginRuntime: props.pluginRuntime,
			rawEvents: props.storedEvents,
			openCreateDialog: props.onOpenCreateDialog,
			openEventForm: props.onOpenEventForm,
			openEditDialog: props.onOpenEditDialog,
			openOverflowDialog: props.onOpenOverflowDialog,
			commitAdd: props.onCommitAdd,
			commitUpdate: props.onCommitUpdate,
			commitDelete: props.onCommitDelete,
		}),
		[
			ownerState,
			t,
			props.pluginRuntime,
			props.storedEvents,
			props.onOpenCreateDialog,
			props.onOpenEventForm,
			props.onOpenEditDialog,
			props.onOpenOverflowDialog,
			props.onCommitAdd,
			props.onCommitUpdate,
			props.onCommitDelete,
		]
	)

	const formatters = useMemo(
		() =>
			createCalendarFormatters({
				view: state.view,
				locale: state.locale,
				timezone: state.timezone,
				timeFormat: options.timeFormat,
				explicitTimeFormat: options.timeFormat,
				slotHeaderFormat: options.slotHeaderFormat,
				eventTimeFormat: options.eventTimeFormat,
				dayHeaderFormat: options.dayHeaderFormat,
				titleFormat: options.titleFormat,
				displayEventTime: options.displayEventTime,
				displayEventEnd: options.displayEventEnd,
			}),
		[state.view, state.locale, state.timezone, options]
	)

	return { ownerState, actions, formatters }
}

export const useCalendarInteractionsBinding = ({
	rootRef,
	options,
	visibleEvents,
	actions,
	controller,
	onRequestScope,
	onPreviewUpdate,
}: {
	rootRef: RefObject<HTMLDivElement | null>
	options: DomCalendarOptions
	visibleEvents: DomCalendarEvent[]
	actions: RendererActions
	controller: HeadlessCalendarController
	onRequestScope: CalendarAppProps['onRequestScope']
	onPreviewUpdate: (preview: InteractionPreview | null) => void
}) => {
	const latestRef = useRef({
		options,
		visibleEvents,
		actions,
		controller,
		onRequestScope,
		onPreviewUpdate,
	})
	latestRef.current = {
		options,
		visibleEvents,
		actions,
		controller,
		onRequestScope,
		onPreviewUpdate,
	}

	const hasInteraction = Boolean(actions.pluginRuntime.getInteraction())

	useEffect(() => {
		const root = rootRef.current
		if (!(root && hasInteraction)) return
		const interaction = latestRef.current.actions.pluginRuntime.getInteraction()
		if (!interaction) return
		const handle = interaction.attach({
			root,
			resolveEvent: (eventId) =>
				latestRef.current.visibleEvents.find(
					(item) => String(item.id) === eventId
				),
			getHostState: () => {
				const cur = latestRef.current
				const calState = cur.controller.getState()
				const hasResources =
					typeof cur.options.resources === 'function' ||
					calState.resources.length > 0
				let scrollAxis: 'x' | 'y' | 'both' = 'both'
				if (hasResources) {
					scrollAxis = cur.options.orientation === 'horizontal' ? 'x' : 'y'
				}
				return {
					events: cur.visibleEvents,
					resources: calState.resources,
					timezone: calState.timezone,
					hiddenDays: calState.hiddenDays,
					businessHours: cur.options.businessHours,
					disableNonBusinessHours: cur.options.disableNonBusinessHours,
					disableCellClick: cur.options.disableCellClick,
					isCellDisabled: cur.options.isCellDisabled,
					eventAllow: cur.options.eventAllow,
					slotDurationMinutes: resolveSlotDuration(cur.options.slotDuration),
					scrollAxis,
				}
			},
			getInteraction: () =>
				latestRef.current.actions.pluginRuntime.getInteraction(),
			onEventClick: (event) => {
				const cur = latestRef.current
				handleCalendarEventClick(
					cur.options,
					cur.actions,
					event as DomCalendarEvent
				)
			},
			onPreviewChange: (preview) => {
				latestRef.current.onPreviewUpdate(preview)
			},
			onMoveCommit: (event, placement, info) => {
				const cur = latestRef.current
				const domEvt = event as DomCalendarEvent
				const updates: Partial<DomCalendarEventInput> = {
					start: placement.start,
					end: placement.end,
					allDay: placement.allDay,
				}
				if (placement.resourceIds !== undefined) {
					updates.resourceIds = placement.resourceIds
				} else if (!domEvt.resourceIds) {
					updates.resourceId = placement.resourceId
				}
				if (cur.actions.pluginRuntime.getEventManager(domEvt)) {
					cur.onRequestScope(domEvt, 'edit', (scope) => {
						cur.actions.commitUpdate(domEvt, updates, scope, info)
					})
					return
				}
				cur.actions.commitUpdate(domEvt, updates, 'this', info)
			},
			onResizeCommit: (event, placement, info) => {
				const cur = latestRef.current
				const domEvt = event as DomCalendarEvent
				const updates: Partial<DomCalendarEventInput> = {
					start: placement.start,
					end: placement.end,
				}
				if (cur.actions.pluginRuntime.getEventManager(domEvt)) {
					cur.onRequestScope(domEvt, 'edit', (scope) => {
						cur.actions.commitUpdate(domEvt, updates, scope, info)
					})
					return
				}
				cur.actions.commitUpdate(domEvt, updates, 'this', info)
			},
			onRangeSelect: (selection) => {
				const cur = latestRef.current
				if (cur.options.onRangeSelect) {
					cur.options.onRangeSelect(selection, cur.actions.openEventForm)
					return
				}
				cur.actions.openCreateDialog(selection)
			},
		})
		return () => {
			handle.destroy()
		}
	}, [rootRef, hasInteraction])
}
