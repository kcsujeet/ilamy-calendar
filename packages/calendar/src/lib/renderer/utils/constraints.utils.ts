import {
	type BusinessHours,
	type CellInfo,
	isSelectionAllowed,
} from '../../../index'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '../types/renderer.types'

export const resolveEffectiveBusinessHours = (
	options: DomCalendarOptions,
	resource?: { businessHours?: BusinessHours | BusinessHours[] }
): BusinessHours | BusinessHours[] | undefined =>
	resource?.businessHours ?? options.businessHours

const canCommitSelection = (
	cellInfo: CellInfo,
	options: DomCalendarOptions,
	timezone: string
): boolean => {
	if (options.disableCellClick) return false
	if (options.isCellDisabled?.(cellInfo)) return false
	return isSelectionAllowed(
		cellInfo,
		{
			businessHours: options.businessHours,
			disableNonBusinessHours: options.disableNonBusinessHours,
		},
		timezone
	)
}

/** Handles clicking an event bar/item: `onEventClick` suppresses the default edit dialog. */
export const handleCalendarEventClick = (
	options: Pick<DomCalendarOptions, 'disableEventClick' | 'onEventClick'>,
	actions: Pick<RendererActions, 'openEditDialog'>,
	event: DomCalendarEvent
): void => {
	if (options.disableEventClick) return
	if (options.onEventClick) {
		options.onEventClick(event)
		return
	}
	actions.openEditDialog(event)
}

/** Handles clicking a calendar cell: `onCellClick` suppresses the default create dialog. */
export const handleCalendarCellClick = (
	options: DomCalendarOptions,
	actions: Pick<RendererActions, 'openCreateDialog'>,
	cellInfo: CellInfo,
	timezone: string
): void => {
	if (!canCommitSelection(cellInfo, options, timezone)) return
	if (options.onCellClick) {
		options.onCellClick(cellInfo)
		return
	}
	actions.openCreateDialog(cellInfo)
}
