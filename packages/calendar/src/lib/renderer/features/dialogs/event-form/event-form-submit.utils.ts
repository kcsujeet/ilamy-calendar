import {
	add,
	type CalendarEvent,
	fromFields,
	isBefore,
	isRangeWithinBusinessHours,
	parseDate,
	type Resource,
	startOf,
	toOffsetIso,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { resolveEffectiveBusinessHours } from '@/lib/renderer/utils/constraints.utils'
import type { EventFormBodyProps } from '@/lib/renderer/types/renderer-ui.types'

export const computeSubmitRange = ({
	allDay,
	startDate,
	endDate,
	startTime,
	endTime,
	timezone,
}: {
	allDay: boolean
	startDate: ZonedDate
	endDate: ZonedDate
	startTime: { hour: number; minute: number }
	endTime: { hour: number; minute: number }
	timezone: string
}) => {
	if (allDay) {
		const sd = startOf(startDate, 'day')
		const rawEd = startOf(endDate, 'day')
		let ed = add(rawEd, 1, 'day')
		if (isBefore(rawEd, sd, 'day')) ed = add(sd, 1, 'day')
		return { start: toOffsetIso(sd), end: toOffsetIso(ed), allDay: true }
	}
	const sz = fromFields(
		{
			year: startDate.year,
			month: startDate.month,
			day: startDate.day,
			hour: startTime.hour,
			minute: startTime.minute,
		},
		timezone
	)
	let ez = fromFields(
		{
			year: endDate.year,
			month: endDate.month,
			day: endDate.day,
			hour: endTime.hour,
			minute: endTime.minute,
		},
		timezone
	)
	if (!isBefore(sz, ez)) {
		ez = add(sz, 1, 'hour')
	}
	return { start: toOffsetIso(sz), end: toOffsetIso(ez), allDay: false }
}

export const isAllowedByBusinessHours = (
	range: { start: string; end: string; allDay: boolean },
	_existing: DomCalendarEvent | null,
	chosenResource: Resource | undefined,
	options: DomCalendarOptions,
	timezone: string
): boolean => {
	if (!options.disableNonBusinessHours) return true
	const effHours = resolveEffectiveBusinessHours(options, chosenResource)
	const rStart = parseDate(range.start, timezone)
	const rEnd = parseDate(range.end, timezone)
	if (!effHours || !rStart || !rEnd) return true
	return isRangeWithinBusinessHours({
		start: rStart,
		end: rEnd,
		allDay: range.allDay,
		businessHours: effHours,
	})
}

const resolvePayloadColors = (
	existing: DomCalendarEvent | null,
	colorChanged: boolean,
	bgColor: string,
	fgColor: string
) => {
	if (!colorChanged && existing) {
		return { backgroundColor: existing.backgroundColor, color: existing.color }
	}
	return { backgroundColor: bgColor, color: fgColor }
}

const trimOptional = (value: string): string | undefined =>
	value.trim() || undefined

const resolvePayloadResource = (
	existing: DomCalendarEvent | null,
	chosenResource: Resource | undefined,
	resourceDirty: boolean
) => {
	const preserveCrossResource =
		!resourceDirty &&
		existing?.resourceId === undefined &&
		Boolean(existing?.resourceIds?.length)
	if (preserveCrossResource) {
		return { resourceIds: existing?.resourceIds }
	}
	return { resourceId: chosenResource?.id }
}

export const buildSubmittedPayload = (params: {
	existing: DomCalendarEvent | null
	title: string
	description: string
	location: string
	range: { start: string; end: string; allDay: boolean }
	colorChanged: boolean
	bgColor: string
	fgColor: string
	chosenResource: Resource | undefined
	resourceDirty: boolean
	pluginFields: Partial<CalendarEvent>
}): DomCalendarEventInput => {
	const colors = resolvePayloadColors(
		params.existing,
		params.colorChanged,
		params.bgColor,
		params.fgColor
	)
	return {
		...params.pluginFields,
		id: params.existing?.id ?? `evt-${Date.now()}`,
		title: trimOptional(params.title) ?? 'Untitled Event',
		start: params.range.start,
		end: params.range.end,
		allDay: params.range.allDay,
		backgroundColor: colors.backgroundColor,
		color: colors.color,
		description: trimOptional(params.description),
		location: trimOptional(params.location),
		...resolvePayloadResource(
			params.existing,
			params.chosenResource,
			params.resourceDirty
		),
	}
}

export const commitFormSave = ({
	existing,
	payload,
	actions,
	onRequestScope,
	onClose,
}: {
	existing: DomCalendarEvent | null
	payload: DomCalendarEventInput
	actions: RendererActions
	onRequestScope: EventFormBodyProps['onRequestScope']
	onClose: () => void
}) => {
	onClose()
	if (existing) {
		const { id: _ignoredId, ...updates } = payload
		if (actions.pluginRuntime.getEventManager(existing)) {
			onRequestScope(existing, 'edit', (scope) => {
				actions.commitUpdate(existing, updates, scope)
			})
			return
		}
		actions.commitUpdate(existing, updates, 'this')
		return
	}
	actions.commitAdd(payload)
}

export const commitFormDelete = ({
	existing,
	actions,
	onRequestScope,
}: {
	existing: DomCalendarEvent
	actions: RendererActions
	onRequestScope: EventFormBodyProps['onRequestScope']
}) => {
	if (actions.pluginRuntime.getEventManager(existing)) {
		onRequestScope(existing, 'delete', (scope) => {
			actions.commitDelete(existing, scope)
		})
		return
	}
	actions.commitDelete(existing, 'this')
}
