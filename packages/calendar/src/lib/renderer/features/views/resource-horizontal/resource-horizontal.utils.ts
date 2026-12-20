import type { PrecomputedHourSlot } from '@/lib/renderer/types/renderer-ui.types'
import { add, dayKey, layoutHorizontal, toOffsetIso, toUtcIso } from '@/'
import type { HorizontalPositionedEvent } from '@/lib/layout/layout.types'
import type { ResourceTimelineRowViewModel } from '@/lib/view-models/time-resource-views.types'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { formatSubCellSnapMinutes } from '@/utils/helpers.utils'

export const resolveHorizontalHeaderMeta = (
	options: DomCalendarOptions,
	actions: RendererActions,
	colTemplate: string
) => ({
	isSticky: options.stickyViewHeader !== false,
	resHeaderSlot: buildSlotProps(
		options.slotProps,
		'resourceHeader',
		actions.ownerState
	),
	dayHeaderSlot: buildSlotProps(
		options.slotProps,
		'dayHeader',
		actions.ownerState
	),
	viewHeaderSlot: buildSlotProps(
		options.slotProps,
		'viewHeader',
		actions.ownerState,
		undefined,
		{ gridTemplateColumns: colTemplate }
	),
})

export const buildPrecomputedHourSlots = (
	hourSlots: ZonedDate[],
	snapDuration: number | undefined
): PrecomputedHourSlot[] => {
	const snapMinutes = formatSubCellSnapMinutes(snapDuration, 60)
	return hourSlots.map((slotStart) => {
		const slotEnd = add(slotStart, 1, 'hour')
		return {
			slotStart,
			slotIso: toOffsetIso(slotStart),
			slotEndIso: toOffsetIso(slotEnd),
			startUtcIso: toUtcIso(slotStart),
			endUtcIso: toUtcIso(slotEnd),
			dateKey: dayKey(slotStart),
			hour: slotStart.hour,
			snapMinutes,
		}
	})
}

export const buildHourlyDayGroups = ({
	days,
	hourSlots,
	hoursPerDay,
	dayCount,
	rowModel,
	dayMaxEvents,
	dragPreviewEvent,
	nowIndicatorPercent,
}: {
	days: ZonedDate[]
	hourSlots: ZonedDate[]
	hoursPerDay: number
	dayCount: number
	rowModel: ResourceTimelineRowViewModel
	dayMaxEvents: number
	dragPreviewEvent: DomCalendarEvent | null
	nowIndicatorPercent: number | null
}) => {
	const { resource } = rowModel
	let previewMatchesResource = false
	if (dragPreviewEvent !== null) {
		if (dragPreviewEvent.resourceIds) {
			previewMatchesResource = dragPreviewEvent.resourceIds.some(
				(id) => String(id) === String(resource.id)
			)
		} else {
			previewMatchesResource =
				String(dragPreviewEvent.resourceId ?? '') === String(resource.id)
		}
	}

	return days.map((_, dIdx) => {
		const slots = hourSlots.slice(dIdx * hoursPerDay, (dIdx + 1) * hoursPerDay)
		let layout = rowModel.hourlyLayout
		if (!(dayCount === 1 && layout)) {
			layout = layoutHorizontal({
				events: rowModel.events,
				days: slots,
				dayMaxEvents,
				gridType: 'hour',
			})
		}
		let previews: HorizontalPositionedEvent[] = []
		if (previewMatchesResource && dragPreviewEvent) {
			previews = layoutHorizontal({
				events: [dragPreviewEvent],
				days: slots,
				dayMaxEvents: 100,
				gridType: 'hour',
			}).positionedEvents
		}
		let dayNowPercent: number | null = null
		if (nowIndicatorPercent !== null) {
			dayNowPercent = nowIndicatorPercent * dayCount - dIdx * 100
		}
		return { slots, layout, previews, dayNowPercent }
	})
}
