import type { CalendarSlotName, SlotStyleProps } from '@ilamy/calendar'
const CUSTOM_SLOT_ROOT_CLASS = [
	"[&_[data-ilamy-part='time-axis']]:bg-background [&_[data-ilamy-part='time-axis']]:border-r [&_[data-ilamy-part='time-axis']]:border-border",
	"[&_[data-ilamy-part='time-axis-hour']]:text-muted-foreground [&_[data-ilamy-part='time-axis-hour']]:text-xs [&_[data-ilamy-part='time-axis-hour']:not(:last-child)]:border-b [&_[data-ilamy-part='time-axis-hour']:not(:last-child)]:border-border/60",
].join(' ')

const CUSTOM_SLOT_ALL_DAY_ROW_CLASS = [
	"[&>[data-ilamy-part='all-day-label']]:bg-background [&>[data-ilamy-part='all-day-label']]:text-muted-foreground [&>[data-ilamy-part='all-day-label']]:border-r [&>[data-ilamy-part='all-day-label']]:border-border [&>[data-ilamy-part='all-day-label']]:text-xs",
	"[&>[data-ilamy-part='all-day-cell']:not(:last-child):not([data-last-col='true'])]:border-r [&>[data-ilamy-part='all-day-cell']:not(:last-child):not([data-last-col='true'])]:border-border",
].join(' ')

const CUSTOM_SLOT_EVENT_BAR_CLASS =
	"[&:not([data-custom-color='true'])]:bg-blue-600 [&:not([data-custom-color='true'])]:text-white"

const CUSTOM_SLOT_CELL_CLASS =
	"[&:not([data-last-col='true'])]:border-r [&:not([data-ilamy-part='all-day-cell'])]:border-b"

export const CUSTOM_SLOT_PROPS_LIGHT: Partial<
	Record<CalendarSlotName, SlotStyleProps>
> = {
	root: {
		className: CUSTOM_SLOT_ROOT_CLASS,
		style: {
			'--background': '#fafaf9',
			'--foreground': '#1c1917',
			'--card': '#ffffff',
			'--card-foreground': '#1c1917',
			'--popover': '#ffffff',
			'--popover-foreground': '#1c1917',
			'--primary': '#292524',
			'--primary-foreground': '#fafaf9',
			'--muted': '#e7e5e4',
			'--muted-foreground': '#57534e',
			'--accent': '#e7e5e4',
			'--accent-foreground': '#1c1917',
			'--border': '#d6d3d1',
			'--input': '#a8a29e',
			backgroundColor: '#fafaf9',
			color: '#1c1917',
			border: '2px solid #292524',
			borderRadius: '14px',
			overflow: 'hidden',
			fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
		},
	},
	header: {
		style: {
			backgroundColor: '#f5f5f4',
			borderBottom: '2px solid #292524',
			marginBottom: 0,
			padding: '10px 14px',
		},
	},
	navButton: {
		style: {
			backgroundColor: '#ffffff',
			color: '#1c1917',
			border: '1px solid #292524',
			borderRadius: '6px',
			padding: '6px 12px',
			fontSize: '0.875rem',
			fontWeight: 600,
		},
	},
	viewButton: {
		style: {
			color: '#57534e',
			borderRadius: '6px',
			padding: '4px 12px',
			fontSize: '0.875rem',
			fontWeight: 600,
		},
	},
	viewButtonActive: {
		style: {
			backgroundColor: '#292524',
			color: '#fafaf9',
			borderRadius: '6px',
			padding: '4px 12px',
			fontSize: '0.875rem',
			fontWeight: 700,
		},
	},
	dayHeader: {
		style: {
			backgroundColor: '#e7e5e4',
			color: '#44403c',
			borderRight: '1px solid #d6d3d1',
			borderBottom: '1px solid #292524',
			padding: '8px 6px',
			fontSize: '0.875rem',
			fontWeight: 700,
			textAlign: 'center',
		},
	},
	resourceHeader: {
		style: {
			backgroundColor: '#e7e5e4',
			color: '#1c1917',
			borderRight: '1px solid #d6d3d1',
			borderBottom: '1px solid #d6d3d1',
			padding: '8px 10px',
			fontSize: '0.75rem',
			fontWeight: 700,
		},
	},
	cell: {
		className: CUSTOM_SLOT_CELL_CLASS,
		style: {
			backgroundColor: '#ffffff',
			borderColor: '#d6d3d1',
			borderStyle: 'solid',
			padding: '6px',
		},
	},
	cellToday: {
		className: CUSTOM_SLOT_CELL_CLASS,
		style: {
			backgroundColor: '#fef3c7',
			borderColor: '#d6d3d1',
			borderStyle: 'solid',
			padding: '6px',
		},
	},
	cellNonBusiness: {
		className: CUSTOM_SLOT_CELL_CLASS,
		style: {
			backgroundColor: '#f5f5f4',
			color: '#78716c',
			borderColor: '#d6d3d1',
			borderStyle: 'solid',
			padding: '6px',
		},
	},
	allDayRow: {
		className: CUSTOM_SLOT_ALL_DAY_ROW_CLASS,
		style: {
			backgroundColor: '#fafaf9',
			borderBottom: '1px solid #292524',
		},
	},
	eventBar: {
		className: CUSTOM_SLOT_EVENT_BAR_CLASS,
		style: {
			borderRadius: '6px',
			border: '1px solid #292524',
			fontSize: '0.75rem',
			fontWeight: 600,
		},
	},
}

