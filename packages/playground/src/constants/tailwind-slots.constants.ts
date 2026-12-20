import type { CalendarSlotName, SlotStyleProps } from '@ilamy/calendar'
export const TAILWIND_SLOT_PROPS: Partial<
	Record<CalendarSlotName, SlotStyleProps>
> = {
	root: {
		style: {
			'--ilamy-selection-background':
				'color-mix(in srgb, var(--primary) 16%, transparent)',
			'--ilamy-selection-border':
				'color-mix(in srgb, var(--primary) 55%, transparent)',
		},
		className: [
			'bg-background text-foreground text-[14px] leading-[1.4]',
			"[&_[data-ilamy-slot='arrow-group']]:bg-background [&_[data-ilamy-slot='arrow-group']]:border [&_[data-ilamy-slot='arrow-group']]:border-border [&_[data-ilamy-slot='arrow-group']]:rounded-lg",
			"[&_[data-ilamy-slot='arrow-group']>[data-ilamy-slot='nav-button']]:border-0 [&_[data-ilamy-slot='arrow-group']>[data-ilamy-slot='nav-button']]:rounded-none [&_[data-ilamy-slot='arrow-group']>[data-ilamy-slot='nav-button']]:px-2.5",
			"[&_[data-ilamy-slot='view-switcher']]:bg-muted [&_[data-ilamy-slot='view-switcher']]:rounded-lg [&_[data-ilamy-slot='view-switcher']]:p-[3px]",
			"[&_[data-ilamy-slot='month-header']]:bg-background [&_[data-ilamy-slot='month-header']]:border-b [&_[data-ilamy-slot='month-header']]:border-border",
			"[&_[data-ilamy-slot='grid-header']]:bg-background [&_[data-ilamy-slot='grid-header']:not(:has([data-ilamy-part='all-day-row']))]:border-b [&_[data-ilamy-slot='grid-header']:not(:has([data-ilamy-part='all-day-row']))]:border-border",
			"[&_[data-ilamy-part='all-day-row']]:border-t [&_[data-ilamy-part='all-day-row']]:border-b [&_[data-ilamy-part='all-day-row']]:border-border [&_[data-ilamy-part='all-day-label']]:bg-background [&_[data-ilamy-part='all-day-label']]:text-muted-foreground [&_[data-ilamy-part='all-day-label']]:border-r [&_[data-ilamy-part='all-day-label']]:border-border [&_[data-ilamy-part='all-day-label']]:text-xs",
			"[&_[data-ilamy-part='all-day-cell']:not(:last-child):not([data-last-col='true'])]:border-r [&_[data-ilamy-part='all-day-cell']:not(:last-child):not([data-last-col='true'])]:border-border",
			"[&_[data-ilamy-part='col-header-label']]:leading-6 [&_[data-ilamy-today-badge]]:inline-flex [&_[data-ilamy-today-badge]]:items-center [&_[data-ilamy-today-badge]]:justify-center [&_[data-ilamy-today-badge]]:min-w-6 [&_[data-ilamy-today-badge]]:h-6 [&_[data-ilamy-today-badge]]:px-1.5 [&_[data-ilamy-today-badge]]:rounded-full [&_[data-ilamy-today-badge]]:bg-primary [&_[data-ilamy-today-badge]]:text-primary-foreground [&_[data-ilamy-today-badge]]:text-xs [&_[data-ilamy-today-badge]]:font-semibold",
			"[&_[data-ilamy-part='cell-day-num']]:text-xs [&_[data-ilamy-part='cell-day-num']]:font-medium [&_[data-ilamy-part='cell-day-num']]:rounded-full",
			"[&_[data-ilamy-part='header-corner']]:bg-background [&_[data-ilamy-part='header-corner']]:text-muted-foreground [&_[data-ilamy-part='header-corner']]:border-r [&_[data-ilamy-part='header-corner']]:border-border [&_[data-ilamy-part='header-corner']]:p-2 [&_[data-ilamy-part='header-corner']]:text-xs [&_[data-ilamy-part='header-corner']]:font-medium",
			"[&_[data-ilamy-part='time-col-header']]:bg-background [&_[data-ilamy-part='time-col-header']]:px-1 [&_[data-ilamy-part='time-col-header']]:py-2 [&_[data-ilamy-part='time-col-header']]:text-xs [&_[data-ilamy-part='time-col-header']]:font-medium [&_[data-ilamy-part='time-col-header']]:text-muted-foreground [&_[data-ilamy-part='time-col-header'][data-today='true']]:text-primary [&_[data-ilamy-part='time-col-header']:not(:last-child)]:border-r [&_[data-ilamy-part='time-col-header']:not(:last-child)]:border-border",
			"[&_[data-ilamy-part='day-banner']]:bg-background [&_[data-ilamy-part='day-banner']]:px-3 [&_[data-ilamy-part='day-banner']]:py-2.5 [&_[data-ilamy-part='day-banner']]:text-base [&_[data-ilamy-part='day-banner']]:font-semibold",
			"[&_[data-ilamy-part='time-axis']]:bg-background [&_[data-ilamy-part='time-axis']]:border-r [&_[data-ilamy-part='time-axis']]:border-border",
			"[&_[data-ilamy-part='time-axis-hour']]:text-muted-foreground [&_[data-ilamy-part='time-axis-hour']]:text-[11px] [&_[data-ilamy-part='time-axis-hour']:not(:last-child)]:border-b [&_[data-ilamy-part='time-axis-hour']:not(:last-child)]:border-border/60 [&_[data-ilamy-part='time-axis-hour'][aria-current='time']]:bg-primary/10 [&_[data-ilamy-part='time-axis-hour'][aria-current='time']]:text-primary [&_[data-ilamy-part='time-axis-hour'][aria-current='time']]:font-semibold",
			"[&_[data-ilamy-part='time-col']:not(:last-child)]:border-r [&_[data-ilamy-part='time-col']:not(:last-child)]:border-border",
			"[&_[data-ilamy-part='res-h-day-group']]:bg-background [&_[data-ilamy-part='res-h-day-group'][data-hourly='true']]:border-b [&_[data-ilamy-part='res-h-day-group'][data-hourly='true']]:border-border [&_[data-ilamy-part='res-h-day-group']]:py-1.5 [&_[data-ilamy-part='res-h-day-group']]:text-xs [&_[data-ilamy-part='res-h-day-group']]:font-medium [&_[data-ilamy-part='res-h-day-group']:not(:last-child):not([data-last-col='true'])]:border-r [&_[data-ilamy-part='res-h-day-group']:not(:last-child):not([data-last-col='true'])]:border-border [&_[data-ilamy-part='res-h-day-group']_[data-ilamy-part='col-header-label']:not([data-ilamy-today-badge])]:text-muted-foreground [&_[data-ilamy-part='res-h-day-group'][data-today='true']_[data-ilamy-part='col-header-label']:not([data-ilamy-today-badge])]:text-primary",
			"[&_[data-ilamy-part='res-h-hour-cell']]:bg-background [&_[data-ilamy-part='res-h-hour-cell']]:text-muted-foreground [&_[data-ilamy-part='res-h-hour-cell']]:py-2 [&_[data-ilamy-part='res-h-hour-cell']]:text-xs [&_[data-ilamy-part='res-h-hour-cell']:not(:last-child):not([data-last-col='true'])]:border-r [&_[data-ilamy-part='res-h-hour-cell']:not(:last-child):not([data-last-col='true'])]:border-border [&_[data-ilamy-part='res-h-hour-cell'][data-current-hour='true']]:bg-primary/10 [&_[data-ilamy-part='res-h-hour-cell'][data-current-hour='true']]:text-primary [&_[data-ilamy-part='res-h-hour-cell'][data-current-hour='true']]:font-semibold",
			"[&_[data-ilamy-part='view-menu-dropdown']]:bg-background [&_[data-ilamy-part='view-menu-dropdown']]:text-foreground [&_[data-ilamy-part='view-menu-dropdown']]:border [&_[data-ilamy-part='view-menu-dropdown']]:border-border [&_[data-ilamy-part='view-menu-dropdown']]:rounded-lg [&_[data-ilamy-part='view-menu-dropdown']]:p-1 [&_[data-ilamy-part='view-menu-dropdown']]:shadow-lg",
			"[&_[data-ilamy-part='view-menu-item']]:px-2.5 [&_[data-ilamy-part='view-menu-item']]:py-1.5 [&_[data-ilamy-part='view-menu-item']]:rounded-md [&_[data-ilamy-part='view-menu-item']]:text-sm [&_[data-ilamy-part='view-menu-item']]:font-medium hover:[&_[data-ilamy-part='view-menu-item']]:bg-muted [&_[data-ilamy-part='view-menu-item'][data-state='active']]:bg-muted",
			"[&_[data-ilamy-part='year-card']]:bg-card [&_[data-ilamy-part='year-card']]:border [&_[data-ilamy-part='year-card']]:border-border [&_[data-ilamy-part='year-card']]:rounded-lg [&_[data-ilamy-part='year-card']]:p-3 [&_[data-ilamy-part='year-card']]:transition-all hover:[&_[data-ilamy-part='year-card']]:border-primary hover:[&_[data-ilamy-part='year-card']]:shadow-md",
			"[&_[data-ilamy-part='year-month-btn']]:text-[1.05rem] [&_[data-ilamy-part='year-month-btn']]:font-medium hover:[&_[data-ilamy-part='year-month-btn']]:underline",
			"[&_[data-ilamy-part='year-count-badge']]:rounded-full [&_[data-ilamy-part='year-count-badge']]:bg-primary [&_[data-ilamy-part='year-count-badge']]:px-2 [&_[data-ilamy-part='year-count-badge']]:py-0.5 [&_[data-ilamy-part='year-count-badge']]:text-xs [&_[data-ilamy-part='year-count-badge']]:text-primary-foreground",
			"[&_[data-ilamy-part='year-weekday']]:text-[10px] [&_[data-ilamy-part='year-weekday']]:text-muted-foreground [&_[data-ilamy-part='year-weekday']]:text-center",
			"[&_[data-ilamy-part='year-day-btn']]:rounded [&_[data-ilamy-part='year-day-btn']]:text-[11px] hover:[&_[data-ilamy-part='year-day-btn']]:bg-muted [&_[data-ilamy-part='year-day-btn'][data-outside-month='true']]:text-muted-foreground [&_[data-ilamy-part='year-day-btn'][data-selected='true']:not([data-today='true'])]:rounded-full [&_[data-ilamy-part='year-day-btn'][data-selected='true']:not([data-today='true'])]:bg-muted [&_[data-ilamy-part='year-day-btn'][data-selected='true']:not([data-today='true'])]:font-bold [&_[data-ilamy-part='year-day-btn'][data-has-events='true']:not([data-today='true']):not([data-selected='true'])]:font-medium [&_[data-ilamy-part='year-day-btn'][data-today='true']]:rounded-full [&_[data-ilamy-part='year-day-btn'][data-today='true']]:bg-primary [&_[data-ilamy-part='year-day-btn'][data-today='true']]:text-primary-foreground",
			"[&_[data-ilamy-part='year-day-dot']]:rounded-full [&_[data-ilamy-part='year-day-dot']]:bg-primary [&_[data-ilamy-part='year-day-dot']:nth-child(2)]:bg-blue-500 [&_[data-ilamy-part='year-day-dot']:nth-child(3)]:bg-green-500 [&_[data-ilamy-part='year-day-btn'][data-today='true']_[data-ilamy-part='year-day-dot']]:bg-primary-foreground",
			"[&_[data-ilamy-part='agenda-day']:not(:last-child)]:border-b [&_[data-ilamy-part='agenda-day']:not(:last-child)]:border-border [&_[data-ilamy-part='agenda-day']]:px-2 [&_[data-ilamy-part='agenda-day']]:py-3",
			"[&_[data-ilamy-part='agenda-row']]:rounded-md [&_[data-ilamy-part='agenda-row']]:px-2 [&_[data-ilamy-part='agenda-row']]:py-1 [&_[data-ilamy-part='agenda-row']]:text-sm hover:[&_[data-ilamy-part='agenda-row']]:bg-muted",
			"[&_[data-ilamy-part='agenda-time']]:text-sm [&_[data-ilamy-part='agenda-time']]:text-muted-foreground",
			"[&_[data-ilamy-part='agenda-dot']]:rounded-full [&_[data-ilamy-part='agenda-dot']]:border [&_[data-ilamy-part='agenda-dot']]:border-border [&_[data-ilamy-part='agenda-dot']]:bg-primary",
			"[&_[data-ilamy-part='agenda-badge']]:text-xs [&_[data-ilamy-part='agenda-badge']]:text-muted-foreground",
			"[&_[data-ilamy-part='dialog']]:bg-background [&_[data-ilamy-part='dialog']]:text-foreground [&_[data-ilamy-part='dialog']]:border [&_[data-ilamy-part='dialog']]:border-border [&_[data-ilamy-part='dialog']]:rounded-lg [&_[data-ilamy-part='dialog']]:p-5 [&_[data-ilamy-part='dialog']]:shadow-xl backdrop:[&_[data-ilamy-part='dialog']]:bg-black/50",
			"[&_[data-ilamy-part='dialog-header']]:pb-2 [&_[data-ilamy-part='dialog-title']]:text-lg [&_[data-ilamy-part='dialog-title']]:font-semibold [&_[data-ilamy-part='dialog-subtitle']]:text-sm [&_[data-ilamy-part='dialog-subtitle']]:text-muted-foreground",
			"[&_[data-ilamy-part='dialog-close']]:rounded-md [&_[data-ilamy-part='dialog-close']]:p-1 [&_[data-ilamy-part='dialog-close']]:text-muted-foreground hover:[&_[data-ilamy-part='dialog-close']]:bg-muted hover:[&_[data-ilamy-part='dialog-close']]:text-foreground",
			"[&_[data-ilamy-part='dialog-body']]:px-1 [&_[data-ilamy-part='dialog-body']]:py-2 [&_[data-ilamy-part='dialog-body']]:-mx-1 [&_[data-ilamy-part='dialog-footer']]:pt-3.5",
			"[&_[data-ilamy-part='form-label']]:mb-1.5 [&_[data-ilamy-part='form-label']]:block [&_[data-ilamy-part='form-label']]:text-sm [&_[data-ilamy-part='form-label']]:font-medium",
			"[&_[data-ilamy-slot='input']]:w-full [&_[data-ilamy-slot='input']]:h-9 [&_[data-ilamy-slot='input']]:rounded-lg [&_[data-ilamy-slot='input']]:border [&_[data-ilamy-slot='input']]:border-input [&_[data-ilamy-slot='input']]:bg-background [&_[data-ilamy-slot='input']]:px-2.5 [&_[data-ilamy-slot='input']]:py-1.5 [&_[data-ilamy-slot='input']]:text-sm [&_[data-ilamy-slot='input']]:text-foreground",
			"[&_[data-ilamy-slot='textarea']]:w-full [&_[data-ilamy-slot='textarea']]:min-h-18 [&_[data-ilamy-slot='textarea']]:rounded-lg [&_[data-ilamy-slot='textarea']]:border [&_[data-ilamy-slot='textarea']]:border-input [&_[data-ilamy-slot='textarea']]:bg-background [&_[data-ilamy-slot='textarea']]:px-2.5 [&_[data-ilamy-slot='textarea']]:py-1.5 [&_[data-ilamy-slot='textarea']]:text-sm [&_[data-ilamy-slot='textarea']]:text-foreground",
			"[&_[data-ilamy-slot='select']]:w-full [&_[data-ilamy-slot='select']]:h-9 [&_[data-ilamy-slot='select']]:rounded-lg [&_[data-ilamy-slot='select']]:border [&_[data-ilamy-slot='select']]:border-input [&_[data-ilamy-slot='select']]:bg-background [&_[data-ilamy-slot='select']]:px-2.5 [&_[data-ilamy-slot='select']]:py-1.5 [&_[data-ilamy-slot='select']]:text-sm [&_[data-ilamy-slot='select']]:text-foreground",
			"[&_[data-ilamy-part='btn']]:inline-flex [&_[data-ilamy-part='btn']]:items-center [&_[data-ilamy-part='btn']]:justify-center [&_[data-ilamy-part='btn']]:gap-1.5 [&_[data-ilamy-part='btn']]:h-8.5 [&_[data-ilamy-part='btn']]:rounded-lg [&_[data-ilamy-part='btn']]:border [&_[data-ilamy-part='btn']]:border-border [&_[data-ilamy-part='btn']]:bg-background [&_[data-ilamy-part='btn']]:px-3.5 [&_[data-ilamy-part='btn']]:text-xs [&_[data-ilamy-part='btn']]:font-medium [&_[data-ilamy-part='btn']]:text-foreground hover:[&_[data-ilamy-part='btn']]:bg-muted",
			"[&_[data-ilamy-part='btn'][data-variant='primary']]:bg-primary [&_[data-ilamy-part='btn'][data-variant='primary']]:text-primary-foreground [&_[data-ilamy-part='btn'][data-variant='primary']]:border-transparent",
			"[&_[data-ilamy-part='btn'][data-variant='danger']]:mr-auto [&_[data-ilamy-part='btn'][data-variant='danger']]:bg-destructive [&_[data-ilamy-part='btn'][data-variant='danger']]:text-white [&_[data-ilamy-part='btn'][data-variant='danger']]:border-transparent",
			"[&_[data-ilamy-part='color-swatch']]:rounded-full [&_[data-ilamy-part='color-swatch']]:border [&_[data-ilamy-part='color-swatch']]:border-border [&_[data-ilamy-part='color-swatch'][data-selected='true']]:ring-2 [&_[data-ilamy-part='color-swatch'][data-selected='true']]:ring-primary [&_[data-ilamy-part='color-swatch'][data-selected='true']]:ring-offset-2",
			"[&_[data-ilamy-part='color-picker-input']]:rounded-md [&_[data-ilamy-part='color-picker-input']]:border [&_[data-ilamy-part='color-picker-input']]:border-border [&_[data-ilamy-part='color-picker-input']]:bg-background",
			"[&_[data-ilamy-part='color-hex-input']]:rounded-md [&_[data-ilamy-part='color-hex-input']]:border [&_[data-ilamy-part='color-hex-input']]:border-border [&_[data-ilamy-part='color-hex-input']]:bg-background [&_[data-ilamy-part='color-hex-input']]:text-foreground [&_[data-ilamy-part='color-hex-input']]:font-mono",
			"[&_[data-ilamy-part='popover']]:bg-background [&_[data-ilamy-part='popover']]:text-foreground [&_[data-ilamy-part='popover']]:border [&_[data-ilamy-part='popover']]:border-border [&_[data-ilamy-part='popover']]:rounded-lg [&_[data-ilamy-part='popover']]:p-2.5 [&_[data-ilamy-part='popover']]:shadow-lg",
			"[&_[data-ilamy-part='picker-title']]:text-sm [&_[data-ilamy-part='picker-title']]:font-semibold",
			"[&_[data-ilamy-part='picker-cell']]:rounded-md [&_[data-ilamy-part='picker-cell']]:px-2 [&_[data-ilamy-part='picker-cell']]:py-1.5 [&_[data-ilamy-part='picker-cell']]:text-xs [&_[data-ilamy-part='picker-cell']:not([data-selected='true']):hover]:bg-muted [&_[data-ilamy-part='picker-cell'][data-outside-month='true']]:text-muted-foreground [&_tr[data-week-hover='true']_td]:px-0 [&_tr[data-week-hover='true']_[data-ilamy-part='picker-cell']]:rounded-none [&_tr[data-week-hover='true']_td:first-child_[data-ilamy-part='picker-cell']]:rounded-l-md [&_tr[data-week-hover='true']_td:last-child_[data-ilamy-part='picker-cell']]:rounded-r-md [&_tr[data-week-hover='true']:not([data-selected-week='true']):hover_[data-ilamy-part='picker-cell']]:bg-muted [&_[data-ilamy-part='picker-cell'][data-selected='true']]:bg-primary [&_[data-ilamy-part='picker-cell'][data-selected='true']]:text-primary-foreground",
			"[&_[data-ilamy-part='repeat-card']]:rounded-lg [&_[data-ilamy-part='repeat-card']]:border [&_[data-ilamy-part='repeat-card']]:border-border [&_[data-ilamy-part='repeat-card']]:p-3",
			"[&_[data-ilamy-part='repeat-summary']]:m-0 [&_[data-ilamy-part='repeat-summary']]:text-xs [&_[data-ilamy-part='repeat-summary']]:text-muted-foreground",
			"[&_[data-ilamy-part='repeat-count-input']]:h-7 [&_[data-ilamy-part='repeat-count-input']]:px-2 [&_[data-ilamy-part='repeat-count-input']]:text-xs",
			"[&_[data-ilamy-part='scope-option']]:w-full [&_[data-ilamy-part='scope-option']]:text-left [&_[data-ilamy-part='scope-option']]:rounded-lg [&_[data-ilamy-part='scope-option']]:border [&_[data-ilamy-part='scope-option']]:border-border [&_[data-ilamy-part='scope-option']]:p-3 [&_[data-ilamy-part='scope-option']]:cursor-pointer hover:[&_[data-ilamy-part='scope-option']]:bg-muted [&_[data-ilamy-part='scope-option']]:transition-colors",
			"[&_[data-ilamy-part='scope-option-title']]:text-sm [&_[data-ilamy-part='scope-option-title']]:font-medium",
			"[&_[data-ilamy-part='scope-option-desc']]:text-xs [&_[data-ilamy-part='scope-option-desc']]:text-muted-foreground [&_[data-ilamy-part='scope-option-desc']]:mt-0.5",
			"[&_[data-ilamy-part='agenda-day-num']]:text-sm [&_[data-ilamy-part='agenda-day-num']]:font-medium",
			"[&_[data-ilamy-part='agenda-weekday']]:text-xs [&_[data-ilamy-part='agenda-weekday']]:text-muted-foreground [&_[data-ilamy-part='agenda-weekday'][data-today='true']]:text-primary",
			"[&_[data-ilamy-part='agenda-empty']]:py-8 [&_[data-ilamy-part='agenda-empty']]:text-center [&_[data-ilamy-part='agenda-empty']]:text-sm [&_[data-ilamy-part='agenda-empty']]:text-muted-foreground",
			"[&_[data-ilamy-part='week-num-header']]:border-r [&_[data-ilamy-part='week-num-header']]:border-border [&_[data-ilamy-part='week-num-header']]:text-xs [&_[data-ilamy-part='week-num-header']]:text-muted-foreground [&_[data-ilamy-part='week-num-header']]:font-medium",
			"[&_[data-ilamy-part='week-num-cell']]:bg-muted/25 [&_[data-ilamy-part='week-num-cell']]:border-r [&_[data-ilamy-part='week-num-cell']]:border-border [&_[data-ilamy-part='month-row']:not(:last-child)_[data-ilamy-part='week-num-cell']]:border-b [&_[data-ilamy-part='month-row']:not(:last-child)_[data-ilamy-part='week-num-cell']]:border-border [&_[data-ilamy-part='week-num-cell']]:text-[11px] [&_[data-ilamy-part='week-num-cell']]:text-muted-foreground",
			"[&_[data-ilamy-part='time-grid-header-row']]:bg-background",
			"[&_[data-ilamy-part='header-corner'][data-ilamy-slot='resource-header']]:border-r [&_[data-ilamy-part='header-corner'][data-ilamy-slot='resource-header']]:border-border",
			"[&_[data-ilamy-part='res-h-row']>[data-ilamy-slot='resource-header']]:border-r [&_[data-ilamy-part='res-h-row']>[data-ilamy-slot='resource-header']]:border-border",
			"[&_[data-ilamy-part='res-h-row']:not(:last-child)>[data-ilamy-slot='resource-header']]:border-b [&_[data-ilamy-part='res-h-row']:not(:last-child)>[data-ilamy-slot='resource-header']]:border-border",
			"[&_[data-ilamy-part='time-grid-header-row']>[data-ilamy-slot='resource-header']:not(:last-child)]:border-r [&_[data-ilamy-part='time-grid-header-row']>[data-ilamy-slot='resource-header']:not(:last-child)]:border-border",
			"[&_[data-ilamy-part='event-label']]:font-semibold [&_[data-ilamy-part='event-time']]:font-normal",
			"[&_[data-ilamy-slot='resize-handle']:hover]:bg-current/15",
			"[&:not([data-dragging='true'])_[data-ilamy-slot='cell']:hover:not([data-disabled='true'])]:bg-muted/45",
			"[&_[data-ilamy-slot='cell'][data-drop-target='invalid']]:outline-2 [&_[data-ilamy-slot='cell'][data-drop-target='invalid']]:outline-dashed [&_[data-ilamy-slot='cell'][data-drop-target='invalid']]:outline-destructive [&_[data-ilamy-slot='cell'][data-drop-target='invalid']]:-outline-offset-2",
			"[&_[data-ilamy-part='now-line-bar-v']]:w-0.5 [&_[data-ilamy-part='now-line-bar-v']]:flex-1 [&_[data-ilamy-part='now-line-bar-v']]:bg-destructive",
			'[&_input[type="checkbox"]]:accent-primary [&_input[type="checkbox"]]:size-4 [&_input[type="checkbox"]]:rounded [&_input[type="checkbox"]]:border-border [&_input[type="checkbox"]]:cursor-pointer',
			"[&_[data-ilamy-part='floating-scrollbar-thumb']]:bg-foreground/20 [&_[data-ilamy-part='floating-scrollbar-thumb']:hover]:bg-foreground/35 [&_[data-ilamy-part='floating-scrollbar'][data-active='true']_[data-ilamy-part='floating-scrollbar-thumb']]:bg-foreground/35",
		].join(' '),
	},
	header: {
		className: 'bg-background',
	},
	navButton: {
		className:
			'bg-background text-foreground border border-border rounded-lg px-2.5 text-sm leading-5 font-medium hover:not(:disabled):bg-muted data-[variant=primary]:bg-primary data-[variant=primary]:text-primary-foreground data-[variant=primary]:border-transparent data-[variant=primary]:hover:not(:disabled):bg-primary data-[variant=primary]:hover:not(:disabled):opacity-90',
	},
	viewButton: {
		className:
			'bg-transparent text-muted-foreground border-0 rounded-md px-2.5 text-sm leading-5 font-medium',
	},
	viewButtonActive: {
		className:
			'bg-background text-foreground border-0 rounded-md px-2.5 text-sm leading-5 font-medium shadow-xs',
	},
	grid: {
		className: [
			'bg-background border border-border rounded-none',
			"[&_[data-ilamy-slot='grid-row']>[data-ilamy-slot='cell']]:p-1 [&_[data-ilamy-part='grid-row-grid']>[data-ilamy-slot='cell']]:p-1",
			"[&_[data-ilamy-slot='grid-row']:not([data-ilamy-grid-lines='true'])>[data-ilamy-slot='cell']:not(:last-child):not([data-last-col='true'])]:border-r [&_[data-ilamy-slot='grid-row']:not([data-ilamy-grid-lines='true'])>[data-ilamy-slot='cell']:not(:last-child):not([data-last-col='true'])]:border-border",
			"[&_[data-ilamy-part='grid-row-grid']:not([data-ilamy-grid-lines='true'])>[data-ilamy-slot='cell']:not(:last-child):not([data-last-col='true'])]:border-r [&_[data-ilamy-part='grid-row-grid']:not([data-ilamy-grid-lines='true'])>[data-ilamy-slot='cell']:not(:last-child):not([data-last-col='true'])]:border-border",
			"[&_[data-ilamy-part='res-h-track']>[data-ilamy-slot='cell']:not(:last-child):not([data-last-col='true'])]:border-r [&_[data-ilamy-part='res-h-track']>[data-ilamy-slot='cell']:not(:last-child):not([data-last-col='true'])]:border-border",
			"[&_[data-ilamy-slot='grid-row']:not(:last-child)>[data-ilamy-slot='cell']]:border-b [&_[data-ilamy-slot='grid-row']:not(:last-child)>[data-ilamy-slot='cell']]:border-border",
			"[&_[data-ilamy-part='month-row']:not(:last-child)_[data-ilamy-slot='cell']]:border-b [&_[data-ilamy-part='month-row']:not(:last-child)_[data-ilamy-slot='cell']]:border-border",
			"[&_[data-ilamy-part='res-h-row']:not(:last-child)_[data-ilamy-part='grid-row-grid']>[data-ilamy-slot='cell']]:border-b [&_[data-ilamy-part='res-h-row']:not(:last-child)_[data-ilamy-part='grid-row-grid']>[data-ilamy-slot='cell']]:border-border",
			"[&_[data-ilamy-part='res-h-row']:not(:last-child)_[data-ilamy-part='res-h-track']>[data-ilamy-slot='cell']]:border-b [&_[data-ilamy-part='res-h-row']:not(:last-child)_[data-ilamy-part='res-h-track']>[data-ilamy-slot='cell']]:border-border",
			"[&_[data-ilamy-part='time-col']>[data-ilamy-slot='cell']:not(:last-child):not([data-last-row='true'])]:border-b [&_[data-ilamy-part='time-col']>[data-ilamy-slot='cell']:not(:last-child):not([data-last-row='true'])]:border-border/35",
			"[&_[data-ilamy-part='time-col']>[data-ilamy-slot='cell'][data-hour-end='true']:not(:last-child):not([data-last-row='true'])]:border-b [&_[data-ilamy-part='time-col']>[data-ilamy-slot='cell'][data-hour-end='true']:not(:last-child):not([data-last-row='true'])]:border-border/80",
		].join(' '),
	},
	dayHeader: {
		className:
			"bg-background text-foreground py-2 text-sm leading-5 font-medium [&:not(:last-child):not([data-last-col='true']):not([data-ilamy-part='day-banner'])]:border-r [&:not(:last-child):not([data-last-col='true']):not([data-ilamy-part='day-banner'])]:border-border",
	},
	resourceHeader: {
		className: 'bg-background text-foreground px-2.5 py-2 text-sm font-medium',
	},
	cell: {
		className:
			"bg-background [&[data-outside-month='true']]:bg-muted/35 [&[data-outside-month='true']]:text-muted-foreground",
	},
	cellToday: {
		className: 'bg-background',
	},
	cellNonBusiness: {
		className: 'bg-muted/55 text-muted-foreground',
	},
	cellDisabled: {
		className: 'bg-muted text-muted-foreground opacity-55 cursor-not-allowed',
	},
	allDayRow: {
		className: 'bg-background',
	},
	eventBar: {
		className:
			"rounded-md text-xs leading-tight font-medium shadow-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-1 [&:not([data-custom-color='true'])]:bg-blue-600 [&:not([data-custom-color='true'])]:text-white [&[data-truncated-start='true']]:rounded-s-none [&[data-truncated-end='true']]:rounded-e-none [&>[data-ilamy-part='event-bar-content']]:p-1 [&[data-compact='true']>[data-ilamy-part='event-bar-content']]:py-0 [&>[data-ilamy-part='event-bar-content'][data-has-start-stripe='true']]:ps-2 [&>[data-ilamy-part='event-bar-content'][data-has-end-stripe='true']]:pe-2 [&>[data-ilamy-part='event-bar-content']]:border-[1.5px] [&>[data-ilamy-part='event-bar-content']]:border-card [&>[data-ilamy-part='event-bar-content']]:[border-radius:inherit] [&>[data-ilamy-part='continuation-stripe']]:bg-foreground/25",
	},
	nowIndicator: {
		className:
			"text-destructive [&>[data-ilamy-part='now-line-dot']]:size-2 [&>[data-ilamy-part='now-line-dot']]:rounded-full [&>[data-ilamy-part='now-line-dot']]:bg-destructive [&>[data-ilamy-part='now-line-bar']]:h-0.5 [&>[data-ilamy-part='now-line-bar']]:flex-1 [&>[data-ilamy-part='now-line-bar']]:bg-destructive",
	},
	moreLink: {
		className:
			'text-muted-foreground text-xs font-medium px-1.5 py-0.5 hover:text-foreground hover:underline',
	},
}
