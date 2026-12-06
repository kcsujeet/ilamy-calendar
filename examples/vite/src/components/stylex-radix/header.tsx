import type { HeaderSlotContext } from '@ilamy/calendar'
import * as stylex from '@stylexjs/stylex'
import { stylexStyles } from './styles'

export function StylexHeader({
	title,
	view,
	views,
	prevPeriod,
	nextPeriod,
	today,
	setView,
	openEventForm,
}: HeaderSlotContext) {
	return (
		<div {...stylex.props(stylexStyles.header)} data-testid="calendar-header">
			<div {...stylex.props(stylexStyles.group)}>
				<button
					aria-label="Previous"
					onClick={prevPeriod}
					type="button"
					{...stylex.props(stylexStyles.btn)}
				>
					&lt;
				</button>
				<button
					aria-label="Next"
					onClick={nextPeriod}
					type="button"
					{...stylex.props(stylexStyles.btn)}
				>
					&gt;
				</button>
				<button
					onClick={today}
					type="button"
					{...stylex.props(stylexStyles.btn)}
				>
					Today
				</button>
				<span {...stylex.props(stylexStyles.title)}>{title}</span>
			</div>
			<div {...stylex.props(stylexStyles.group)}>
				{views.map((item) => (
					<button
						key={item}
						onClick={() => setView(item)}
						type="button"
						{...stylex.props(
							view === item ? stylexStyles.primaryBtn : stylexStyles.btn
						)}
					>
						{item}
					</button>
				))}
				<button
					data-testid="new-event-button"
					onClick={() => openEventForm()}
					type="button"
					{...stylex.props(stylexStyles.primaryBtn)}
				>
					+ New
				</button>
			</div>
		</div>
	)
}
