import { useContext } from 'preact/hooks'
import { RecurrenceEditorContext } from './recurrence-editor-context'
import type { RecurrenceEditorContextValue } from '@/features/plugins/recurrence/recurrence.types'

export const useRecurrenceEditor = (): RecurrenceEditorContextValue => {
	const ctx = useContext(RecurrenceEditorContext)
	if (!ctx) {
		throw new Error('useRecurrenceEditor must be used within RecurrenceEditor')
	}
	return ctx
}
