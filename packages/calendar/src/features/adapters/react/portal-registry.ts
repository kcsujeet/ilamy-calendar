/** @jsxImportSource react */
import { type ComponentType, createElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { CalendarSlots, SlotMount, SlotName } from '../../../index'
import type { ReactCalendarSlots } from './types'

export type PortalKind = SlotName

export interface PortalEntry {
	id: string
	kind: PortalKind
	host: HTMLElement
	context: unknown
}

export interface PortalRegistry {
	subscribe: (listener: () => void) => () => void
	getSnapshot: () => readonly PortalEntry[]
	getServerSnapshot: () => readonly PortalEntry[]
	upsert: (entry: PortalEntry) => void
	updateProps: (id: string, context: unknown) => void
	remove: (id: string) => void
	clear: () => void
}

const EMPTY_PORTALS: readonly PortalEntry[] = []

export const createPortalRegistry = (): PortalRegistry => {
	const entries = new Map<string, PortalEntry>()
	const listeners = new Set<() => void>()
	let snapshot: readonly PortalEntry[] = EMPTY_PORTALS

	const notify = () => {
		snapshot = Array.from(entries.values())
		for (const listener of listeners) {
			listener()
		}
	}

	return {
		subscribe: (listener) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
		getSnapshot: () => snapshot,
		getServerSnapshot: () => EMPTY_PORTALS,
		upsert: (entry) => {
			entries.set(entry.id, entry)
			notify()
		},
		updateProps: (id, context) => {
			const existing = entries.get(id)
			if (!existing) return
			entries.set(id, { ...existing, context })
			notify()
		},
		remove: (id) => {
			if (!entries.delete(id)) return
			notify()
		},
		clear: () => {
			if (entries.size === 0) return
			entries.clear()
			notify()
		},
	}
}

const SLOT_NAMES: readonly SlotName[] = [
	'header',
	'event',
	'resource',
	'eventForm',
	'moreEventsDialog',
	'recurrenceScopeDialog',
	'hour',
	'currentTimeIndicator',
]

export type SlotMountCache = Partial<{
	[K in PortalKind]: SlotMount<never>
}>

const getOrCreateSlotMount = <K extends PortalKind>(
	cache: SlotMountCache,
	registry: PortalRegistry,
	counter: { current: number },
	kind: K
): SlotMount<unknown> => {
	if (!cache[kind]) {
		cache[kind] = {
			mount: (host: HTMLElement, props: unknown) => {
				counter.current += 1
				const id = `${kind}-${counter.current}`
				registry.upsert({ id, kind, host, context: props })
				return {
					update: (nextProps: unknown) => registry.updateProps(id, nextProps),
					destroy: () => registry.remove(id),
				}
			},
		} as SlotMount<never>
	}
	return cache[kind] as SlotMount<unknown>
}

/**
 * Resolves stable `SlotMount` objects for declarative React region `slots`.
 */
export const resolveReactCalendarSlots = ({
	slots,
	cache,
	registry,
	counter,
}: {
	slots: ReactCalendarSlots | undefined
	cache: SlotMountCache
	registry: PortalRegistry
	counter: { current: number }
}): CalendarSlots => {
	const mapped: CalendarSlots = {}
	for (const name of SLOT_NAMES) {
		if (!slots?.[name]) continue
		Object.assign(mapped, {
			[name]: getOrCreateSlotMount(cache, registry, counter, name),
		})
	}
	return mapped
}

/**
 * Invokes function components/inline arrows directly inside one stable React fiber
 * so changing inline arrows never unmount children or drop input focus, while class
 * components and `memo`/`forwardRef` exotic objects fall back to `createElement`.
 */
const StableSlotBridge = ({
	slotComponent,
	context,
}: {
	slotComponent: ComponentType<Record<string, unknown>>
	context: unknown
}): ReactNode => {
	const isClass =
		typeof slotComponent === 'function' &&
		Boolean(slotComponent.prototype?.isReactComponent)
	if (typeof slotComponent === 'function' && !isClass) {
		return (slotComponent as (props: Record<string, unknown>) => ReactNode)(
			context as Record<string, unknown>
		)
	}
	return createElement(slotComponent, context as Record<string, unknown>)
}

/** Renders one registered portal entry purely from current React `slots` props. */
export const renderPortalEntry = (
	entry: PortalEntry,
	slots: ReactCalendarSlots | undefined
): ReactNode => {
	const slotName = entry.kind
	const SlotComponent = slots?.[slotName] as
		ComponentType<Record<string, unknown>> | undefined
	if (!SlotComponent) return null
	const componentName =
		(SlotComponent as { displayName?: string; name?: string }).displayName ||
		SlotComponent.name
	const slotTypeKey =
		componentName && componentName !== slotName
			? `${entry.id}:${componentName}`
			: entry.id
	return createPortal(
		createElement(StableSlotBridge, {
			context: entry.context,
			key: slotTypeKey,
			slotComponent: SlotComponent,
		}),
		entry.host,
		entry.id
	)
}
