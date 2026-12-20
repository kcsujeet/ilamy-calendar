/** @jsxImportSource preact */
import { useMemo } from 'preact/hooks'
import type {
	HeadlessCalendarController,
	Resource,
	ResourceSlotContext,
} from '@/'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type { DomCalendarOptions } from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'

interface ResourceHeaderContentProps {
	resource: Resource
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	truncate?: boolean
}

export const ResourceHeaderContent = ({
	resource,
	controller,
	options,
	truncate = false,
}: ResourceHeaderContentProps) => {
	const state = controller.getState()
	const slotCtx = useMemo<ResourceSlotContext>(
		() => ({
			resource,
			view: state.view,
			orientation: options.orientation ?? 'horizontal',
		}),
		[resource, state.view, options.orientation]
	)
	const slotKey = rendererKeys.key.slot('resource', resource.id)

	if (options.slots?.resource) {
		return (
			<SlotHost
				context={slotCtx}
				slot={options.slots.resource}
				slotKey={slotKey}
			/>
		)
	}
	return (
		<div
			data-ilamy-part="col-header-label"
			style={
				truncate ? { overflow: 'hidden', textOverflow: 'ellipsis' } : undefined
			}
			title={resource.title}
		>
			{resource.title}
		</div>
	)
}
