import type { CalendarEvent, Resource } from '@ilamy/calendar'
import { lazy, Suspense } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { getComponentLibraryIncompatibility } from '@/utils/settings-form.utils'
import { useCalendarDisplayState } from '../hooks/use-calendar-display-state'
import type { LifecycleHandlers } from '../types/calendar-preview.types'
import { CustomSlotDataContext } from '../contexts/custom-slot-data.context'
import { SlotPreviewOptionsContext } from '../contexts/primitive-slot.context'
import { CalendarStage } from './calendar-stage'
import { PreviewHeaderBar } from './preview-header-bar'

const LazyMuiThemeWrapper = lazy(() =>
	import('./mui/mui-theme-wrapper').then((mod) => ({
		default: mod.MuiThemeWrapper,
	}))
)

type CalendarDisplayProps = LifecycleHandlers & {
	customEvents: CalendarEvent[]
	resourceEvents: CalendarEvent[]
	activeResources: Resource[]
}

export function CalendarDisplay(props: CalendarDisplayProps) {
	const {
		values,
		resolvedMode,
		resolvedCss,
		plugins,
		activeFrameworkMeta,
		effectiveComponentLabel,
		pluginUnit,
		timezoneLabel,
		useMuiComponents,
		stageProps,
		setValue,
		resetIfIncompatible,
	} = useCalendarDisplayState(props)

	let stageContent = <CalendarStage {...stageProps} />
	if (useMuiComponents) {
		stageContent = (
			<Suspense
				fallback={
					<div
						className="flex items-center justify-center text-sm text-muted-foreground"
						style={{ height: values.calendarHeight }}
					>
						Loading Material UI components…
					</div>
				}
			>
				<LazyMuiThemeWrapper
					accent={values.themeAccent}
					applyThemeVars={values.cssMode === 'plain'}
					mode={resolvedMode}
				>
					{(muiVarsAdapter, muiSlots) => {
						let headerSlot = {}
						if (!values.useCustomCalendarHeader) {
							headerSlot = { header: muiSlots.header }
						}
						let formSlot = {}
						if (!values.useCustomEventForm) {
							formSlot = { eventForm: muiSlots.eventForm }
						}
						return (
							<CalendarStage
								{...stageProps}
								overrideAdapter={muiVarsAdapter}
								shared={{
									...stageProps.shared,
									slots: {
										...stageProps.shared.slots,
										...headerSlot,
										...formSlot,
										moreEventsDialog: muiSlots.moreEventsDialog,
										recurrenceScopeDialog: muiSlots.recurrenceScopeDialog,
									},
								}}
							/>
						)
					}}
				</LazyMuiThemeWrapper>
			</Suspense>
		)
	}

	return (
		<Card
			className="border shadow-md overflow-clip relative bg-background gap-0"
			data-active-components={values.componentLibrary}
			data-active-css={values.cssMode}
			data-active-framework={values.framework}
		>
			<PreviewHeaderBar
				componentLibrary={values.componentLibrary}
				cssMode={values.cssMode}
				framework={values.framework}
				onSelectComponentLibrary={(library) => {
					const incompatible = getComponentLibraryIncompatibility(
						library,
						values.framework,
						values.cssMode
					)
					if (!incompatible) setValue('componentLibrary', library)
				}}
				onSelectCss={(cssMode) => {
					setValue('cssMode', cssMode)
					resetIfIncompatible(
						values.componentLibrary,
						values.framework,
						cssMode
					)
				}}
				onSelectFramework={(framework) => {
					setValue('framework', framework)
					resetIfIncompatible(
						values.componentLibrary,
						framework,
						values.cssMode
					)
				}}
			/>
			<CardContent className="p-2 sm:p-3 relative z-10">
				<CustomSlotDataContext.Provider
					value={{
						eventHeight: values.eventHeight,
						resourceEvents: props.resourceEvents,
					}}
				>
					<SlotPreviewOptionsContext.Provider
						value={{
							cssMode: values.cssMode,
							hideNewButton: values.disableCellClick,
						}}
					>
						{stageContent}
					</SlotPreviewOptionsContext.Provider>
				</CustomSlotDataContext.Provider>
			</CardContent>
			<div
				className="px-3 py-1.5 border-t bg-muted/20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground select-none cursor-default"
				data-testid="playground-status-strip"
			>
				<span className="font-mono">{timezoneLabel}</span>
				<span>
					{activeFrameworkMeta.label} {activeFrameworkMeta.version} ·{' '}
					{resolvedCss.label} · {effectiveComponentLabel} · {plugins.length}{' '}
					{pluginUnit}
				</span>
			</div>
		</Card>
	)
}
