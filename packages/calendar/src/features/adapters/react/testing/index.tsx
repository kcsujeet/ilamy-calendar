/** @jsxImportSource react */
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { type DomCalendarOptions, resolveZone } from '@/'
import {
	buildReplacedOptionsPatch,
	createHeadlessMountedCalendar,
	shallowEqualOptions,
} from '@/lib/renderer'
import { CalendarContext } from '../calendar-context'
import type { CalendarContextSource } from '@/features/adapters/react/react.types'
import type { IlamyCalendarProps } from '../react.types'

type CalendarTestProviderProps = Partial<IlamyCalendarProps> & {
	children: ReactNode
}

const toTestDomOptions = (
	overrides: Partial<IlamyCalendarProps>
): DomCalendarOptions => {
	const {
		children: _children,
		ref: _ref,
		slots: _slots,
		...domProps
	} = overrides
	return {
		...domProps,
		timezone: overrides.timezone ? resolveZone(overrides.timezone) : undefined,
	}
}

/**
 * Public test harness for plugin authors. Mounts children inside the calendar
 * context with full state, dialogs, plugins, and lifecycle callbacks so
 * context-consuming components behave identically to `<IlamyCalendar>`.
 */
export const CalendarTestProvider = ({
	children,
	...overrides
}: CalendarTestProviderProps): ReactNode => {
	const overridesRef = useRef(overrides)
	overridesRef.current = overrides

	const [initialDomOptions] = useState<DomCalendarOptions>(() =>
		toTestDomOptions(overrides)
	)
	const [mounted] = useState(() =>
		createHeadlessMountedCalendar(initialDomOptions)
	)
	const prevDomOptionsRef = useRef<DomCalendarOptions>(initialDomOptions)

	useEffect(() => {
		const next = toTestDomOptions(overridesRef.current)
		if (shallowEqualOptions(prevDomOptionsRef.current, next)) return
		const patch = buildReplacedOptionsPatch(
			Object.keys(prevDomOptionsRef.current),
			next
		)
		prevDomOptionsRef.current = next
		mounted.update(patch)
	})

	const source = useMemo<CalendarContextSource>(
		() => ({
			controller: mounted.controller,
			getMounted: () => mounted,
			getOptions: () => ({ dayMaxEvents: 5, ...overridesRef.current }),
			subscribeAll: (listener) => {
				const unsubCtrl = mounted.controller.subscribe(listener)
				const unsubSnap = mounted.subscribeSnapshot(listener)
				return () => {
					unsubCtrl()
					unsubSnap()
				}
			},
			getSnapshotKey: () => {
				const st = mounted.controller.getState()
				const snap = mounted.getSnapshot()
				return `${st.currentDate}:${st.view}:${st.timezone}:${st.locale}:${st.events.length}:${st.resources.length}:${snap.isEventFormOpen}:${snap.selectedDate ?? ''}:${snap.selectedEvent?.id ?? ''}:${snap.rawEvents.length}:${snap.visibleEvents.length}`
			},
		}),
		[mounted]
	)

	return (
		<CalendarContext.Provider value={source}>
			{children}
		</CalendarContext.Provider>
	)
}
