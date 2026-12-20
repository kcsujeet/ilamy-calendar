import type { ReactCalendarSlots } from '@ilamy/calendar/react'
import type {
	ComponentLibraryId,
	CssMode,
	FrameworkId,
} from '@/types/settings-form.types'
import { getComponentLibraryIncompatibility } from '@/utils/settings-form.utils'
import {
	BaseUiEventFormSlot,
	BaseUiHeaderSlot,
	BaseUiMoreEventsDialogSlot,
	BaseUiRecurrenceScopeDialogSlot,
} from '../components/base-ui-slots'
import {
	RadixEventFormSlot,
	RadixHeaderSlot,
	RadixMoreEventsDialogSlot,
	RadixRecurrenceScopeDialogSlot,
} from '../components/radix-slots'

export const resolveReactComponentSlots = (options: {
	library: ComponentLibraryId
	framework: FrameworkId
	cssMode: CssMode
	useCustomCalendarHeader: boolean
	useCustomEventForm: boolean
}): ReactCalendarSlots | undefined => {
	const {
		library,
		framework,
		cssMode,
		useCustomCalendarHeader,
		useCustomEventForm,
	} = options
	if (
		library === 'native' ||
		library === 'mui' ||
		getComponentLibraryIncompatibility(library, framework, cssMode) !== null
	) {
		return undefined
	}
	if (library === 'radix') {
		return {
			...(useCustomCalendarHeader ? {} : { header: RadixHeaderSlot }),
			...(useCustomEventForm ? {} : { eventForm: RadixEventFormSlot }),
			moreEventsDialog: RadixMoreEventsDialogSlot,
			recurrenceScopeDialog: RadixRecurrenceScopeDialogSlot,
		}
	}
	return {
		...(useCustomCalendarHeader ? {} : { header: BaseUiHeaderSlot }),
		...(useCustomEventForm ? {} : { eventForm: BaseUiEventFormSlot }),
		moreEventsDialog: BaseUiMoreEventsDialogSlot,
		recurrenceScopeDialog: BaseUiRecurrenceScopeDialogSlot,
	}
}

export const getComponentDisplayLabel = (
	library: ComponentLibraryId,
	label: string,
	cssMode: CssMode
) => {
	if (
		cssMode === 'tailwind' &&
		(library === 'radix' || library === 'base-ui')
	) {
		return `${label} (shadcn/ui)`
	}
	return label
}
