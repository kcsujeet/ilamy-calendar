/** @jsxImportSource react */
import { useContext, useMemo, useSyncExternalStore } from 'react'
import { buildIlamyCalendarApi } from '@/features/adapters/react/calendar-context.utils'
import { CalendarContext } from './calendar-context'
import type { IlamyCalendarApi } from './react.types'

/**
 * Returns the live reactive `IlamyCalendarApi` from `<IlamyCalendar>` context
 * or `<CalendarTestProvider>`. Throws when called outside a provider.
 */
export function useIlamyCalendarContext(): IlamyCalendarApi {
	const source = useContext(CalendarContext)
	if (!source) {
		throw new Error(
			'useIlamyCalendarContext must be used inside <IlamyCalendar>'
		)
	}
	const snapKey = useSyncExternalStore(
		source.subscribeAll,
		source.getSnapshotKey,
		source.getSnapshotKey
	)
	return useMemo(() => {
		void snapKey
		return buildIlamyCalendarApi(source)
	}, [source, snapKey])
}
