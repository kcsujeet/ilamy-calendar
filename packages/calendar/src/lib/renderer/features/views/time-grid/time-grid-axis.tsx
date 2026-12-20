/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { toOffsetIso } from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'

export const TimeAxisColumn = ({
	hours,
	hasToday,
	currentHour,
	hourRowHeightPx,
	options,
	actions,
	formatters,
}: {
	hours: ZonedDate[]
	hasToday: boolean
	currentHour: number
	hourRowHeightPx: number
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}) => (
	<div
		data-ilamy-part="time-axis"
		data-sticky-inset="left"
		data-testid="dom-time-axis"
	>
		{hours.map((hour, index) => {
			let hourLabel: ComponentChildren = formatters.formatSlotHeader(hour)
			if (options.slots?.hour) {
				hourLabel = (
					<SlotHost
						context={{
							date: toOffsetIso(hour),
							view: actions.ownerState.view,
							orientation: actions.ownerState.orientation,
						}}
						slot={options.slots.hour}
						slotKey={`hour-${hour.hour}-${index}`}
					/>
				)
			}
			return (
				<div
					aria-current={
						hasToday && hour.hour === currentHour ? 'time' : undefined
					}
					data-hour={String(hour.hour).padStart(2, '0')}
					data-ilamy-part="time-axis-hour"
					key={rendererKeys.key.timeAxisHour(hour.hour, index)}
					style={{ height: `${hourRowHeightPx}px` }}
				>
					{hourLabel}
				</div>
			)
		})}
	</div>
)
