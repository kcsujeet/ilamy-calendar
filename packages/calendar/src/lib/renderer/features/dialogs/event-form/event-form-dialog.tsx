/** @jsxImportSource preact */
import { useMemo } from 'preact/hooks'
import {
	add,
	type CalendarEventInput,
	type CellInfo,
	type EventFormSlotContext,
	type HeadlessCalendarController,
	isBefore,
	now,
	type OpenEventFormInput,
	parseDate,
	toOffsetIso,
} from '@/'
import { DialogShell } from '@/lib/renderer/components/dialog-shell'
import type { EventFormDialogState } from '@/lib/renderer/types/renderer-ui.types'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarEvent,
	DomCalendarEventInput,
	DomCalendarOptions,
	DomMutationScope,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'

import { commitFormDelete } from '@/lib/renderer/features/dialogs/event-form/event-form-submit.utils'
import { NativeEventFormBody } from './event-form-body'

interface EventFormDialogProps {
	state: EventFormDialogState
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	onRequestScope: (
		event: DomCalendarEvent,
		mode: 'edit' | 'delete',
		onConfirm: (scope: DomMutationScope) => void
	) => void
	onClose: () => void
}

const resolveInitialRange = (
	dialogState: EventFormDialogState,
	calState: ReturnType<HeadlessCalendarController['getState']>
) => {
	const existing = dialogState.event
	if (existing) {
		return {
			initialStart: existing.start,
			initialEnd: existing.end,
			initialAllDay: Boolean(existing.allDay),
		}
	}
	const draft = dialogState.draft
	if (draft?.start) {
		const startIso = String(draft.start)
		const parsedStart =
			parseDate(startIso, calState.timezone) ?? now(calState.timezone)
		let endIso = toOffsetIso(add(parsedStart, 1, 'hour'))
		if (draft.end) endIso = String(draft.end)
		return {
			initialStart: startIso,
			initialEnd: endIso,
			initialAllDay: Boolean(draft.allDay),
		}
	}
	const cell = dialogState.cell
	if (cell) {
		return {
			initialStart: cell.start,
			initialEnd: cell.end,
			initialAllDay: Boolean(cell.allDay),
		}
	}
	const initialStart = calState.currentDate
	const parsed =
		parseDate(initialStart, calState.timezone) ?? now(calState.timezone)
	return {
		initialStart,
		initialEnd: toOffsetIso(add(parsed, 1, 'hour')),
		initialAllDay: false,
	}
}

const resolveResourceFromExisting = (
	existing: DomCalendarEvent | null
): string | number | undefined => {
	if (!existing) return undefined
	if (existing.resourceId !== undefined) return existing.resourceId
	if (existing.resourceIds?.length) return existing.resourceIds.at(0)
	return undefined
}

const resolveInitialResourceId = (
	existing: DomCalendarEvent | null,
	cell?: CellInfo,
	draft?: OpenEventFormInput
): string | number | undefined => {
	const existingResource = resolveResourceFromExisting(existing)
	if (existingResource !== undefined) return existingResource
	if (draft?.resourceId !== undefined) return draft.resourceId
	if (draft?.resource?.id !== undefined) return draft.resource.id
	return cell?.resource?.id
}

const resolveDisplayEnd = (
	initialStart: string,
	initialEnd: string,
	initialAllDay: boolean,
	timezone: string
) => {
	const startZoned = parseDate(initialStart, timezone) ?? now(timezone)
	const rawEndZoned =
		parseDate(initialEnd, timezone) ?? add(startZoned, 1, 'hour')
	let displayEndZoned = rawEndZoned
	if (
		initialAllDay &&
		!isBefore(rawEndZoned, add(startZoned, 1, 'day'), 'day')
	) {
		displayEndZoned = add(rawEndZoned, -1, 'day')
	}
	return { startZoned, displayEndZoned }
}

export const EventFormDialog = ({
	state: dialogState,
	controller,
	options,
	actions,
	onRequestScope,
	onClose,
}: EventFormDialogProps) => {
	const calState = controller.getState()
	const existing = dialogState.event
	const { initialStart, initialEnd, initialAllDay } = resolveInitialRange(
		dialogState,
		calState
	)
	const initialResourceId = resolveInitialResourceId(
		existing,
		dialogState.cell,
		dialogState.draft
	)

	const onDelete = useMemo(() => {
		if (!existing) return undefined
		return () => commitFormDelete({ existing, actions, onRequestScope })
	}, [existing, actions, onRequestScope])

	const slotContext = useMemo<EventFormSlotContext>(
		() => ({
			open: dialogState.open,
			event: existing,
			initialStart,
			initialEnd,
			initialAllDay,
			initialResourceId,
			resources: calState.resources,
			timezone: calState.timezone,
			locale: calState.locale,
			timeFormat: options.timeFormat ?? '12-hour',
			onAdd: (input: CalendarEventInput) => {
				actions.commitAdd(input as DomCalendarEventInput)
			},
			onUpdate: (id, updates) => {
				const target =
					existing ??
					(calState.events.find((entry) => entry.id === id) as
						DomCalendarEvent | undefined)
				if (!target) return
				const { id: _ignoredId, ...cleanUpdates } = updates
				if (actions.pluginRuntime.getEventManager(target)) {
					onRequestScope(target, 'edit', (scope) => {
						actions.commitUpdate(
							target,
							cleanUpdates as Partial<DomCalendarEventInput>,
							scope
						)
					})
					return
				}
				actions.commitUpdate(
					target,
					cleanUpdates as Partial<DomCalendarEventInput>,
					'this'
				)
			},
			onDelete,
			onClose,
			t: actions.t,
		}),
		[
			dialogState.open,
			existing,
			initialStart,
			initialEnd,
			initialAllDay,
			initialResourceId,
			calState.resources,
			calState.timezone,
			calState.locale,
			calState.events,
			options.timeFormat,
			onDelete,
			actions,
			onRequestScope,
			onClose,
		]
	)

	if (options.slots?.eventForm) {
		return (
			<SlotHost
				context={slotContext}
				slot={options.slots.eventForm}
				slotKey="eventForm"
			/>
		)
	}

	if (!dialogState.open) return null

	const title = actions.t(existing ? 'editEvent' : 'createEvent')

	const { startZoned, displayEndZoned } = resolveDisplayEnd(
		initialStart,
		initialEnd,
		initialAllDay,
		calState.timezone
	)

	return (
		<DialogShell
			onClose={onClose}
			open={dialogState.open}
			testId="dom-event-dialog"
			title={title}
		>
			<NativeEventFormBody
				actions={actions}
				existing={existing}
				firstDayOfWeek={calState.firstDayOfWeek}
				initialAllDay={initialAllDay}
				initialEnd={displayEndZoned}
				initialResourceId={initialResourceId}
				initialStart={startZoned}
				key={rendererKeys.key.eventFormKey(
					existing?.id,
					initialStart,
					initialEnd,
					initialResourceId
				)}
				locale={calState.locale}
				onClose={onClose}
				onRequestScope={onRequestScope}
				options={options}
				resources={calState.resources}
				seedDraft={dialogState.draft}
				timeFormat={options.timeFormat ?? '12-hour'}
				timezone={calState.timezone}
			/>
		</DialogShell>
	)
}
