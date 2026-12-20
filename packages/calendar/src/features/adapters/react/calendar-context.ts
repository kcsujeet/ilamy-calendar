import { type Context, createContext } from 'react'
import type { CalendarContextSource } from './react.types'

export const CalendarContext: Context<CalendarContextSource | null> =
	createContext<CalendarContextSource | null>(null)
