/** @jsxImportSource preact */
import type { RefObject } from 'preact'
import { useMemo, useState } from 'preact/hooks'
import type { EventsFetcher, InteractionPreview, ResourcesFetcher } from '@/'
import {
	useInvalidSlotPropsWarning,
	useOrientationWithoutResourcesWarning,
	useRangeSelectWithoutDragToCreateWarning,
} from '@/lib/renderer/hooks/use-prop-warnings'
import { useRangeFetcher } from '@/lib/renderer/hooks/use-range-fetcher'
import type { CalendarAppProps } from '@/lib/renderer/types/renderer-ui.types'
import {
	useCalendarFormattersAndActions,
	useCalendarInteractionsBinding,
	useCombinedLoading,
	useLiveAnnouncement,
} from './calendar-app-hooks'

const hasResourcesConfig = (
	resourceCount: number,
	optionResources: CalendarAppProps['options']['resources']
): boolean => {
	if (resourceCount > 0) return true
	if (Array.isArray(optionResources)) return optionResources.length > 0
	return typeof optionResources === 'function'
}

export const useCalendarRuntime = (
	props: CalendarAppProps,
	rootRef: RefObject<HTMLDivElement | null>
) => {
	const { controller, options, pluginRuntime, storedEvents } = props
	const state = controller.getState()
	const hasConfiguredResources = hasResourcesConfig(
		state.resources.length,
		options.resources
	)
	const hasDragToCreate = Boolean(
		pluginRuntime.getInteraction()?.getOptions?.().dragToCreate
	)
	useInvalidSlotPropsWarning(options.slotMinTime, options.slotMaxTime)
	useOrientationWithoutResourcesWarning(
		options.orientation,
		hasConfiguredResources
	)
	useRangeSelectWithoutDragToCreateWarning(
		Boolean(options.onRangeSelect),
		hasDragToCreate
	)
	const { ownerState, actions, formatters } = useCalendarFormattersAndActions({
		state,
		options,
		props,
	})
	const visibleEvents = useMemo(
		() =>
			pluginRuntime.transformEvents(storedEvents, {
				start: state.visibleRange.start,
				end: state.visibleRange.end,
				timezone: state.timezone,
			}),
		[
			pluginRuntime,
			storedEvents,
			state.visibleRange.start,
			state.visibleRange.end,
			state.timezone,
		]
	)
	const eventsFetcher: EventsFetcher | undefined =
		typeof options.events === 'function' ? options.events : undefined
	const resourcesFetcher: ResourcesFetcher | undefined =
		typeof options.resources === 'function' ? options.resources : undefined

	const trackLoading = useCombinedLoading(options.loading)

	const [dragPreview, setDragPreview] = useState<InteractionPreview | null>(
		null
	)
	const { refetch } = useRangeFetcher({
		name: 'events',
		fetcher: eventsFetcher,
		followsRange: true,
		visibleRange: state.visibleRange,
		timezone: state.timezone,
		lazyFetching: options.lazyFetching,
		loading: trackLoading.events,
		onError: options.onEventsError,
		onResult: props.onFetchedEvents,
	})
	props.registerRefetchEvents(refetch)

	const { refetch: refetchResources } = useRangeFetcher({
		name: 'resources',
		fetcher: resourcesFetcher,
		followsRange: Boolean(options.refetchResourcesOnNavigate),
		visibleRange: state.visibleRange,
		timezone: state.timezone,
		lazyFetching: options.lazyFetching,
		loading: trackLoading.resources,
		onError: options.onResourcesError,
		onResult: props.onFetchedResources,
	})
	props.registerRefetchResources(refetchResources)

	const liveAnnouncement = useLiveAnnouncement(state)
	useCalendarInteractionsBinding({
		rootRef,
		options,
		visibleEvents,
		actions,
		controller,
		onRequestScope: props.onRequestScope,
		onPreviewUpdate: setDragPreview,
	})

	return {
		state,
		ownerState,
		actions,
		formatters,
		visibleEvents,
		dragPreview,
		liveAnnouncement,
	}
}
