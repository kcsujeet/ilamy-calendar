import {
	type CalendarEvent,
	type CellInfo,
	type CurrentTimeIndicatorSlotContext,
	type EventFormSlotContext,
	type EventSlotContext,
	formatDate,
	getFields,
	type HeaderSlotContext,
	type HourSlotContext,
	now,
	parseDate,
	type ResourceSlotContext,
	type SlotMount,
	toOffsetIso,
} from '@ilamy/calendar'
import { countResourceEvents } from '../../../utils/demo-data.utils'

const formatTimeRangeLabel = (
	startIso: string,
	endIso: string,
	timezone: string,
	locale?: string
): string => {
	const start = parseDate(startIso, timezone)
	const end = parseDate(endIso, timezone)
	const opts: Intl.DateTimeFormatOptions = {
		hour: 'numeric',
		minute: '2-digit',
	}
	const startStr = start ? formatDate(start, opts, locale) : startIso
	const endStr = end ? formatDate(end, opts, locale) : endIso
	return `${startStr} - ${endStr}`
}

const formatHeaderMonth = (
	dateIso: string,
	timezone: string,
	locale: string
): string => {
	const parsed = parseDate(dateIso, timezone)
	if (!parsed) return dateIso
	return formatDate(parsed, { month: 'long', year: 'numeric' }, locale)
}

const BTN_BASE =
	'inline-flex items-center justify-center whitespace-nowrap rounded-md text-xs font-medium h-8 px-3 transition-colors cursor-pointer'
const BTN_OUTLINE = `${BTN_BASE} border border-input bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground`
const BTN_ACTIVE = `${BTN_BASE} bg-primary text-primary-foreground shadow-xs hover:bg-primary/90`

const createHeaderButton = (
	label: string,
	className: string,
	onClick: () => void
): HTMLButtonElement => {
	const btn = document.createElement('button')
	btn.type = 'button'
	btn.className = className
	btn.textContent = label
	btn.addEventListener('click', onClick)
	return btn
}

/**
 * Framework-agnostic `slots.event` renderer matching React's `CustomEvent`
 * (dashed yellow-bordered black pill with `★ {title}` and time label).
 */
export function createDomEventSlot(
	eventHeight: number,
	allDayLabel: string
): SlotMount<EventSlotContext> {
	const isCompact = eventHeight <= 24
	const isLarge = eventHeight >= 36
	const titleSize = isLarge ? 'text-xs' : 'text-[10px]'
	const timeSize = isLarge ? 'text-[10px]' : 'text-[8px]'

	return {
		mount: (host, initialProps) => {
			const wrapper = document.createElement('div')
			wrapper.className =
				'w-full h-full overflow-clip rounded-md border-2 border-dashed border-yellow-400 bg-black px-2 py-1 text-yellow-300'

			const titleEl = document.createElement('p')
			titleEl.className = `font-mono font-bold uppercase tracking-wider truncate leading-tight ${titleSize}`
			wrapper.appendChild(titleEl)

			let timeEl: HTMLParagraphElement | null = null
			if (!isCompact) {
				timeEl = document.createElement('p')
				timeEl.className = `truncate opacity-80 leading-tight ${timeSize}`
				wrapper.appendChild(timeEl)
			}

			const sync = (next: EventSlotContext) => {
				titleEl.textContent = `★ ${next.event.title}`
				if (timeEl) {
					timeEl.textContent = next.event.allDay
						? allDayLabel
						: formatTimeRangeLabel(
								next.event.start,
								next.event.end,
								next.timezone
							)
				}
			}

			sync(initialProps)
			host.appendChild(wrapper)

			return {
				update: sync,
				destroy: () => wrapper.remove(),
			}
		},
	}
}

