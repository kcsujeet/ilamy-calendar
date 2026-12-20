import type { Resource } from '@/'
import type { TimeGridColumnViewModel } from '@/lib/view-models/time-resource-views.types'
import type { DomCalendarEvent } from '@/lib/renderer/types/renderer.types'

interface AllDayGroup {
	resource?: Resource
	startColIdx: number
	days: TimeGridColumnViewModel['day'][]
	events: DomCalendarEvent[]
}

const appendUniqueEvents = (
	target: DomCalendarEvent[],
	incoming: DomCalendarEvent[]
) => {
	const seenIds = new Set(target.map((event) => event.id))
	for (const evt of incoming) {
		if (!seenIds.has(evt.id)) {
			seenIds.add(evt.id)
			target.push(evt)
		}
	}
}

export const groupAllDayColumns = (
	columns: TimeGridColumnViewModel[]
): AllDayGroup[] => {
	const groups: AllDayGroup[] = []
	for (let idx = 0; idx < columns.length; idx++) {
		const col = columns.at(idx)
		if (!col) continue
		const currentGroup = groups.at(-1)
		const sameResource =
			currentGroup &&
			String(currentGroup.resource?.id ?? '__default__') ===
				String(col.resource?.id ?? '__default__')
		if (!sameResource) {
			groups.push({
				resource: col.resource,
				startColIdx: idx,
				days: [col.day],
				events: [...(col.allDayEvents as DomCalendarEvent[])],
			})
			continue
		}
		currentGroup.days.push(col.day)
		appendUniqueEvents(
			currentGroup.events,
			col.allDayEvents as DomCalendarEvent[]
		)
	}
	return groups
}

export const matchesResourcePreview = (
	preview: DomCalendarEvent | null | undefined,
	resource?: Resource
): boolean => {
	if (!preview?.allDay) return false
	if (!resource) return true
	if (preview.resourceIds) {
		return preview.resourceIds.some((id) => String(id) === String(resource.id))
	}
	return String(preview.resourceId ?? '') === String(resource.id)
}
