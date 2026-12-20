import type { RecurrenceScope } from '@ilamy/calendar'
import { Columns3, Grid2x2, Grid3x3, List, Square } from 'lucide-react'

export const VIEW_ICONS: Record<string, typeof Square> = {
	day: Square,
	week: Columns3,
	month: Grid3x3,
	year: Grid2x2,
	agenda: List,
}

export const RECURRENCE_SCOPE_ITEMS: ReadonlyArray<{
	scope: RecurrenceScope
	titleKey: 'thisEvent' | 'thisAndFollowingEvents' | 'allEvents'
	editKey: 'onlyChangeThis' | 'changeThisAndFuture' | 'changeEntireSeries'
	deleteKey: 'onlyDeleteThis' | 'deleteThisAndFuture' | 'deleteEntireSeries'
}> = [
	{
		scope: 'this',
		titleKey: 'thisEvent',
		editKey: 'onlyChangeThis',
		deleteKey: 'onlyDeleteThis',
	},
	{
		scope: 'following',
		titleKey: 'thisAndFollowingEvents',
		editKey: 'changeThisAndFuture',
		deleteKey: 'deleteThisAndFuture',
	},
	{
		scope: 'all',
		titleKey: 'allEvents',
		editKey: 'changeEntireSeries',
		deleteKey: 'deleteEntireSeries',
	},
]
