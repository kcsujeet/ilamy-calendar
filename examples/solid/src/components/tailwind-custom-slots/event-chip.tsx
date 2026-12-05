import type { EventSlotContext } from '@ilamy/calendar'
import type { Accessor } from 'solid-js'

export function SolidEventChip(ctx: Accessor<EventSlotContext>) {
	return (
		<div class="truncate px-1.5 py-0.5 text-xs font-semibold">
			{ctx().event.title}
		</div>
	) as unknown as Node
}