/** Framework-agnostic `slots.header` renderer matching React's `CustomCalendarHeader`. */
export function createDomHeaderSlot(): SlotMount<HeaderSlotContext> {
	return {
		mount: (host, initialProps) => {
			let ctx = initialProps
			const root = document.createElement('div')
			root.className =
				'w-full flex flex-wrap items-center justify-between gap-2 border-b border-border p-3'

			const leftGroup = document.createElement('div')
			leftGroup.className = 'flex items-center gap-1.5'

			const prevBtn = createHeaderButton('‹', BTN_OUTLINE, () =>
				ctx.prevPeriod()
			)
			const todayBtn = createHeaderButton(ctx.t('today'), BTN_OUTLINE, () =>
				ctx.today()
			)
			const nextBtn = createHeaderButton('›', BTN_OUTLINE, () =>
				ctx.nextPeriod()
			)
			const titleSpan = document.createElement('span')
			titleSpan.className = 'ml-2 text-base font-semibold text-amber-500'

			leftGroup.append(prevBtn, todayBtn, nextBtn, titleSpan)

			const rightGroup = document.createElement('div')
			rightGroup.className = 'flex flex-wrap items-center gap-1.5'

			const viewButtonsWrap = document.createElement('div')
			viewButtonsWrap.className = 'flex flex-wrap items-center gap-1.5'
			const newBtn = createHeaderButton(ctx.t('new'), BTN_OUTLINE, () =>
				ctx.openEventForm()
			)
			rightGroup.append(viewButtonsWrap, newBtn)
			root.append(leftGroup, rightGroup)

			let renderedViewsKey = ''
			const viewButtons = new Map<string, HTMLButtonElement>()

			const syncViews = (next: HeaderSlotContext) => {
				const nextKey = next.views.join('|')
				if (nextKey !== renderedViewsKey) {
					renderedViewsKey = nextKey
					viewButtons.clear()
					viewButtonsWrap.replaceChildren()
					for (const viewName of next.views) {
						const btn = createHeaderButton(viewName, BTN_OUTLINE, () =>
							ctx.setView(viewName)
						)
						viewButtons.set(viewName, btn)
						viewButtonsWrap.appendChild(btn)
					}
				}
				for (const [viewName, btn] of viewButtons) {
					const active = viewName === next.view
					btn.className = active ? BTN_ACTIVE : BTN_OUTLINE
					btn.setAttribute('aria-pressed', String(active))
					const translated = next.t(viewName)
					btn.textContent = translated || viewName
				}
			}

			const sync = (next: HeaderSlotContext) => {
				ctx = next
				todayBtn.textContent = next.t('today')
				newBtn.textContent = next.t('new')
				titleSpan.textContent = formatHeaderMonth(
					next.currentDate,
					next.timezone,
					next.locale
				)
				syncViews(next)
			}

			sync(initialProps)
			host.appendChild(root)

			return {
				update: sync,
				destroy: () => root.remove(),
			}
		},
	}
}

/** Framework-agnostic `slots.resource` renderer matching React's `createRenderResource`. */
export function createDomResourceSlot(
	resourceEvents: CalendarEvent[]
): SlotMount<ResourceSlotContext> {
	return {
		mount: (host, initialProps) => {
			const root = document.createElement('div')
			root.className = 'flex items-center justify-between p-2 h-full w-full'

			const infoCol = document.createElement('div')
			infoCol.className = 'flex flex-col'
			const titleEl = document.createElement('span')
			titleEl.className = 'font-semibold text-sm'
			const countEl = document.createElement('span')
			countEl.className = 'text-xs text-muted-foreground'
			infoCol.append(titleEl, countEl)

			const dotEl = document.createElement('div')
			dotEl.className = 'w-2 h-2 rounded-full'
			root.append(infoCol, dotEl)

			const sync = (next: ResourceSlotContext) => {
				const { resource } = next
				const { totalCount, recurringCount } = countResourceEvents(
					resourceEvents,
					resource.id
				)
				titleEl.textContent = resource.title
				titleEl.style.color = resource.color ?? ''
				dotEl.style.backgroundColor = resource.color ?? ''

				const noun = totalCount === 1 ? 'event' : 'events'
				const suffix =
					recurringCount > 0 ? ` (${recurringCount} recurring)` : ''
				countEl.textContent = `${totalCount} ${noun}${suffix}`
			}

			sync(initialProps)
			host.appendChild(root)

			return {
				update: sync,
				destroy: () => root.remove(),
			}
		},
	}
}

