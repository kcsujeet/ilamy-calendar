import { computed, type Signal, signal } from '@angular/core'
import {
	type CalendarView,
	createCalendarController,
	type DomCalendarOptions,
	type HeadlessCalendarActions,
	type HeadlessCalendarController,
	type HeadlessCalendarOptions,
	type HeadlessCalendarState,
	type MountedCalendar,
	type PublicDateInput,
	pickControllerActions,
} from '../../../index'
import {
	buildReplacedOptionsPatch,
	DOM_CALENDAR_OPTION_KEYS,
	mountCalendar,
} from '../../../lib/renderer/index'

export interface AngularIlamyCalendarHandle extends HeadlessCalendarActions {
	readonly state: Signal<HeadlessCalendarState>
	readonly currentDate: Signal<HeadlessCalendarState['currentDate']>
	readonly view: Signal<HeadlessCalendarState['view']>
	readonly events: Signal<HeadlessCalendarState['events']>
	readonly resources: Signal<HeadlessCalendarState['resources']>
	readonly visibleRange: Signal<HeadlessCalendarState['visibleRange']>
	readonly controller: HeadlessCalendarController
	destroy: () => void
}

/**
 * Angular 22 native Signals store wrapping `@ilamy/core`'s headless calendar controller.
 * Works seamlessly in zoneless Angular 22 standalone components and services.
 */
export const createAngularCalendar = (
	options: HeadlessCalendarOptions = {}
): AngularIlamyCalendarHandle => {
	const controller = createCalendarController(options)
	const state = signal<HeadlessCalendarState>(controller.getState())
	const unsubscribe = controller.subscribe(() => {
		state.set(controller.getState())
	})

	return {
		...pickControllerActions(controller),
		state: state.asReadonly(),
		currentDate: computed(() => state().currentDate),
		view: computed(() => state().view),
		events: computed(() => state().events),
		resources: computed(() => state().resources),
		visibleRange: computed(() => state().visibleRange),
		controller,
		destroy: unsubscribe,
	}
}

/** Direct imperative mount helper for Angular `ElementRef` / `afterRenderEffect`. */
export const mountAngularCalendar = (
	container: HTMLElement,
	options: DomCalendarOptions = {}
): MountedCalendar => {
	container.dataset.ilamyFramework = 'angular'
	return mountCalendar(container, options)
}

type IlamyCalendarElementConstructor = new () => HTMLElement &
	Partial<Omit<DomCalendarOptions, 'className'>>

const HtmlElementBase: IlamyCalendarElementConstructor =
	typeof HTMLElement === 'undefined'
		? (class {} as IlamyCalendarElementConstructor)
		: (HTMLElement as unknown as IlamyCalendarElementConstructor)

/**
 * Standards-based `<ilamy-calendar>` Custom Element tailored for Angular 22
 * standalone components (`schemas: [CUSTOM_ELEMENTS_SCHEMA]`):
 *
 * Bind properties directly (`[events]`, `[timezone]`, `[theme]`, `[unstyled]`,
 * `[slotProps]`, `[disableNonBusinessHours]`, etc.) and listen to typed
 * CustomEvents (`(eventsChange)`, `(eventUpdate)`, `(viewChange)`, `(dateChange)`).
 */
const TRACKED_DOM_EVENTS = new Set(['eventClick', 'cellClick', 'rangeSelect'])

export class IlamyCalendarElement extends HtmlElementBase {
	private calendarOptions: DomCalendarOptions = {}
	private lastBridgedOptions?: DomCalendarOptions
	private mounted?: MountedCalendar
	private domListeners = new Map<
		string,
		Set<EventListenerOrEventListenerObject>
	>()

	readOption<K extends keyof DomCalendarOptions>(
		key: K
	): DomCalendarOptions[K] {
		return this.calendarOptions[key]
	}

	writeOption<K extends keyof DomCalendarOptions>(
		key: K,
		value: DomCalendarOptions[K]
	): void {
		const next = { ...this.calendarOptions }
		if (value === undefined) {
			delete next[key]
		} else {
			next[key] = value
		}
		this.calendarOptions = next
		this.syncMounted()
	}

	private hasDomListener(name: string): boolean {
		return (this.domListeners.get(name)?.size ?? 0) > 0
	}

