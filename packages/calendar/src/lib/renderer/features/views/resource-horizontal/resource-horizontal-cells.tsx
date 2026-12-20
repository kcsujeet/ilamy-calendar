/** @jsxImportSource preact */
import type { HeadlessCalendarController, Resource } from '@/'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { ResourceHeaderContent } from '../resource-header-content'

export const ResourceLabelCell = ({
	resource,
	controller,
	options,
	actions,
}: {
	resource: Resource
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	const slotStyle = buildSlotProps(
		options.slotProps,
		'resourceHeader',
		actions.ownerState,
		undefined,
		{
			backgroundColor: resource.backgroundColor,
			color: resource.color,
		}
	)
	return (
		<div
			className={slotStyle.className}
			data-ilamy-slot="resource-header"
			data-resource-id={String(resource.id)}
			data-sticky="true"
			data-sticky-inset="left"
			data-testid={rendererKeys.testId.resourceHeader(resource.id)}
			style={slotStyle.style}
		>
			<ResourceHeaderContent
				controller={controller}
				options={options}
				resource={resource}
				truncate
			/>
		</div>
	)
}

export const HorizontalGridCorner = ({
	slot,
	label,
	spanTwoRows = false,
}: {
	slot: ReturnType<typeof buildSlotProps>
	label: string
	spanTwoRows?: boolean
}) => {
	let style = slot.style
	if (spanTwoRows) {
		style = { ...slot.style, gridRow: '1 / span 2', gridColumn: '1' }
	}
	return (
		<div
			className={slot.className}
			data-ilamy-part="header-corner"
			data-ilamy-slot="resource-header"
			data-sticky="true"
			data-sticky-inset="left"
			style={style}
		>
			{label}
		</div>
	)
}
