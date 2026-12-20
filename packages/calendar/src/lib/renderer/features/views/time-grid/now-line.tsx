/** @jsxImportSource preact */
import type { Resource } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { buildVerticalNowSlotContext } from './time-grid.utils'

export const NowLine = ({
	percent,
	day,
	hours,
	resource,
	timezone,
	view,
	showDot = true,
	options,
	actions,
}: {
	percent: number | null
	day: ZonedDate
	hours: ZonedDate[]
	resource?: Resource
	timezone: string
	view: 'day' | 'week' | 'month'
	showDot?: boolean
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	if (percent === null) return null
	const nowSlot = buildSlotProps(
		options.slotProps,
		'nowIndicator',
		actions.ownerState,
		undefined,
		{ left: '0', right: '0', top: `${percent}%`, transform: 'translateY(-50%)' }
	)
	const customSlot = options.slots?.currentTimeIndicator
	const showCustom = Boolean(customSlot && hours.length > 0)

	let content = (
		<>
			{showDot && (
				<span data-ilamy-part="now-line-dot" data-testid="current-time-dot" />
			)}
			<span data-ilamy-part="now-line-bar" />
		</>
	)
	if (showCustom && customSlot) {
		content = (
			<SlotHost
				context={buildVerticalNowSlotContext({
					day,
					hours,
					timezone,
					percent,
					view,
					resource,
				})}
				slot={customSlot}
				slotKey="now-indicator"
			/>
		)
	}
	return (
		<div
			className={nowSlot.className}
			data-ilamy-slot="now-indicator"
			data-testid="current-time-indicator"
			style={nowSlot.style}
		>
			{content}
		</div>
	)
}
