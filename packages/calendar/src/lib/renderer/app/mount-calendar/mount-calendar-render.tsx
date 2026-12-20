/** @jsxImportSource preact */
import { render } from 'preact'
import { CalendarApp } from '../calendar-app'
import type { MountedRenderState } from '@/lib/renderer/types/renderer-ui.types'

export const renderCalendarApp = (
	mountHost: HTMLElement,
	viewState: MountedRenderState
) => {
	render(
		<CalendarApp
			controller={viewState.controller}
			eventDialog={viewState.eventDialog}
			moreDialog={viewState.moreDialog}
			onCloseEventDialog={viewState.closeEventDialog}
			onCloseMoreDialog={viewState.closeMoreDialog}
			onCloseScope={viewState.closeScopeDialog}
			onCommitAdd={viewState.commitAdd}
			onCommitDelete={viewState.commitDelete}
			onCommitUpdate={viewState.commitUpdate}
			onFetchedEvents={viewState.handleFetchedEvents}
			onFetchedResources={viewState.handleFetchedResources}
			onOpenCreateDialog={viewState.openCreateDialog}
			onOpenEditDialog={viewState.openEditDialog}
			onOpenEventForm={viewState.openEventForm}
			onOpenOverflowDialog={viewState.openOverflowDialog}
			onRequestScope={viewState.requestScope}
			options={viewState.options}
			pluginRuntime={viewState.pluginRuntime}
			registerRefetchEvents={viewState.registerRefetchEvents}
			registerRefetchResources={viewState.registerRefetchResources}
			scopeDialog={viewState.scopeDialog}
			scrollRequest={viewState.scrollRequest}
			storedEvents={viewState.storedEvents}
		/>,
		mountHost
	)
}

export const unmountCalendarApp = (mountHost: HTMLElement) => {
	render(null, mountHost)
	mountHost.remove()
}
