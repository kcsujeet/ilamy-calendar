import {
	type CalendarEvent,
	type EventSlotContext,
	formatDate,
	type HeaderSlotContext,
	parseDate,
	type ResourceSlotContext,
	type SlotMount,
} from '@ilamy/calendar'
import { countResourceEvents } from '@/utils/calendar-data.utils'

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
					if (next.event.allDay) {
						timeEl.textContent = allDayLabel
					} else {
						timeEl.textContent = formatTimeRangeLabel(
							next.event.start,
							next.event.end,
							next.timezone
						)
					}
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
