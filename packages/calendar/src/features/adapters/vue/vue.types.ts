import type {
	DomCalendarOptions,
	HeadlessCalendarActions,
	HeadlessCalendarController,
	HeadlessCalendarState,
} from '@ilamy/calendar'
import type { ComputedRef, ShallowRef } from 'vue'

export interface VueIlamyCalendarHandle extends HeadlessCalendarActions {
	state: ShallowRef<HeadlessCalendarState>
	currentDate: ComputedRef<HeadlessCalendarState['currentDate']>
	view: ComputedRef<HeadlessCalendarState['view']>
	events: ComputedRef<HeadlessCalendarState['events']>
	resources: ComputedRef<HeadlessCalendarState['resources']>
	visibleRange: ComputedRef<HeadlessCalendarState['visibleRange']>
	controller: HeadlessCalendarController
}

export type VueIlamyCalendarProps = DomCalendarOptions

export interface VueIlamyCalendarExposed {
	nextPeriod: () => void
	prevPeriod: () => void
	today: () => void
	setView: (view: string, date?: string | Date) => void
	selectDate: (date: string | Date) => void
	scrollToTime: (time: string) => void
	refetchEvents: () => void
	refetchResources: () => void
	getController: () => HeadlessCalendarController | undefined
}
