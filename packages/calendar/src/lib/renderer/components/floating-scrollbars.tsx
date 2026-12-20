/** @jsxImportSource preact */
import { useEffect, useRef, useState } from 'preact/hooks'

const MIN_THUMB_PX = 28
const TRACK_PAD_PX = 4
const CORNER_GAP_PX = 10
const HIDE_DELAY_MS = 700

interface AxisMetrics {
	trackLen: number
	thumbLen: number
	thumbPos: number
	maxScroll: number
}

interface ScrollbarLayout {
	top: number
	left: number
	vertical: AxisMetrics | null
	horizontal: AxisMetrics | null
}

interface DragState {
	axis: 'vertical' | 'horizontal'
	startPointer: number
	startScroll: number
	scrollRange: number
	travelRange: number
}

const EMPTY_LAYOUT: ScrollbarLayout = {
	top: 0,
	left: 0,
	vertical: null,
	horizontal: null,
}

const computeAxisMetrics = (
	viewportSize: number,
	contentSize: number,
	scrollOffset: number,
	hasSiblingAxis: boolean
): AxisMetrics | null => {
	if (contentSize <= viewportSize + 1) return null
	const cornerTrim = hasSiblingAxis ? CORNER_GAP_PX : 0
	const trackLen = Math.max(0, viewportSize - cornerTrim)
	const innerLen = Math.max(0, trackLen - TRACK_PAD_PX)
	if (innerLen <= 0) return null
	const ratio = viewportSize / contentSize
	const thumbLen = Math.min(innerLen, Math.max(MIN_THUMB_PX, innerLen * ratio))
	const maxScroll = Math.max(1, contentSize - viewportSize)
	const maxTravel = Math.max(0, innerLen - thumbLen)
	const progress = Math.min(1, Math.max(0, scrollOffset / maxScroll))
	return {
		trackLen,
		thumbLen: Math.round(thumbLen),
		thumbPos: Math.round(progress * maxTravel),
		maxScroll,
	}
}

const measureViewportLayout = (
	container: HTMLElement,
	viewport: HTMLElement
): ScrollbarLayout => {
	const cRect = container.getBoundingClientRect()
	const vRect = viewport.getBoundingClientRect()
	const hasV = viewport.scrollHeight > viewport.clientHeight + 1
	const hasH = viewport.scrollWidth > viewport.clientWidth + 1
	return {
		top: Math.max(0, Math.round(vRect.top - cRect.top)),
		left: Math.max(0, Math.round(vRect.left - cRect.left)),
		vertical: computeAxisMetrics(
			viewport.clientHeight,
			viewport.scrollHeight,
			viewport.scrollTop,
			hasH
		),
		horizontal: computeAxisMetrics(
			viewport.clientWidth,
			viewport.scrollWidth,
			viewport.scrollLeft,
			hasV
		),
	}
}

const applyThumbDrag = (
	viewport: HTMLElement,
	drag: DragState,
	pointerCoord: number
) => {
	if (drag.travelRange <= 0) return
	const delta = pointerCoord - drag.startPointer
	const nextScroll =
		drag.startScroll + (delta / drag.travelRange) * drag.scrollRange
	const clamped = Math.min(drag.scrollRange, Math.max(0, nextScroll))
	if (drag.axis === 'vertical') {
		viewport.scrollTop = clamped
		return
	}
	viewport.scrollLeft = clamped
}

const renderAxisTrack = ({
	axis,
	top,
	left,
	metrics,
	active,
	onPointerDown,
	onPointerMove,
	onPointerUp,
}: {
	axis: 'vertical' | 'horizontal'
	top: number
	left: number
	metrics: AxisMetrics | null
	active: boolean
	onPointerDown: (evt: PointerEvent) => void
	onPointerMove: (evt: PointerEvent) => void
	onPointerUp: (evt: PointerEvent) => void
}) => {
	if (!metrics) return null
	const isVertical = axis === 'vertical'
	let trackStyle: Record<string, string> = {
		left: `${left}px`,
		width: `${metrics.trackLen}px`,
	}
	let thumbStyle: Record<string, string> = {
		height: '100%',
		width: `${metrics.thumbLen}px`,
		transform: `translateX(${metrics.thumbPos}px)`,
	}
	if (isVertical) {
		trackStyle = { top: `${top}px`, height: `${metrics.trackLen}px` }
		thumbStyle = {
			width: '100%',
			height: `${metrics.thumbLen}px`,
			transform: `translateY(${metrics.thumbPos}px)`,
		}
	}

	return (
		<div
			aria-hidden="true"
			data-active={active ? 'true' : undefined}
			data-ilamy-part="floating-scrollbar"
			data-orientation={axis}
			style={trackStyle}
		>
			<div
				data-ilamy-part="floating-scrollbar-thumb"
				onPointerCancel={onPointerUp}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				style={thumbStyle}
			/>
		</div>
	)
}

