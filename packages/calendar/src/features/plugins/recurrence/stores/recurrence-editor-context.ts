import type { RecurrenceEditorContextValue } from '@/features/plugins/recurrence/recurrence.types'
import { createContext } from 'preact'

export const RecurrenceEditorContext = createContext<
	RecurrenceEditorContextValue | undefined
>(undefined)
