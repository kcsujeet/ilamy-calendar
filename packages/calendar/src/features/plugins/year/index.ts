import type { CalendarPlugin } from '@ilamy/calendar'
import { createYearView } from './create-year-view'
import type { YearPluginOptions } from '@/features/plugins/year/year.types'

export { createYearView } from './create-year-view'
export type { YearPluginOptions } from '@/features/plugins/year/year.types'
export { yearView } from '@/features/plugins/year/year-view.constants'

/**
 * Adds the 12-month year overview view to `@ilamy/calendar`.
 * Pass via `plugins={[yearPlugin()]}`.
 */
export const yearPlugin = (options?: YearPluginOptions): CalendarPlugin => ({
	name: 'year',
	views: [createYearView(options)],
})
