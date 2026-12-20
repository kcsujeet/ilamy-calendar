/** @jsxImportSource preact */
import { useCallback, useRef, useState } from 'preact/hooks'
import type {
	CalendarOwnerState,
	CalendarPlugin,
	CalendarSlotProps,
	PluginToolbarContext,
} from '@/'
import { SLOT_TOOLBAR } from '@/constants/plugin.constants'
import {
	CalendarCheckIcon,
	MoreHorizontalIcon,
} from '@/lib/renderer/components/icons'
import { PluginSlotHost } from '@/lib/renderer/components/plugin-slot-host'
import { buildSlotProps } from '@/lib/renderer/utils/slot-props.utils'
import { useMenuDismiss } from './use-menu-dismiss'

interface HeaderOverflowMenuProps {
	todayLabel: string
	onToday: () => void
	plugins: readonly CalendarPlugin[]
	toolbarContext: PluginToolbarContext
	slotProps?: CalendarSlotProps
	ownerState: CalendarOwnerState
}

/** Compact overflow menu housing `Today` and toolbar plugins below 32rem. */
export const HeaderOverflowMenu = ({
	todayLabel,
	onToday,
	plugins,
	toolbarContext,
	slotProps,
	ownerState,
}: HeaderOverflowMenuProps) => {
	const [open, setOpen] = useState(false)
	const containerRef = useRef<HTMLDivElement>(null)
	const btnSlot = buildSlotProps(slotProps, 'navButton', ownerState)
	const closeMenu = useCallback(() => setOpen(false), [])

	useMenuDismiss(open, containerRef, closeMenu)

	return (
		<div data-ilamy-part="overflow-menu" ref={containerRef}>
			<button
				aria-expanded={open}
				aria-haspopup="menu"
				aria-label="More actions"
				className={btnSlot.className}
				data-ilamy-slot="nav-button"
				data-testid="header-overflow-btn"
				onClick={() => setOpen((prev) => !prev)}
				style={btnSlot.style}
				type="button"
			>
				<MoreHorizontalIcon size={16} />
			</button>
			{open && (
				<div data-ilamy-part="overflow-menu-dropdown" role="menu">
					<button
						data-ilamy-part="overflow-menu-item"
						data-testid="overflow-today-btn"
						onClick={() => {
							onToday()
							setOpen(false)
						}}
						role="menuitem"
						type="button"
					>
						<CalendarCheckIcon size={16} />
						<span>{todayLabel}</span>
					</button>
					<PluginSlotHost
						context={toolbarContext}
						plugins={plugins}
						slotName={SLOT_TOOLBAR}
					/>
				</div>
			)}
		</div>
	)
}