export const CUSTOM_SLOT_PROPS_DARK: Partial<
	Record<CalendarSlotName, SlotStyleProps>
> = {
	root: {
		className: CUSTOM_SLOT_ROOT_CLASS,
		style: {
			'--background': '#1c1917',
			'--foreground': '#fafaf9',
			'--card': '#292524',
			'--card-foreground': '#fafaf9',
			'--popover': '#1c1917',
			'--popover-foreground': '#fafaf9',
			'--primary': '#f59e0b',
			'--primary-foreground': '#1c1917',
			'--muted': '#292524',
			'--muted-foreground': '#a8a29e',
			'--accent': '#44403c',
			'--accent-foreground': '#fafaf9',
			'--border': '#44403c',
			'--input': '#57534e',
			colorScheme: 'dark',
			backgroundColor: '#1c1917',
			color: '#fafaf9',
			border: '2px solid #57534e',
			borderRadius: '14px',
			overflow: 'hidden',
			fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
		},
	},
	header: {
		style: {
			backgroundColor: '#292524',
			borderBottom: '2px solid #57534e',
			marginBottom: 0,
			padding: '10px 14px',
		},
	},
	navButton: {
		style: {
			backgroundColor: '#1c1917',
			color: '#fafaf9',
			border: '1px solid #57534e',
			borderRadius: '6px',
			padding: '6px 12px',
			fontSize: '0.875rem',
			fontWeight: 600,
		},
	},
	viewButton: {
		style: {
			color: '#a8a29e',
			borderRadius: '6px',
			padding: '4px 12px',
			fontSize: '0.875rem',
			fontWeight: 600,
		},
	},
	viewButtonActive: {
		style: {
			backgroundColor: '#f59e0b',
			color: '#1c1917',
			borderRadius: '6px',
			padding: '4px 12px',
			fontSize: '0.875rem',
			fontWeight: 700,
		},
	},
	dayHeader: {
		style: {
			backgroundColor: '#292524',
			color: '#d6d3d1',
			borderRight: '1px solid #44403c',
			borderBottom: '1px solid #57534e',
			padding: '8px 6px',
			fontSize: '0.875rem',
			fontWeight: 700,
			textAlign: 'center',
		},
	},
	resourceHeader: {
		style: {
			backgroundColor: '#292524',
			color: '#fafaf9',
			borderRight: '1px solid #44403c',
			borderBottom: '1px solid #44403c',
			padding: '8px 10px',
			fontSize: '0.75rem',
			fontWeight: 700,
		},
	},
	cell: {
		className: CUSTOM_SLOT_CELL_CLASS,
		style: {
			backgroundColor: '#1c1917',
			borderColor: '#44403c',
			borderStyle: 'solid',
			padding: '6px',
		},
	},
	cellToday: {
		className: CUSTOM_SLOT_CELL_CLASS,
		style: {
			backgroundColor: '#451a03',
			borderColor: '#44403c',
			borderStyle: 'solid',
			padding: '6px',
		},
	},
	cellNonBusiness: {
		className: CUSTOM_SLOT_CELL_CLASS,
		style: {
			backgroundColor: '#292524',
			color: '#a8a29e',
			borderColor: '#44403c',
			borderStyle: 'solid',
			padding: '6px',
		},
	},
	allDayRow: {
		className: CUSTOM_SLOT_ALL_DAY_ROW_CLASS,
		style: {
			backgroundColor: '#1c1917',
			borderBottom: '1px solid #57534e',
		},
	},
	eventBar: {
		className: CUSTOM_SLOT_EVENT_BAR_CLASS,
		style: {
			borderRadius: '6px',
			border: '1px solid #a8a29e',
			fontSize: '0.75rem',
			fontWeight: 600,
		},
	},
}
