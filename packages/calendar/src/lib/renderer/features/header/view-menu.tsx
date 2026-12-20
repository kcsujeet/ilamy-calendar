/** @jsxImportSource preact */
import { useCallback, useRef, useState } from 'preact/hooks'
import type { CalendarOwnerState, CalendarSlotProps, CalendarView } from '@/'
import {
	CheckIcon,
	ChevronDownIcon,
	Columns3Icon,
	Grid2x2Icon,
	Grid3x3Icon,
	ListIcon,
	SquareIcon,
} from '@/lib/renderer/components/icons'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { useMenuDismiss } from './use-menu-dismiss'

const VIEW_ICONS: Record<string, typeof SquareIcon> = {
	day: SquareIcon,
	week: Columns3Icon,
	month: Grid3x3Icon,
	year: Grid2x2Icon,
	agenda: ListIcon,
}

interface ViewMenuProps {
	views: CalendarView[]
	activeView: CalendarView
	getViewLabel: (view: CalendarView) => string
	slotProps?: CalendarSlotProps
	ownerState: CalendarOwnerState
	onSelectView: (view: CalendarView) => void
}

/** Compact view dropdown shown inside narrow containers (`@container` below 50rem). */
export const ViewMenu = ({
	views,
	activeView,
	getViewLabel,
	slotProps,
	ownerState,
	onSelectView,
}: ViewMenuProps) => {
	const [open, setOpen] = useState(false)
	const containerRef = useRef<HTMLDivElement>(null)
	const btnSlot = buildSlotProps(slotProps, 'navButton', ownerState)
	const ActiveIcon = VIEW_ICONS[activeView]
	const closeMenu = useCallback(() => setOpen(false), [])

	useMenuDismiss(open, containerRef, closeMenu)

	return (
		<div data-ilamy-part="view-menu" ref={containerRef}>
			<button
				aria-expanded={open}
				aria-haspopup="menu"
				className={btnSlot.className}
				data-ilamy-slot="nav-button"
				data-testid="view-menu-btn"
				onClick={() => setOpen((prev) => !prev)}
				style={btnSlot.style}
				type="button"
			>
				{ActiveIcon && (
					<span data-ilamy-part="view-menu-trigger-icon">
						<ActiveIcon size={16} />
					</span>
				)}
				<span>{getViewLabel(activeView)}</span>
				<ChevronDownIcon opacity={0.6} size={14} />
			</button>
			{open && (
				<div data-ilamy-part="view-menu-dropdown" role="menu">
					{views.map((view) => {
						const active = view === activeView
						const Icon = VIEW_ICONS[view]
						return (
							<button
								aria-checked={active}
								data-ilamy-part="view-menu-item"
								data-state={active ? 'active' : 'inactive'}
								data-testid={rendererKeys.testId.viewMenuItem(view)}
								key={view}
								onClick={() => {
									onSelectView(view)
									setOpen(false)
								}}
								role="menuitemradio"
								type="button"
							>
								{Icon && <Icon size={16} />}
								<span data-ilamy-part="view-menu-label">
									{getViewLabel(view)}
								</span>
								{active && <CheckIcon size={16} />}
							</button>
						)
					})}
				</div>
			)}
		</div>
	)
}
