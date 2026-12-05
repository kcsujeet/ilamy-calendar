import {
	defaultSettings,
	type PlaygroundSettings,
} from '../types/settings-form.types'

export type DemoPresetId =
	'standard' | 'resource' | 'business-hours' | 'multi-zone' | 'read-only'

export interface DemoPreset {
	id: DemoPresetId
	label: string
	description: string
	patch: Partial<PlaygroundSettings>
}

export const DEMO_PRESETS: DemoPreset[] = [
	{
		id: 'standard',
		label: 'Standard',
		description: 'Full-featured calendar with all v4 plugins enabled',
		patch: {
			calendarType: 'regular',
			initialView: 'month',
			timezone: defaultSettings.timezone,
			enableBusinessHours: false,
			constrainEventsToBusinessHours: false,
			constrainSelectToBusinessHours: false,
			enableInteractionPlugin: true,
			draggableEvents: true,
			resizableEvents: 'end',
			dragToCreate: true,
			disableCellClick: false,
			disableEventClick: false,
			nowIndicator: true,
			enableRecurrencePlugin: true,
			enableAgendaPlugin: true,
			enableYearPlugin: true,
			enableIcalPlugin: true,
		},
	},
	{
		id: 'resource',
		label: 'Resources',
		description: 'Rooms & equipment scheduler across resource lanes',
		patch: {
			calendarType: 'resource',
			timezone: defaultSettings.timezone,
			orientation: 'horizontal',
			weekViewGranularity: 'hourly',
			initialView: 'week',
			enableBusinessHours: false,
			enableInteractionPlugin: true,
			draggableEvents: true,
			resizableEvents: 'end',
			dragToCreate: true,
			disableCellClick: false,
			disableEventClick: false,
		},
	},
	{
		id: 'business-hours',
		label: 'Business Hours',
		description:
			'Weekdays 9–5 shaded; toggle constraints to compare shade-only vs enforced',
		patch: {
			calendarType: 'regular',
			initialView: 'week',
			timezone: defaultSettings.timezone,
			enableBusinessHours: true,
			businessHoursDays: [
				'monday',
				'tuesday',
				'wednesday',
				'thursday',
				'friday',
			],
			businessHoursStart: 9,
			businessHoursEnd: 17,
			constrainEventsToBusinessHours: true,
			constrainSelectToBusinessHours: true,
			enableInteractionPlugin: true,
			draggableEvents: true,
			resizableEvents: 'end',
			dragToCreate: true,
			disableCellClick: false,
			disableEventClick: false,
		},
	},
	{
		id: 'multi-zone',
		label: 'Multi-Zone',
		description:
			'Two live calendars side-by-side (New York & Tokyo) with zero global state',
		patch: {
			calendarType: 'multi-zone',
			initialView: 'week',
			timezone: 'America/New_York',
			secondaryTimezone: 'Asia/Tokyo',
			enableBusinessHours: false,
			enableInteractionPlugin: true,
			draggableEvents: true,
			resizableEvents: 'end',
			dragToCreate: true,
			disableCellClick: false,
			disableEventClick: false,
		},
	},
	{
		id: 'read-only',
		label: 'Read-Only',
		description:
			'v4 default without interactionPlugin: zero drag, resize, or selection',
		patch: {
			calendarType: 'regular',
			initialView: 'week',
			timezone: defaultSettings.timezone,
			enableInteractionPlugin: false,
			disableCellClick: true,
			disableEventClick: true,
			nowIndicator: false,
			enableBusinessHours: false,
		},
	},
]

export function detectActivePreset(
	values: PlaygroundSettings
): DemoPresetId | null {
	if (values.calendarType === 'multi-zone') {
		return 'multi-zone'
	}
	if (values.calendarType === 'resource') {
		return 'resource'
	}
	if (!values.enableInteractionPlugin) {
		return 'read-only'
	}
	if (values.enableBusinessHours) {
		return 'business-hours'
	}
	if (
		values.calendarType === defaultSettings.calendarType &&
		!values.enableBusinessHours &&
		values.enableInteractionPlugin
	) {
		return 'standard'
	}
	return null
}
