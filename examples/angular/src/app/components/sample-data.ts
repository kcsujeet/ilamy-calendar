import {
	add,
	type CalendarEvent,
	now,
	toOffsetIso,
	withTime,
} from '@ilamy/calendar'
import { agendaPlugin } from '@ilamy/calendar/plugins/agenda'
import { icalPlugin } from '@ilamy/calendar/plugins/ical'
import { interactionPlugin } from '@ilamy/calendar/plugins/interaction'
import { recurrencePlugin } from '@ilamy/calendar/plugins/recurrence'
import { yearPlugin } from '@ilamy/calendar/plugins/year'

const today = now()

export const sampleEvents: CalendarEvent[] = [
	{
		id: '1',
		title: 'Team Standup',
		start: toOffsetIso(withTime(today, { hour: 9, minute: 30 })),
		end: toOffsetIso(withTime(today, { hour: 10, minute: 0 })),
		backgroundColor: '#dbeafe',
		color: '#1d4ed8',
	},
	{
		id: '2',
		title: 'Architecture Sync',
		start: toOffsetIso(
			withTime(add(today, 1, 'day'), { hour: 14, minute: 0 })
		),
		end: toOffsetIso(withTime(add(today, 1, 'day'), { hour: 15, minute: 30 })),
		backgroundColor: '#f3e8ff',
		color: '#6d28d9',
	},
	{
		id: '3',
		title: 'Sprint Planning',
		start: toOffsetIso(withTime(add(today, 2, 'day'), { hour: 0, minute: 0 })),
		end: toOffsetIso(withTime(add(today, 4, 'day'), { hour: 0, minute: 0 })),
		allDay: true,
		backgroundColor: '#d1fae5',
		color: '#047857',
	},
]

export const calendarPlugins = [
	recurrencePlugin(),
	interactionPlugin({ dragToCreate: true }),
	yearPlugin(),
	agendaPlugin(),
	icalPlugin(),
]
