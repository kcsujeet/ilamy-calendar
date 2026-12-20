import type { CalendarEvent } from '@ilamy/calendar'
import { createContext } from 'react'

export const CustomSlotDataContext = createContext<{
	eventHeight: number
	resourceEvents: CalendarEvent[]
}>({ eventHeight: 24, resourceEvents: [] })