interface FloatingScrollbarsProps {
	containerRef: { current: HTMLDivElement | null }
	watchKey: string
}

/**
 * Floating overlay scrollbar thumbs inside `[data-ilamy-slot="grid"]` matching
 * Radix ScrollArea styling with zero layout gutter across all calendar views.
 */
export const FloatingScrollbars = ({
	containerRef,
	watchKey,
}: FloatingScrollbarsProps) => {
	const [layout, setLayout] = useState<ScrollbarLayout>(EMPTY_LAYOUT)
	const [active, setActive] = useState(false)
	const dragRef = useRef<DragState | null>(null)
	const viewportRef = useRef<HTMLElement | null>(null)
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	useEffect(() => {
		void watchKey
		const container = containerRef.current
		const viewport = container?.querySelector<HTMLElement>(
			'[data-ilamy-slot="grid-scroll"]'
		)
		viewportRef.current = viewport ?? null
		if (!container || !viewport) {
			setLayout(EMPTY_LAYOUT)
			return
		}

		const update = () => setLayout(measureViewportLayout(container, viewport))
		const handleScroll = () => {
			update()
			setActive(true)
			if (timerRef.current !== null) clearTimeout(timerRef.current)
			timerRef.current = setTimeout(() => {
				if (!dragRef.current) setActive(false)
			}, HIDE_DELAY_MS)
		}

		update()
		viewport.addEventListener('scroll', handleScroll, { passive: true })

		const ro =
			typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
		ro?.observe(viewport)
		if (viewport.firstElementChild) {
			ro?.observe(viewport.firstElementChild)
		}

		return () => {
			viewport.removeEventListener('scroll', handleScroll)
			ro?.disconnect()
			if (timerRef.current !== null) {
				clearTimeout(timerRef.current)
				timerRef.current = null
			}
		}
	}, [containerRef, watchKey])

	const startDrag =
		(axis: 'vertical' | 'horizontal', metrics: AxisMetrics | null) =>
		(evt: PointerEvent) => {
			const viewport = viewportRef.current
			if (!viewport || !metrics) return
			evt.stopPropagation()
			evt.preventDefault()
			const thumb = evt.currentTarget as HTMLElement | null
			thumb?.setPointerCapture?.(evt.pointerId)
			const isVertical = axis === 'vertical'
			const innerLen = Math.max(0, metrics.trackLen - TRACK_PAD_PX)
			dragRef.current = {
				axis,
				startPointer: isVertical ? evt.clientY : evt.clientX,
				startScroll: isVertical ? viewport.scrollTop : viewport.scrollLeft,
				scrollRange: metrics.maxScroll,
				travelRange: Math.max(0, innerLen - metrics.thumbLen),
			}
			setActive(true)
		}

	const moveDrag = (evt: PointerEvent) => {
		const drag = dragRef.current
		const viewport = viewportRef.current
		if (!drag || !viewport) return
		evt.stopPropagation()
		applyThumbDrag(
			viewport,
			drag,
			drag.axis === 'vertical' ? evt.clientY : evt.clientX
		)
	}

	const endDrag = (evt: PointerEvent) => {
		if (!dragRef.current) return
		evt.stopPropagation()
		const thumb = evt.currentTarget as HTMLElement | null
		if (thumb?.hasPointerCapture?.(evt.pointerId)) {
			thumb.releasePointerCapture(evt.pointerId)
		}
		dragRef.current = null
		setActive(false)
	}

	return (
		<>
			{renderAxisTrack({
				axis: 'vertical',
				top: layout.top,
				left: layout.left,
				metrics: layout.vertical,
				active,
				onPointerDown: startDrag('vertical', layout.vertical),
				onPointerMove: moveDrag,
				onPointerUp: endDrag,
			})}
			{renderAxisTrack({
				axis: 'horizontal',
				top: layout.top,
				left: layout.left,
				metrics: layout.horizontal,
				active,
				onPointerDown: startDrag('horizontal', layout.horizontal),
				onPointerMove: moveDrag,
				onPointerUp: endDrag,
			})}
		</>
	)
}
