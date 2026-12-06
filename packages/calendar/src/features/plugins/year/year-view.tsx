/** @jsxImportSource preact */
import {
	buildYearViewModel,
	formatDate,
	now,
	type PluginViewContext,
	parseDate,
	toOffsetIso,
	type YearDayViewModel,
} from '@ilamy/calendar'
import { rendererKeys } from '../../../lib/renderer/utils/keys.utils'

const MAX_YEAR_DOTS = 3

const yearKeys = {
	month: (monthId: string) => `year-month-${monthId}`,
	monthTitle: (monthId: string) => `year-month-title-${monthId}`,
	monthCount: (monthId: string) => `year-month-count-${monthId}`,
	day: (monthKey: string, dayKeyStr: string) =>
		`year-day-${monthKey}-${dayKeyStr}`,
} as const

const toFlag = (condition: boolean) => (condition ? 'true' : undefined)

const buildYearDayMeta = (
	dayModel: YearDayViewModel,
	context: PluginViewContext
) => {
	const accessibleDate = formatDate(
		dayModel.date,
		{ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
		context.locale
	)
	if (dayModel.eventCount === 0) {
		return { countTitle: '', ariaLabel: accessibleDate, dotCount: 0 }
	}
	const countNoun =
		dayModel.eventCount === 1 ? context.t('event') : context.t('events')
	const countTitle = `${dayModel.eventCount} ${countNoun}`
	return {
		countTitle,
		ariaLabel: `${accessibleDate}, ${countTitle}`,
		dotCount: Math.min(dayModel.eventCount, MAX_YEAR_DOTS),
	}
}

const YearDayButton = ({
	monthKey,
	dayModel,
	context,
}: {
	monthKey: string
	dayModel: YearDayViewModel
	context: PluginViewContext
}) => {
	const { countTitle, ariaLabel, dotCount } = buildYearDayMeta(
		dayModel,
		context
	)
	return (
		<button
			aria-current={dayModel.isToday ? 'date' : undefined}
			aria-label={ariaLabel}
			data-date={dayModel.dayKey}
			data-has-events={toFlag(dayModel.eventCount > 0)}
			data-ilamy-part="year-day-btn"
			data-outside-month={toFlag(!dayModel.isInCurrentMonth)}
			data-selected={toFlag(dayModel.isSelected)}
			data-testid={yearKeys.day(monthKey, dayModel.dayKey)}
			data-today={toFlag(dayModel.isToday)}
			onClick={() =>
				context.controller.setView('day', toOffsetIso(dayModel.date))
			}
			title={countTitle}
			type="button"
		>
			<span>{dayModel.date.day}</span>
			{dotCount > 0 && (
				<div data-ilamy-part="year-day-dots">
					{[1, 2, 3].slice(0, dotCount).map((dotNum) => (
						<span
							data-ilamy-part="year-day-dot"
							key={rendererKeys.key.yearDot(dayModel.dayKey, dotNum)}
						/>
					))}
				</div>
			)}
		</button>
	)
}

interface YearViewProps {
	context: PluginViewContext
}

export const YearView = ({ context }: YearViewProps) => {
	const current =
		parseDate(context.state.currentDate, context.timezone) ??
		now(context.timezone)
	const model = buildYearViewModel({
		currentDate: current,
		events: context.events,
		firstDayOfWeek: context.firstDayOfWeek,
		timezone: context.timezone,
		locale: context.locale,
	})

	return (
		<div data-ilamy-slot="grid-scroll" data-testid="year-view">
			<div data-ilamy-part="year-grid" data-testid="year-grid">
				{model.months.map((monthModel) => {
					const monthId = monthModel.yearMonthKey.slice(5, 7)
					return (
						<div
							data-ilamy-part="year-card"
							data-testid={yearKeys.month(monthId)}
							key={monthModel.yearMonthKey}
						>
							<div data-ilamy-part="year-card-header">
								<button
									data-ilamy-part="year-month-btn"
									data-testid={yearKeys.monthTitle(monthId)}
									onClick={() =>
										context.controller.setView(
											'month',
											toOffsetIso(monthModel.date)
										)
									}
									type="button"
								>
									{monthModel.name}
								</button>
								{monthModel.eventCount > 0 && (
									<span
										data-ilamy-part="year-count-badge"
										data-testid={yearKeys.monthCount(monthId)}
									>
										{monthModel.eventCount}{' '}
										{monthModel.eventCount === 1
											? context.t('event')
											: context.t('events')}
									</span>
								)}
							</div>

							<div data-ilamy-part="year-days-grid">
								{model.weekdayHeaders.map((wh) => (
									<div data-ilamy-part="year-weekday" key={wh.id}>
										{wh.label}
									</div>
								))}
								{monthModel.days.map((dayModel) => (
									<YearDayButton
										context={context}
										dayModel={dayModel}
										key={dayModel.dayKey}
										monthKey={monthModel.yearMonthKey}
									/>
								))}
							</div>
						</div>
					)
				})}
			</div>
		</div>
	)
}
