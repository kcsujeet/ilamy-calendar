import type { EventDelta } from '@ilamy/calendar'
import type { GrabOffset } from '@/features/plugins/interaction/interaction.types'

export const NO_GRAB_OFFSET: GrabOffset = { minutes: 0, days: 0 }

export const MOVE_THRESHOLD_PX = 5

export const SELECT_THRESHOLD_PX = 2

export const RESIZE_THRESHOLD_PX = 5

export const MINUTES_PER_HOUR = 60

export const ZERO_DELTA: EventDelta = { days: 0, milliseconds: 0 }

export const DEFAULT_LONG_PRESS_MS = 200

export const DEFAULT_TOUCH_CANCEL_SLOP_PX = 10
