/** @jsxImportSource preact */
import {
	add,
	type BusinessHours,
	type CellInfo,
	dayKey,
	filterEventsForResource,
	getVerticalBarStyle,
	type HeadlessCalendarController,
	layoutVertical,
	type Resource,
	startOf,
	toOffsetIso,
	toUtcIso,
} from '@/'
import type { ZonedDate } from '@/utils/temporal/temporal.types'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { handleCalendarCellClick } from '@/lib/renderer/utils/constraints.utils'
import { resolveEffectiveBusinessHours } from '@/lib/renderer/utils/constraints.utils'
import { formatDayCellAriaLabel } from '@/lib/renderer/utils/grid-keyboard-nav.utils'
import type { GridCellKeyboardProps } from '@/lib/renderer/types/renderer-ui.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import type { useGridKeyboardNavigation } from '@/lib/renderer/hooks/use-grid-keyboard-navigation'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { EventBar } from '../event-bar/event-bar'
import { HOUR_ROW_HEIGHT_PX } from '@/lib/renderer/constants/renderer.constants'
import { resolveDailyResourceCellMeta } from './time-grid.utils'

const DailyResourceDayCell = ({
	day,
	isLastRow,
	resource,
	effHours,
	timezone,
	locale,
	keyboardProps,
	options,
	actions,
}: {
	day: ZonedDate
	isLastRow: boolean
	resource: Resource
	effHours: BusinessHours | BusinessHours[] | undefined
	timezone: string
	locale: string
	keyboardProps: GridCellKeyboardProps
	options: DomCalendarOptions
	actions: RendererActions
}) => {
	const { cellStart, cellEnd, cellInfo, isDisabled, isNonBusiness, cellSlot } =
		resolveDailyResourceCellMeta({
			day,
			resource,
			effHours,
			options,
			actions,
		})
	return (
		<div
			aria-label={formatDayCellAriaLabel(day, locale, resource.title)}
			className={cellSlot.className}
			data-all-day="true"
			data-cell="true"
			data-date={dayKey(day)}
			data-disabled={isDisabled ? 'true' : 'false'}
			data-end={toUtcIso(cellEnd)}
			data-grid-col={keyboardProps['data-grid-col']}
			data-grid-row={keyboardProps['data-grid-row']}
			data-ilamy-slot="cell"
			data-last-row={isLastRow ? 'true' : undefined}
			data-non-business={isNonBusiness ? 'true' : undefined}
			data-resource-id={String(resource.id)}
			data-start={toUtcIso(cellStart)}
			data-testid={rendererKeys.testId.dayCell(dayKey(day))}
			onClick={() => {
				handleCalendarCellClick(options, actions, cellInfo, timezone)
			}}
			onFocus={keyboardProps.onFocus}
			onKeyDown={keyboardProps.onKeyDown}
			role="group"
			style={cellSlot.style}
			tabIndex={keyboardProps.tabIndex}
		/>
	)
}

export const VerticalResourceDayColumn = ({
	resource,
	colIdx,
	days,
	gridNav,
	controller,
	options,
	actions,
	formatters,
	visibleEvents,
	dragPreviewEvent,
}: {
	resource: Resource
	colIdx: number
	days: ZonedDate[]
	gridNav: ReturnType<typeof useGridKeyboardNavigation>
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
	visibleEvents: DomCalendarEvent[]
	dragPreviewEvent: DomCalendarEvent | null
}) => {
	const state = controller.getState()
	const effHours = resolveEffectiveBusinessHours(options, resource)
	const positioned = layoutVertical({
		days,
		gridType: 'day',
		events: filterEventsForResource(visibleEvents, resource.id),
	})
	const matchesPreview =
		dragPreviewEvent &&
		String(dragPreviewEvent.resourceId ?? '') === String(resource.id)
	let previewForCol: ReturnType<typeof layoutVertical> = []
	if (matchesPreview && dragPreviewEvent) {
		previewForCol = layoutVertical({
			days,
			gridType: 'day',
			events: [dragPreviewEvent],
		})
	}

	return (
		<div
			data-ilamy-part="time-col"
			data-resource-id={String(resource.id)}
			style={{ height: `${days.length * HOUR_ROW_HEIGHT_PX}px` }}
		>
			{days.map((day, dayIdx) => {
				const cellStart = startOf(day, 'day')
				const cellInfo: CellInfo = {
					start: toOffsetIso(cellStart),
					end: toOffsetIso(add(cellStart, 1, 'day')),
					allDay: true,
					resource,
				}
				return (
					<DailyResourceDayCell
						actions={actions}
						day={day}
						effHours={effHours}
						isLastRow={dayIdx === days.length - 1}
						key={dayKey(day)}
						keyboardProps={gridNav.getCellKeyboardProps(dayIdx, colIdx, () =>
							handleCalendarCellClick(
								options,
								actions,
								cellInfo,
								state.timezone
							)
						)}
						locale={state.locale}
						options={options}
						resource={resource}
						timezone={state.timezone}
					/>
				)
			})}

			<div data-ilamy-part="events-layer">
				{positioned.map((item) => {
					const zIndex =
						item.zIndex !== undefined ? String(item.zIndex) : undefined
					return (
						<div
							data-ilamy-part="event-wrapper"
							key={item.event.id}
							style={{ ...getVerticalBarStyle(item), zIndex }}
						>
							<EventBar
								actions={actions}
								axis="vertical"
								controller={controller}
								event={item.event as DomCalendarEvent}
								formatters={formatters}
								options={options}
								segment={{
									isStart: !item.isTruncatedStart,
									isEnd: !item.isTruncatedEnd,
								}}
							/>
						</div>
					)
				})}
				{previewForCol.map((item) => (
					<div
						data-ilamy-part="event-wrapper"
						key={rendererKeys.key.previewEvent(
							item.event.id,
							item.top,
							item.height
						)}
						style={{
							...getVerticalBarStyle(item),
							zIndex: '25',
							pointerEvents: 'none',
						}}
					>
						<EventBar
							actions={actions}
							axis="vertical"
							controller={controller}
							event={item.event as DomCalendarEvent}
							formatters={formatters}
							isPreview
							options={options}
						/>
					</div>
				))}
			</div>
		</div>
	)
}
