import type { CalendarOwnerState, EventSegment } from '@/'
import type {
	DomCalendarEvent,
	DomCalendarOptions,
} from '@/lib/renderer/types/renderer.types'
import type { ResolvedEventSurface } from '@/lib/renderer/types/renderer-ui.types'
import { resolveEventBarSurface } from '@/lib/renderer/utils/event-color.utils'
import { rendererKeys } from '@/lib/renderer/constants/renderer.constants'
import {
	buildSlotProps,
	joinClassNames,
	mergeStyles,
	resolveSlotStyle,
} from '@/lib/renderer/utils/slot-props.utils'

const SLOT_COLOR_KEYS = ['backgroundColor', 'color'] as const

const clearOverriddenSlotColors = (
	slotStyle: Record<string, string | number | undefined> | undefined,
	surfaceStyle: Record<string, string | number | undefined> | undefined,
	hasEventColor: boolean
) => {
	if (!hasEventColor || !slotStyle) return slotStyle
	const next = { ...slotStyle }
	let changed = false
	for (const key of SLOT_COLOR_KEYS) {
		if (next[key] && !surfaceStyle?.[key]) {
			next[key] = undefined
			changed = true
		}
	}
	return changed ? next : slotStyle
}

export const computeBarSlotProps = (
	event: DomCalendarEvent,
	options: DomCalendarOptions,
	ownerState: CalendarOwnerState,
	extraStyle?: Record<string, string | number | undefined>
): {
	surface: ResolvedEventSurface
	className: string | undefined
	style: Record<string, string | number | undefined> | undefined
} => {
	const resolvedSlotBar = resolveSlotStyle(
		options.slotProps,
		'eventBar',
		ownerState
	)
	const hasSlotBg = Boolean(resolvedSlotBar?.style?.backgroundColor)
	const surface = resolveEventBarSurface(
		event,
		Boolean(options.unstyled),
		hasSlotBg
	)
	const barSlot = buildSlotProps(
		options.slotProps,
		'eventBar',
		ownerState,
		surface.className,
		mergeStyles(surface.style, extraStyle)
	)
	const style = clearOverriddenSlotColors(
		barSlot.style,
		surface.style,
		Boolean(event.backgroundColor || event.color)
	)
	return { surface, className: joinClassNames(barSlot.className), style }
}

const createBarKeyHandlers = (openFromKeyboard: () => void) => ({
	onKeyDown: (evt: KeyboardEvent) => {
		if (evt.key === 'Enter') {
			evt.preventDefault()
			openFromKeyboard()
		} else if (evt.key === ' ') {
			evt.preventDefault()
		}
	},
	onKeyUp: (evt: KeyboardEvent) => {
		if (evt.key === ' ') openFromKeyboard()
	},
})

const buildTruncationAttrs = (
	axis: 'horizontal' | 'vertical',
	segmentValue: EventSegment
) => {
	const isHorizontal = axis === 'horizontal'
	return {
		'data-truncated-end':
			isHorizontal && !segmentValue.isEnd ? 'true' : undefined,
		'data-truncated-start':
			isHorizontal && !segmentValue.isStart ? 'true' : undefined,
	}
}

const PREVIEW_BAR_STYLES = {
	pointerEvents: 'none',
	boxShadow:
		'0 8px 20px rgb(0 0 0 / 0.14), inset 0 0 0 1.5px color-mix(in srgb, var(--ilamy-muted-foreground, #71717a) 60%, transparent)',
	border: '1.5px solid var(--ilamy-background, #ffffff)',
} as const

const resolveBarInteractionProps = (
	staticPill: boolean,
	isPreview: boolean,
	hasInteraction: boolean,
	openFromKeyboard: () => void
) => {
	if (isPreview) return {}
	const shouldHandleClick = staticPill || !hasInteraction
	let onClick: ((evt: MouseEvent) => void) | undefined
	if (shouldHandleClick) {
		onClick = (evt: MouseEvent) => {
			evt.stopPropagation()
			openFromKeyboard()
		}
	}
	return {
		onClick,
		...createBarKeyHandlers(openFromKeyboard),
		role: 'button' as const,
		tabIndex: 0,
	}
}

const buildInteractiveAttrs = ({
	event,
	staticPill,
	isPreview,
	segStart,
	segEnd,
	draggable,
}: {
	event: DomCalendarEvent
	staticPill: boolean
	isPreview: boolean
	segStart?: string
	segEnd?: string
	draggable: boolean
}) => {
	const interactive = !staticPill && !isPreview
	let testId: string | undefined
	if (!isPreview) testId = rendererKeys.testId.eventBar(event.id, staticPill)
	return {
		'data-draggable': String(interactive && draggable),
		'data-event-id': interactive ? String(event.id) : undefined,
		'data-ilamy-part': isPreview ? 'event-drag-preview' : 'event-bar',
		'data-seg-end': interactive ? segEnd : undefined,
		'data-seg-start': interactive ? segStart : undefined,
		'data-testid': testId,
	}
}

export const buildEventBarDivProps = ({
	event,
	axis,
	segStart,
	segEnd,
	compact,
	staticPill,
	isPreview,
	hasInteraction,
	draggable,
	segmentValue,
	surface,
	className,
	barStyle,
	dataLeft,
	dataWidth,
	openFromKeyboard,
}: {
	event: DomCalendarEvent
	axis: 'horizontal' | 'vertical'
	segStart?: string
	segEnd?: string
	compact: boolean
	staticPill: boolean
	isPreview: boolean
	hasInteraction: boolean
	draggable: boolean
	segmentValue: EventSegment
	surface: ResolvedEventSurface
	className: string | undefined
	barStyle: Record<string, string | number | undefined> | undefined
	dataLeft?: number
	dataWidth?: number
	openFromKeyboard: () => void
}) => {
	const strAttr = (value: number | undefined) =>
		value === undefined ? undefined : String(value)
	let previewTestId: { 'data-testid': string } | undefined
	if (isPreview) {
		previewTestId = { 'data-testid': rendererKeys.testId.dragPreview(axis) }
	}
	return {
		className,
		'data-compact': compact ? 'true' : undefined,
		'data-custom-color': surface.hasCustomColor ? 'true' : undefined,
		'data-drag-axis': axis,
		'data-ilamy-slot': 'event-bar',
		'data-left': strAttr(dataLeft),
		'data-width': strAttr(dataWidth),
		...buildInteractiveAttrs({
			event,
			staticPill,
			isPreview,
			segStart,
			segEnd,
			draggable,
		}),
		...previewTestId,
		...buildTruncationAttrs(axis, segmentValue),
		...resolveBarInteractionProps(
			staticPill,
			isPreview,
			hasInteraction,
			openFromKeyboard
		),
		style: isPreview ? mergeStyles(barStyle, PREVIEW_BAR_STYLES) : barStyle,
		title: event.title,
	}
}
