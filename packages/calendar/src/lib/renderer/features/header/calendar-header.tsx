/** @jsxImportSource preact */
import type { HeadlessCalendarController } from '@/'
import { SLOT_TOOLBAR } from '@/constants/plugin.constants'
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	PlusIcon,
} from '@/lib/renderer/components/icons'
import { PluginSlotHost } from '@/lib/renderer/components/plugin-slot-host'
import { SlotHost } from '@/lib/renderer/components/slot-host'
import type {
	DomCalendarOptions,
	RendererActions,
} from '@/lib/renderer/types/renderer.types'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import {
	buildSlotProps,
	joinClassNames,
} from '@/lib/renderer/utils/slot-props.utils'
import type { CalendarFormatters } from '@/utils/calendar-utils.types'
import { HeaderDatePicker } from './header-date-picker'
import { HeaderOverflowMenu } from './header-overflow-menu'
import { useCalendarHeaderModel } from './use-calendar-header-model'
import { ViewMenu } from './view-menu'

interface CalendarHeaderProps {
	controller: HeadlessCalendarController
	options: DomCalendarOptions
	actions: RendererActions
	formatters: CalendarFormatters
}

export const CalendarHeader = ({
	controller,
	options,
	actions,
	formatters,
}: CalendarHeaderProps) => {
	const {
		state,
		ownerState,
		t,
		views,
		title,
		compactTitle,
		openNewEventForm,
		headerSlotContext,
		toolbarContext,
		mobileToolbarContext,
		getViewLabel,
	} = useCalendarHeaderModel({ controller, options, actions, formatters })

	const headerSlot = buildSlotProps(options.slotProps, 'header', ownerState)

	if (options.slots?.header) {
		return (
			<header
				className={headerSlot.className}
				data-ilamy-slot="header"
				data-testid="calendar-header"
				style={headerSlot.style}
			>
				<SlotHost
					context={headerSlotContext}
					slot={options.slots.header}
					slotKey="header"
				/>
			</header>
		)
	}

	const toolbarSlot = buildSlotProps(options.slotProps, 'toolbar', ownerState)
	const navBtnSlot = buildSlotProps(options.slotProps, 'navButton', ownerState)

	return (
		<header
			className={joinClassNames(headerSlot.className)}
			data-ilamy-slot="header"
			data-testid="calendar-header"
			style={headerSlot.style}
		>
			<div
				className={toolbarSlot.className}
				data-ilamy-slot="toolbar"
				style={toolbarSlot.style}
			>
				<div data-ilamy-slot="nav-group">
					<div data-ilamy-slot="arrow-group">
						<button
							aria-label={t('previous')}
							className={navBtnSlot.className}
							data-ilamy-slot="nav-button"
							data-testid="prev-period-btn"
							onClick={() => controller.prevPeriod()}
							style={navBtnSlot.style}
							type="button"
						>
							<ChevronLeftIcon size={16} />
						</button>
						<button
							aria-label={t('next')}
							className={navBtnSlot.className}
							data-ilamy-slot="nav-button"
							data-testid="next-period-btn"
							onClick={() => controller.nextPeriod()}
							style={navBtnSlot.style}
							type="button"
						>
							<ChevronRightIcon size={16} />
						</button>
					</div>
					<button
						className={navBtnSlot.className}
						data-ilamy-part="today-btn"
						data-ilamy-slot="nav-button"
						data-testid="today-btn"
						onClick={() => controller.today()}
						style={navBtnSlot.style}
						type="button"
					>
						{t('today')}
					</button>
					<HeaderDatePicker
						compactTitle={compactTitle}
						currentDateIso={state.currentDate}
						firstDayOfWeek={state.firstDayOfWeek}
						locale={state.locale}
						onSelectDate={(iso) => controller.selectDate(iso)}
						ownerState={ownerState}
						slotProps={options.slotProps}
						timezone={state.timezone}
						title={title}
						view={state.view}
					/>
				</div>

				<div data-ilamy-slot="actions-group">
					<div
						aria-label="Calendar view"
						data-ilamy-slot="view-switcher"
						role="group"
					>
						{views.map((view) => {
							const active = state.view === view
							const viewSlot = buildSlotProps(
								options.slotProps,
								active ? 'viewButtonActive' : 'viewButton',
								ownerState
							)
							return (
								<button
									aria-pressed={active}
									className={viewSlot.className}
									data-ilamy-slot="view-button"
									data-state={active ? 'active' : 'inactive'}
									data-testid={rendererKeys.testId.viewBtn(view)}
									data-view={view}
									key={view}
									onClick={() => controller.setView(view)}
									style={viewSlot.style}
									type="button"
								>
									{getViewLabel(view)}
								</button>
							)
						})}
					</div>

					<ViewMenu
						activeView={state.view}
						getViewLabel={getViewLabel}
						onSelectView={(view) => controller.setView(view)}
						ownerState={ownerState}
						slotProps={options.slotProps}
						views={views}
					/>

					<div data-ilamy-part="toolbar-plugins">
						<PluginSlotHost
							context={toolbarContext}
							plugins={actions.pluginRuntime.plugins}
							slotName={SLOT_TOOLBAR}
						/>
					</div>

					<button
						aria-label={t('new')}
						className={navBtnSlot.className}
						data-ilamy-slot="nav-button"
						data-testid="new-event-btn"
						data-variant="primary"
						onClick={openNewEventForm}
						style={navBtnSlot.style}
						type="button"
					>
						<PlusIcon size={16} />
						<span data-ilamy-part="new-btn-label">{t('new')}</span>
					</button>

					<HeaderOverflowMenu
						onToday={() => controller.today()}
						ownerState={ownerState}
						plugins={actions.pluginRuntime.plugins}
						slotProps={options.slotProps}
						todayLabel={t('today')}
						toolbarContext={mobileToolbarContext}
					/>
				</div>
			</div>
		</header>
	)
}
