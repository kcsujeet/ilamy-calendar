/** @jsxImportSource preact */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { CalendarEvent, PluginEventFormContext } from '@/'
import type { EventFormBodyProps } from '@/lib/renderer/types/renderer-ui.types'
import {
	buildSubmittedPayload,
	commitFormDelete,
	commitFormSave,
	computeSubmitRange,
	isAllowedByBusinessHours,
} from '@/lib/renderer/features/dialogs/event-form/event-form-submit.utils'
import {
	createInitialEventDraft,
	keepEndAfterStart,
	openedLengthMinutes,
} from './event-form.utils'
import type { ScheduleFieldsState } from '@/lib/renderer/types/renderer-ui.types'

export const useNativeEventForm = (props: EventFormBodyProps) => {
	const {
		existing,
		seedDraft,
		resources,
		timezone,
		locale,
		firstDayOfWeek,
		options,
		actions,
		onRequestScope,
		onClose,
	} = props
	const { t } = actions
	const [draft, setDraft] = useState(() =>
		createInitialEventDraft({
			initialAllDay: props.initialAllDay,
			initialStart: props.initialStart,
			initialEnd: props.initialEnd,
			initialResourceId: props.initialResourceId,
			resources,
			fallbackTitle: t('newEvent'),
			existing,
			seedDraft,
		})
	)
	const openedLength = useMemo(
		() =>
			openedLengthMinutes(
				props.initialStart,
				props.initialEnd,
				props.initialAllDay
			),
		[props.initialStart, props.initialEnd, props.initialAllDay]
	)
	const [pluginFields, setPluginFields] = useState<Partial<CalendarEvent>>(
		() => (existing ? {} : { ...seedDraft })
	)
	const [validationError, setValidationError] = useState<string | null>(null)
	const titleInputRef = useRef<HTMLInputElement>(null)

	useEffect(() => {
		titleInputRef.current?.focus()
	}, [])

	const patch = <K extends keyof typeof draft>(
		key: K,
		value: (typeof draft)[K]
	) => setDraft((prev) => ({ ...prev, [key]: value }))

	const patchSchedule = (
		movedEdge: 'start' | 'end',
		nextFields: Partial<ScheduleFieldsState>
	) =>
		setDraft((prev) =>
			keepEndAfterStart(
				{ ...prev, ...nextFields, scheduleDirty: true },
				movedEdge,
				openedLength,
				timezone
			)
		)

	const liveRange = useMemo(() => {
		if (existing && !draft.scheduleDirty) {
			return {
				start: existing.start,
				end: existing.end,
				allDay: Boolean(existing.allDay),
			}
		}
		return computeSubmitRange({
			allDay: draft.allDay,
			startDate: draft.startDate,
			endDate: draft.endDate,
			startTime: draft.startTime,
			endTime: draft.endTime,
			timezone,
		})
	}, [
		existing,
		draft.scheduleDirty,
		draft.allDay,
		draft.startDate,
		draft.endDate,
		draft.startTime,
		draft.endTime,
		timezone,
	])

	const handleSubmit = (evt: Event) => {
		evt.preventDefault()
		const chosenResource = resources.find(
			(resource) => String(resource.id) === draft.resourceId
		)
		const allowed = isAllowedByBusinessHours(
			liveRange,
			existing,
			chosenResource,
			options,
			timezone
		)
		if (!allowed) {
			setValidationError('Selected time is outside business hours.')
			return
		}
		const payload = buildSubmittedPayload({
			existing,
			title: draft.title,
			description: draft.description,
			location: draft.location,
			range: liveRange,
			colorChanged: draft.colorChanged,
			bgColor: draft.bgColor,
			fgColor: draft.fgColor,
			chosenResource,
			resourceDirty: draft.resourceDirty,
			pluginFields,
		})
		commitFormSave({ existing, payload, actions, onRequestScope, onClose })
	}

	const handleDelete = () => {
		if (!existing) return
		onClose()
		commitFormDelete({ existing, actions, onRequestScope })
	}

	const pluginFormContext = useMemo<PluginEventFormContext>(
		() => ({
			event: {
				...pluginFields,
				...(existing ?? {}),
				...pluginFields,
				title: draft.title,
				start: liveRange.start,
				end: liveRange.end,
				allDay: liveRange.allDay,
			},
			onChange: (updates) =>
				setPluginFields((prev) => ({ ...prev, ...updates })),
			rawEvents: actions.rawEvents,
			firstDayOfWeek,
			timezone,
			locale,
			t,
		}),
		[
			pluginFields,
			existing,
			draft.title,
			liveRange.start,
			liveRange.end,
			liveRange.allDay,
			actions.rawEvents,
			firstDayOfWeek,
			timezone,
			locale,
			t,
		]
	)

	return {
		draft,
		setDraft,
		validationError,
		titleInputRef,
		patch,
		patchSchedule,
		handleSubmit,
		handleDelete,
		pluginFormContext,
	}
}
