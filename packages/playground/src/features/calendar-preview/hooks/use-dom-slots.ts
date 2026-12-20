import type { CalendarEvent, CalendarSlots } from '@ilamy/calendar'
import { useMemo } from 'react'
import type { PlaygroundSettings } from '@/types/settings-form.types'
import {
	createDomEventSlot,
	createDomHeaderSlot,
	createDomResourceSlot,
} from '../utils/dom-custom-renderers.utils'
import {
	createDomCurrentTimeIndicatorSlot,
	createDomEventFormSlot,
	createDomHourSlot,
} from '../utils/dom-form-slot.utils'

export const useDomSlots = ({
	values,
	resourceEvents,
	allDayLabel,
}: {
	values: PlaygroundSettings
	resourceEvents: CalendarEvent[]
	allDayLabel: string
}): CalendarSlots | undefined => {
	const isNonReact = values.framework !== 'react'
	const domEventSlot = useMemo(() => {
		if (!isNonReact || !values.useCustomEventRenderer) return undefined
		return createDomEventSlot(values.eventHeight, allDayLabel)
	}, [
		isNonReact,
		values.useCustomEventRenderer,
		values.eventHeight,
		allDayLabel,
	])
	const domHeaderSlot = useMemo(() => {
		if (!isNonReact || !values.useCustomCalendarHeader) return undefined
		return createDomHeaderSlot()
	}, [isNonReact, values.useCustomCalendarHeader])
	const domResourceSlot = useMemo(() => {
		if (!isNonReact || !values.useCustomResourceRenderer) return undefined
		return createDomResourceSlot(resourceEvents)
	}, [isNonReact, values.useCustomResourceRenderer, resourceEvents])
	const domEventFormSlot = useMemo(() => {
		if (!isNonReact || !values.useCustomEventForm) return undefined
		return createDomEventFormSlot()
	}, [isNonReact, values.useCustomEventForm])
	const domHourSlot = useMemo(() => {
		if (!isNonReact || !values.useCustomHourRenderer) return undefined
		return createDomHourSlot(values.timezone)
	}, [isNonReact, values.useCustomHourRenderer, values.timezone])
	const domNowIndicatorSlot = useMemo(() => {
		if (!isNonReact || !values.useCustomCurrentTimeIndicator) return undefined
		return createDomCurrentTimeIndicatorSlot(values.timezone, values.locale)
	}, [
		isNonReact,
		values.useCustomCurrentTimeIndicator,
		values.timezone,
		values.locale,
	])

	return useMemo<CalendarSlots | undefined>(() => {
		const slotsObj: CalendarSlots = {}
		if (domEventSlot) slotsObj.event = domEventSlot
		if (domHeaderSlot) slotsObj.header = domHeaderSlot
		if (domResourceSlot) slotsObj.resource = domResourceSlot
		if (domEventFormSlot) slotsObj.eventForm = domEventFormSlot
		if (domHourSlot) slotsObj.hour = domHourSlot
		if (domNowIndicatorSlot) slotsObj.currentTimeIndicator = domNowIndicatorSlot
		return Object.keys(slotsObj).length > 0 ? slotsObj : undefined
	}, [
		domEventSlot,
		domHeaderSlot,
		domResourceSlot,
		domEventFormSlot,
		domHourSlot,
		domNowIndicatorSlot,
	])
}