/** Framework-agnostic `slots.eventForm` renderer matching React's `CustomEventForm`. */
export function createDomEventFormSlot(): SlotMount<EventFormSlotContext> {
	return {
		mount: (host, initialProps) => {
			let ctx = initialProps
			let isOpen = false
			let lastEventId: string | number | undefined

			const overlay = document.createElement('div')
			overlay.className =
				'fixed inset-0 bg-black/50 flex items-center justify-center z-50'

			const dialog = document.createElement('div')
			dialog.setAttribute('role', 'dialog')
			dialog.setAttribute('aria-modal', 'true')
			dialog.className =
				'bg-background text-foreground border border-border rounded-lg p-6 w-full max-w-md shadow-lg'

			const heading = document.createElement('h3')
			heading.className = 'text-lg font-semibold mb-4 text-amber-500'
			heading.textContent = 'Custom Event Form'

			const note = document.createElement('p')
			note.className = 'text-xs text-muted-foreground mb-4'
			note.textContent = 'This is a custom form rendered via slots.eventForm'

			const form = document.createElement('form')
			form.className = 'space-y-4'

			const fieldWrap = document.createElement('div')
			const label = document.createElement('label')
			label.className = 'block text-sm font-medium mb-1'
			label.htmlFor = 'playground-event-form-title'
			label.textContent = 'Event Title'

			const input = document.createElement('input')
			input.id = 'playground-event-form-title'
			input.type = 'text'
			input.placeholder = 'Enter event title'
			input.className =
				'w-full px-3 py-2 border border-border rounded-md bg-background text-foreground'
			fieldWrap.append(label, input)

			const footer = document.createElement('div')
			footer.className = 'flex gap-2 justify-end'

			const deleteBtn = createHeaderButton(
				'Delete',
				`${BTN_BASE} bg-destructive text-white shadow-xs hover:bg-destructive/90`,
				() => {
					if (ctx.event?.id && ctx.onDelete) {
						ctx.onDelete(ctx.event.id)
						ctx.onClose()
					}
				}
			)
			const cancelBtn = createHeaderButton('Cancel', BTN_OUTLINE, () =>
				ctx.onClose()
			)
			const submitBtn = document.createElement('button')
			submitBtn.type = 'submit'
			submitBtn.className = BTN_ACTIVE

			footer.append(deleteBtn, cancelBtn, submitBtn)
			form.append(fieldWrap, footer)
			dialog.append(heading, note, form)
			overlay.appendChild(dialog)

			form.addEventListener('submit', (e) => {
				e.preventDefault()
				const title = input.value || 'New Event'
				const nowIso = toOffsetIso(now(ctx.timezone))
				if (ctx.event?.id) {
					ctx.onUpdate(ctx.event.id, {
						...ctx.event,
						title,
					})
				} else {
					ctx.onAdd({
						id: `event-${Date.now()}`,
						title,
						start: ctx.initialStart || nowIso,
						end: ctx.initialEnd || nowIso,
						allDay: ctx.initialAllDay,
						resourceId: ctx.initialResourceId,
					})
				}
				ctx.onClose()
			})

			const onKeyDown = (evt: KeyboardEvent) => {
				if (evt.key === 'Escape') {
					evt.stopPropagation()
					ctx.onClose()
				}
			}

			const detachKeyListener = () => {
				window.removeEventListener('keydown', onKeyDown, true)
			}

			const sync = (next: EventFormSlotContext) => {
				ctx = next
				if (!next.open) {
					if (isOpen) {
						isOpen = false
						lastEventId = undefined
						detachKeyListener()
						overlay.remove()
					}
					return
				}

				const nextEventId = next.event?.id
				if (!isOpen || nextEventId !== lastEventId) {
					input.value = next.event?.title ?? ''
					lastEventId = nextEventId
				}

				const showDelete = Boolean(next.event?.id && next.onDelete)
				deleteBtn.style.display = showDelete ? '' : 'none'
				submitBtn.textContent = next.event?.id ? 'Update' : 'Create'

				if (!isOpen) {
					isOpen = true
					host.appendChild(overlay)
					window.addEventListener('keydown', onKeyDown, true)
					input.focus()
				}
			}

			sync(initialProps)

			return {
				update: sync,
				destroy: () => {
					detachKeyListener()
					overlay.remove()
				},
			}
		},
	}
}

