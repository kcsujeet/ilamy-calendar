import type {
	CalendarView,
	HeaderSlotContext,
	TranslatorFunction,
} from '@ilamy/calendar'
import {
	CalendarCheck,
	Check,
	ChevronDown,
	MoreHorizontal,
	Plus,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { CssMode } from '@/types/settings-form.types'
import { VIEW_ICONS } from '../constants/primitive-slot.constants'
import type { HeaderSlotStyleTokens } from '../types/calendar-preview.types'
import { resolvePrimitiveHeaderStyles } from '../utils/primitive-slot-styles.utils'

interface PrimitiveHeaderViewProps extends HeaderSlotContext {
	variant: 'radix' | 'base-ui'
	cssMode: CssMode
	hideNewButton: boolean
	renderDatePicker: (triggerClassName: string) => ReactNode
}

function PrimitiveViewMenu({
	view,
	views,
	setView,
	t,
	styles,
}: {
	view: CalendarView
	views: CalendarView[]
	setView: (nextView: CalendarView) => void
	t: TranslatorFunction
	styles: HeaderSlotStyleTokens
}) {
	const [open, setOpen] = useState(false)
	const containerRef = useRef<HTMLDivElement>(null)
	const ActiveIcon = VIEW_ICONS[view]

	useEffect(() => {
		if (!open) return
		const handleKey = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.preventDefault()
				evt.stopPropagation()
				setOpen(false)
			}
		}
		const handlePointer = (evt: PointerEvent) => {
			const target = evt.target as Node | null
			if (target && !containerRef.current?.contains(target)) {
				setOpen(false)
			}
		}
		document.addEventListener('keydown', handleKey, true)
		document.addEventListener('pointerdown', handlePointer, true)
		return () => {
			document.removeEventListener('keydown', handleKey, true)
			document.removeEventListener('pointerdown', handlePointer, true)
		}
	}, [open])

	return (
		<div data-ilamy-part="view-menu" ref={containerRef}>
			<button
				aria-expanded={open}
				aria-haspopup="menu"
				className={`${styles.todayBtn} inline-flex items-center gap-1.5`}
				data-testid="view-menu-btn"
				onClick={() => setOpen((prev) => !prev)}
				type="button"
			>
				{ActiveIcon && (
					<span data-ilamy-part="view-menu-trigger-icon">
						<ActiveIcon aria-hidden="true" className="size-4 shrink-0" />
					</span>
				)}
				<span>{t(view)}</span>
				<ChevronDown className="size-3.5 opacity-60" />
			</button>
			{open && (
				<div
					className={styles.menuDropdown}
					data-ilamy-part="view-menu-dropdown"
					role="menu"
				>
					{views.map((item) => {
						const active = item === view
						const Icon = VIEW_ICONS[item]
						return (
							<button
								aria-checked={active}
								className={`${active ? styles.menuItemActive : styles.menuItem} justify-start gap-2`}
								data-ilamy-part="view-menu-item"
								data-state={active ? 'active' : 'inactive'}
								data-testid={`view-menu-item-${item}`}
								key={item}
								onClick={() => {
									setView(item)
									setOpen(false)
								}}
								role="menuitemradio"
								type="button"
							>
								{Icon && (
									<Icon aria-hidden="true" className="size-4 shrink-0" />
								)}
								<span className="flex-1 text-left">{t(item)}</span>
								{active && (
									<Check aria-hidden="true" className="size-4 shrink-0" />
								)}
							</button>
						)
					})}
				</div>
			)}
		</div>
	)
}

function PrimitiveOverflowMenu({
	styles,
	today,
	todayLabel,
}: {
	styles: HeaderSlotStyleTokens
	today: () => void
	todayLabel: string
}) {
	const [open, setOpen] = useState(false)
	const containerRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (!open) return
		const handleKey = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.stopPropagation()
				setOpen(false)
			}
		}
		const handlePointer = (evt: PointerEvent) => {
			const target = evt.target as Node | null
			if (target && !containerRef.current?.contains(target)) {
				setOpen(false)
			}
		}
		document.addEventListener('keydown', handleKey, true)
		document.addEventListener('pointerdown', handlePointer, true)
		return () => {
			document.removeEventListener('keydown', handleKey, true)
			document.removeEventListener('pointerdown', handlePointer, true)
		}
	}, [open])

	return (
		<div data-ilamy-part="overflow-menu" ref={containerRef}>
			<button
				aria-expanded={open}
				aria-haspopup="menu"
				aria-label="More actions"
				className={`${styles.todayBtn} inline-flex items-center justify-center px-2`}
				data-testid="header-overflow-btn"
				onClick={() => setOpen((prev) => !prev)}
				type="button"
			>
				<MoreHorizontal aria-hidden="true" className="size-4" />
			</button>
			{open && (
				<div
					className={styles.menuDropdown}
					data-ilamy-part="overflow-menu-dropdown"
					role="menu"
				>
					<button
						className={`${styles.menuItem} justify-start gap-2`}
						data-ilamy-part="overflow-menu-item"
						data-testid="overflow-today-btn"
						onClick={() => {
							today()
							setOpen(false)
						}}
						role="menuitem"
						type="button"
					>
						<CalendarCheck aria-hidden="true" className="size-4 shrink-0" />
						<span>{todayLabel}</span>
					</button>
				</div>
			)}
		</div>
	)
}

/** Shared calendar header slot UI rendered inside Radix UI and Base UI slots. */
export function PrimitiveHeaderView({
	variant,
	cssMode,
	hideNewButton,
	view,
	views,
	nextPeriod,
	prevPeriod,
	today,
	setView,
	openEventForm,
	t,
	renderDatePicker,
}: PrimitiveHeaderViewProps) {
	const styles = resolvePrimitiveHeaderStyles(cssMode, variant)

	return (
		<div
			className={styles.header}
			data-component-library={variant}
			data-ilamy-slot="toolbar"
		>
			<div data-ilamy-slot="nav-group">
				<div className={styles.arrowGroup}>
					<button
						aria-label="Previous"
						className={styles.arrowBtn}
						onClick={prevPeriod}
						type="button"
					>
						‹
					</button>
					<button
						aria-label="Next"
						className={styles.arrowBtn}
						onClick={nextPeriod}
						type="button"
					>
						›
					</button>
				</div>
				<button
					className={styles.todayBtn}
					data-ilamy-part="today-btn"
					onClick={today}
					type="button"
				>
					{t('today')}
				</button>
				{renderDatePicker(styles.titleBtn)}
			</div>

			<div data-ilamy-slot="actions-group">
				<div
					aria-label="View"
					className={styles.switcherGroup}
					data-ilamy-slot="view-switcher"
					role="group"
				>
					{views.map((item) => {
						const active = view === item
						return (
							<button
								aria-pressed={active}
								className={active ? styles.viewBtnActive : styles.viewBtn}
								data-testid={`view-btn-${item}`}
								key={item}
								onClick={() => setView(item)}
								type="button"
							>
								{t(item)}
							</button>
						)
					})}
				</div>
				<PrimitiveViewMenu
					setView={setView}
					styles={styles}
					t={t}
					view={view}
					views={views}
				/>
				{!hideNewButton && (
					<button
						aria-label={t('new')}
						className={styles.newBtn}
						data-testid="new-event-btn"
						onClick={() => openEventForm()}
						type="button"
					>
						<Plus aria-hidden="true" className="size-4" />
						<span data-ilamy-part="new-btn-label">{t('new')}</span>
					</button>
				)}
				<PrimitiveOverflowMenu
					styles={styles}
					today={today}
					todayLabel={t('today')}
				/>
			</div>
		</div>
	)
}
