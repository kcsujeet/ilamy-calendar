import { recurrencePlugin } from '@ilamy/calendar/plugins/recurrence'
import type { IlamyCalendarProps } from '@ilamy/calendar/react'
import { IlamyCalendar } from '@ilamy/calendar/react'
import { dummyEvents } from '@/lib/seed'

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000

const previewPlugins = [recurrencePlugin()]

const previewSlots: IlamyCalendarProps['slots'] = {
	header: () => null,
}

const previewSlotProps: IlamyCalendarProps['slotProps'] = {
	header: { style: { display: 'none' } },
}

const previewEvents: IlamyCalendarProps['events'] = dummyEvents.filter(
	(event) => Date.parse(event.end) - Date.parse(event.start) <= TWO_DAYS_MS
)

export function CalendarPreview() {
	return (
		<div className="hl-cut p-3 md:p-4">
			<div
				className="pointer-events-none select-none h-[440px] md:h-[520px] w-full"
				inert={true}
			>
				<IlamyCalendar
					dayMaxEvents={3}
					disableCellClick
					disableEventClick
					events={previewEvents}
					firstDayOfWeek="monday"
					nowIndicator
					plugins={previewPlugins}
					slotProps={previewSlotProps}
					slots={previewSlots}
				/>
			</div>
		</div>
	)
}