	// fallow-ignore-next-line unused-class-member
	override addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | AddEventListenerOptions
	): void {
		if (typeof super.addEventListener === 'function' && listener) {
			super.addEventListener(type, listener, options)
		}
		if (listener && TRACKED_DOM_EVENTS.has(type)) {
			const listeners = this.domListeners.get(type) ?? new Set()
			const wasEmpty = listeners.size === 0
			listeners.add(listener)
			this.domListeners.set(type, listeners)
			if (wasEmpty) this.syncMounted()
		}
	}

	// fallow-ignore-next-line unused-class-member
	override removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | EventListenerOptions
	): void {
		if (typeof super.removeEventListener === 'function' && listener) {
			super.removeEventListener(type, listener, options)
		}
		if (listener && TRACKED_DOM_EVENTS.has(type)) {
			const listeners = this.domListeners.get(type)
			if (listeners?.delete(listener) && listeners.size === 0) {
				this.syncMounted()
			}
		}
	}

	// fallow-ignore-next-line unused-class-member
	connectedCallback(): void {
		this.style.display = 'block'
		this.style.width = '100%'
		this.style.height = '100%'
		this.dataset.ilamyFramework = 'angular'
		if (!this.mounted) {
			const initial = this.buildBridgedOptions()
			this.lastBridgedOptions = initial
			this.mounted = mountCalendar(this, initial)
		}
	}

	// fallow-ignore-next-line unused-class-member
	disconnectedCallback(): void {
		this.mounted?.destroy()
		this.mounted = undefined
		this.lastBridgedOptions = undefined
	}

	// fallow-ignore-next-line unused-class-member
	nextPeriod(): void {
		this.mounted?.controller.nextPeriod()
	}

	// fallow-ignore-next-line unused-class-member
	prevPeriod(): void {
		this.mounted?.controller.prevPeriod()
	}

	// fallow-ignore-next-line unused-class-member
	today(): void {
		this.mounted?.controller.today()
	}

	// fallow-ignore-next-line unused-class-member
	setView(view: CalendarView, date?: PublicDateInput): void {
		this.mounted?.controller.setView(view, date)
	}

	// fallow-ignore-next-line unused-class-member
	selectDate(date: PublicDateInput): void {
		this.mounted?.controller.selectDate(date)
	}

	// fallow-ignore-next-line unused-class-member
	scrollToTime(time: string): void {
		this.mounted?.scrollToTime(time)
	}

	// fallow-ignore-next-line unused-class-member
	refetchEvents(): void {
		this.mounted?.refetchEvents()
	}

	// fallow-ignore-next-line unused-class-member
	refetchResources(): void {
		this.mounted?.refetchResources()
	}

	// fallow-ignore-next-line unused-class-member
	getController(): HeadlessCalendarController | undefined {
		return this.mounted?.controller
	}

	private syncMounted(): void {
		if (!this.mounted) return
		const next = this.buildBridgedOptions()
		const patch = this.lastBridgedOptions
			? buildReplacedOptionsPatch(Object.keys(this.lastBridgedOptions), next)
			: next
		this.lastBridgedOptions = next
		this.mounted.update(patch)
	}

	private buildBridgedOptions(): DomCalendarOptions {
		const opts = this.calendarOptions
		const emit = (name: string, detail: unknown) => {
			this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))
		}
		const bridged: DomCalendarOptions = {
			...opts,
			onEventAdd: (ev) => {
				opts.onEventAdd?.(ev)
				emit('eventAdd', ev)
			},
			onEventUpdate: (ev) => {
				opts.onEventUpdate?.(ev)
				emit('eventUpdate', ev)
			},
			onEventDelete: (ev) => {
				opts.onEventDelete?.(ev)
				emit('eventDelete', ev)
			},
			onEventsChange: (change) => {
				opts.onEventsChange?.(change)
				emit('eventsChange', change)
			},
			onViewChange: (view) => {
				opts.onViewChange?.(view)
				emit('viewChange', view)
			},
			onDateChange: (date, range) => {
				opts.onDateChange?.(date, range)
				emit('dateChange', { date, range })
			},
		}
		if (opts.onEventClick || this.hasDomListener('eventClick')) {
			bridged.onEventClick = (ev) => {
				opts.onEventClick?.(ev)
				emit('eventClick', ev)
			}
		}
		if (opts.onCellClick || this.hasDomListener('cellClick')) {
			bridged.onCellClick = (cell) => {
				opts.onCellClick?.(cell)
				emit('cellClick', cell)
			}
		}
		if (opts.onRangeSelect || this.hasDomListener('rangeSelect')) {
			bridged.onRangeSelect = (range, openEventForm) => {
				opts.onRangeSelect?.(range, openEventForm)
				emit('rangeSelect', range)
			}
		}
		return bridged
	}
}

const defineDomOptionDescriptors = (): void => {
	const descriptors: PropertyDescriptorMap = {}
	for (const key of DOM_CALENDAR_OPTION_KEYS) {
		if (key === 'className') {
			descriptors[key] = {
				configurable: true,
				enumerable: true,
				get(this: IlamyCalendarElement): string {
					return this.readOption('className') ?? ''
				},
				set(this: IlamyCalendarElement, value: string) {
					this.writeOption('className', value || undefined)
				},
			}
			continue
		}
		descriptors[key] = {
			configurable: true,
			enumerable: true,
			get(this: IlamyCalendarElement) {
				return this.readOption(key)
			},
			set(this: IlamyCalendarElement, value: DomCalendarOptions[typeof key]) {
				this.writeOption(key, value)
			},
		}
	}
	Object.defineProperties(IlamyCalendarElement.prototype, descriptors)
}

defineDomOptionDescriptors()

/**
 * Registers the `<ilamy-calendar>` Custom Element (idempotent — safe to call
 * in Angular module/bootstrap code or SSR environments).
 */
export const registerIlamyCalendarElement = (
	tagName = 'ilamy-calendar'
): typeof IlamyCalendarElement => {
	if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
		customElements.define(tagName, IlamyCalendarElement)
	}
	return IlamyCalendarElement
}