/** Framework-agnostic `slots.hour` mounter matching React's `CustomHourSlot`. */
export function createDomHourSlot(
	timezone: string
): SlotMount<HourSlotContext> {
	return {
		mount: (container, initialCtx) => {
			const render = (ctx: HourSlotContext) => {
				const parsed = parseDate(ctx.date, timezone)
				const hour24 = parsed?.hour ?? 0
				const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12
				const period = hour24 < 12 ? 'AM' : 'PM'

				const wrap = document.createElement('div')
				wrap.className = 'flex flex-col items-center leading-tight'
				const numSpan = document.createElement('span')
				numSpan.className = 'font-bold text-sm'
				numSpan.textContent = String(hour12)
				const periodSpan = document.createElement('span')
				periodSpan.className = 'text-[10px] opacity-60 uppercase font-medium'
				periodSpan.textContent = period

				wrap.append(numSpan, periodSpan)
				container.replaceChildren(wrap)
			}
			render(initialCtx)
			return {
				update: render,
				destroy: () => container.replaceChildren(),
			}
		},
	}
}

/** Framework-agnostic `slots.currentTimeIndicator` mounter matching React's indicator. */
export function createDomCurrentTimeIndicatorSlot(
	timezone: string,
	locale: string
): SlotMount<CurrentTimeIndicatorSlotContext> {
	return {
		mount: (container, initialCtx) => {
			const render = (ctx: CurrentTimeIndicatorSlotContext) => {
				const isPrimaryResource = !ctx.resource || ctx.resource.id === 'room-a'
				const showBadge = ctx.view === 'day' ? isPrimaryResource : true
				const parsed = parseDate(ctx.currentTime, timezone)
				const badgeLabel = parsed
					? formatDate(parsed, { hour: 'numeric', minute: '2-digit' }, locale)
					: ctx.currentTime

				const root = document.createElement('div')
				const isHorizontal = ctx.axis === 'horizontal'
				root.className = isHorizontal
					? 'relative h-full w-0.5 pointer-events-none flex flex-col items-center'
					: 'relative w-full h-0.5 pointer-events-none flex items-center'

				if (showBadge) {
					const badge = document.createElement('div')
					badge.className = isHorizontal
						? 'absolute top-0 left-1/2 -translate-x-1/2 bg-red-500 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded-b-md font-medium shadow-sm whitespace-nowrap z-10'
						: 'absolute left-0 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded-r-md font-medium shadow-sm whitespace-nowrap z-10'
					badge.textContent = badgeLabel
					root.appendChild(badge)
				}

				const line = document.createElement('div')
				line.className = isHorizontal
					? 'flex-1 w-0.5 bg-red-500'
					: 'flex-1 h-0.5 bg-red-500'
				root.appendChild(line)

				container.replaceChildren(root)
			}
			render(initialCtx)
			return {
				update: render,
				destroy: () => container.replaceChildren(),
			}
		},
	}
}

/** Disables Saturday/Sunday cells using Temporal so `slotProps.cellDisabled` is visibly demonstrated. */
export function createWeekendCellDisabled(
	timezone: string
): (cell: CellInfo) => boolean {
	return (cell) => {
		const parsed = parseDate(cell.start, timezone)
		if (!parsed) return false
		const weekday = getFields(parsed).dayOfWeek
		return weekday === 0 || weekday === 6
	}
}
