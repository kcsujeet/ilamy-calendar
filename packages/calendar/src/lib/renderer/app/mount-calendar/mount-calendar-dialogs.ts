import type { CellInfo, OpenEventFormInput } from '@/'
import type { EventFormDialogState } from '@/lib/renderer/types/renderer-ui.types'
import type { MoreEventsDialogState } from '@/lib/renderer/types/renderer-ui.types'
import type { ScopeDialogState } from '@/lib/renderer/types/renderer-ui.types'
import type {
	DomCalendarEvent,
	DomMutationScope,
} from '@/lib/renderer/types/renderer.types'
import {
	CLOSED_EVENT_DIALOG,
	CLOSED_MORE_DIALOG,
	CLOSED_SCOPE_DIALOG,
} from '@/lib/renderer/constants/renderer.constants'

export const createDialogStateManager = ({
	getStoredEvents,
	computeVisibleEvents,
	onChange,
	onRenderOnly,
}: {
	getStoredEvents: () => DomCalendarEvent[]
	computeVisibleEvents: () => DomCalendarEvent[]
	onChange: () => void
	onRenderOnly: () => void
}) => {
	let eventDialog: EventFormDialogState = CLOSED_EVENT_DIALOG
	let moreDialog: MoreEventsDialogState = CLOSED_MORE_DIALOG
	let scopeDialog: ScopeDialogState = CLOSED_SCOPE_DIALOG

	return {
		getState: () => ({ eventDialog, moreDialog, scopeDialog }),
		getSelectedDate: () =>
			eventDialog.cell?.start ??
			(eventDialog.draft?.start ? String(eventDialog.draft.start) : null),
		closeEventDialog: () => {
			eventDialog = CLOSED_EVENT_DIALOG
			onChange()
		},
		closeMoreDialog: () => {
			moreDialog = CLOSED_MORE_DIALOG
			onRenderOnly()
		},
		closeScopeDialog: () => {
			scopeDialog = CLOSED_SCOPE_DIALOG
			onRenderOnly()
		},
		openCreateDialog: (cell?: CellInfo) => {
			moreDialog = CLOSED_MORE_DIALOG
			eventDialog = { open: true, event: null, cell }
			onChange()
		},
		openEditDialog: (event: DomCalendarEvent) => {
			eventDialog = { open: true, event }
			onChange()
		},
		openEventForm: (input?: OpenEventFormInput) => {
			moreDialog = CLOSED_MORE_DIALOG
			if (input?.id !== undefined) {
				const match =
					getStoredEvents().find((event) => event.id === input.id) ??
					computeVisibleEvents().find((event) => event.id === input.id)
				if (match) {
					eventDialog = { open: true, event: match }
					onChange()
					return
				}
			}
			eventDialog = { open: true, event: null, draft: input }
			onChange()
		},
		openOverflowDialog: (
			dateIso: string,
			title: string,
			events: DomCalendarEvent[]
		) => {
			eventDialog = CLOSED_EVENT_DIALOG
			moreDialog = { open: true, dateIso, title, events }
			onChange()
		},
		requestScope: (
			target: DomCalendarEvent,
			operation: 'edit' | 'delete',
			onConfirm: (scope: DomMutationScope) => void
		) => {
			scopeDialog = { open: true, event: target, operation, onConfirm }
			onRenderOnly()
		},
	}
}
