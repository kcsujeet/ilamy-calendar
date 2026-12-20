import {
	type CellInfo,
	type CurrentTimeIndicatorSlotContext,
	type EventFormSlotContext,
	formatDate,
	getFields,
	type HourSlotContext,
	now,
	parseDate,
	type SlotMount,
	toOffsetIso,
} from '@ilamy/calendar'

const BTN_BASE =
	'inline-flex items-center justify-center whitespace-nowrap rounded-md text-xs font-medium h-8 px-3 transition-colors cursor-pointer'
const BTN_OUTLINE = `${BTN_BASE} border border-input bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground`
const BTN_ACTIVE = `${BTN_BASE} bg-primary text-primary-foreground shadow-xs hover:bg-primary/90`

const createActionButton = (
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

			const deleteBtn = createActionButton(
				'Delete',
				`${BTN_BASE} bg-destructive text-white shadow-xs hover:bg-destructive/90`,
				() => {
					if (ctx.event?.id && ctx.onDelete) {
						ctx.onDelete(ctx.event.id)
						ctx.onClose()
					}
				}
			)
			const cancelBtn = createActionButton('Cancel', BTN_OUTLINE, () =>
				ctx.onClose()
			)
			const submitBtn = document.createElement('button')
			submitBtn.type = 'submit'
			submitBtn.className = BTN_ACTIVE

			footer.append(deleteBtn, cancelBtn, submitBtn)
			form.append(fieldWrap, footer)
			dialog.append(heading, note, form)
			overlay.appendChild(dialog)

			form.addEventListener('submit', (evt) => {
				evt.preventDefault()
				const title = input.value || 'New Event'
				const nowIso = toOffsetIso(now(ctx.timezone))
				if (ctx.event?.id) {
					ctx.onUpdate(ctx.event.id, { ...ctx.event, title })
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

			const closeOverlay = () => {
				if (!isOpen) return
				isOpen = false
				lastEventId = undefined
				detachKeyListener()
				overlay.remove()
			}

			const sync = (next: EventFormSlotContext) => {
				ctx = next
				if (!next.open) {
					closeOverlay()
					return
				}
				const nextEventId = next.event?.id
				if (!isOpen || nextEventId !== lastEventId) {
					input.value = next.event?.title ?? ''
					lastEventId = nextEventId
				}
				const hasEvent = Boolean(nextEventId)
				deleteBtn.style.display = hasEvent && next.onDelete ? '' : 'none'
				submitBtn.textContent = hasEvent ? 'Update' : 'Create'
				if (isOpen) return
				isOpen = true
				host.appendChild(overlay)
				window.addEventListener('keydown', onKeyDown, true)
				input.focus()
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
				let badgeLabel = ctx.currentTime
				if (parsed) {
					badgeLabel = formatDate(
						parsed,
						{ hour: 'numeric', minute: '2-digit' },
						locale
					)
				}

				const root = document.createElement('div')
				const isHorizontal = ctx.axis === 'horizontal'
				let rootClass =
					'relative w-full h-0.5 pointer-events-none flex items-center'
				if (isHorizontal) {
					rootClass =
						'relative h-full w-0.5 pointer-events-none flex flex-col items-center'
				}
				root.className = rootClass

				if (showBadge) {
					const badge = document.createElement('div')
					let badgeClass =
						'absolute left-0 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded-r-md font-medium shadow-sm whitespace-nowrap z-10'
					if (isHorizontal) {
						badgeClass =
							'absolute top-0 left-1/2 -translate-x-1/2 bg-red-500 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded-b-md font-medium shadow-sm whitespace-nowrap z-10'
					}
					badge.className = badgeClass
					badge.textContent = badgeLabel
					root.appendChild(badge)
				}

				const line = document.createElement('div')
				let lineClass = 'flex-1 h-0.5 bg-red-500'
				if (isHorizontal) lineClass = 'flex-1 w-0.5 bg-red-500'
				line.className = lineClass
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
