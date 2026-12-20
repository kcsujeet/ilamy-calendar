/** @jsxImportSource preact */
import type { RefObject } from 'preact'
import { useLayoutEffect, useRef } from 'preact/hooks'
import {
	applyInitialScrollIfNeeded,
	applyScrollRequestIfNew,
} from '@/utils/scroll-to-time-dom.utils'
import type {
	ScrollRequest,
	ScrollToTimeAxis,
} from '@/utils/calendar-utils.types'

interface UseScrollToTimeOptions {
	viewportRef: RefObject<HTMLElement | null>
	scrollTime?: string
	scrollToNow?: boolean
	scrollRequest?: ScrollRequest
	enabled: boolean
	scrollKey: string
	axis?: ScrollToTimeAxis
}

export const useScrollToTime = (opts: UseScrollToTimeOptions): void => {
	const axis = opts.axis ?? 'vertical'
	const scrollToNow = Boolean(opts.scrollToNow)
	const lastScrolledKeyRef = useRef<string | null>(null)
	const lastRequestRef = useRef(opts.scrollRequest)

	useLayoutEffect(() => {
		applyInitialScrollIfNeeded({
			viewport: opts.viewportRef.current,
			lastScrolledKeyRef,
			scrollKey: opts.scrollKey,
			scrollTime: opts.scrollTime,
			scrollToNow,
			axis,
			enabled: opts.enabled,
		})
	}, [
		opts.enabled,
		opts.scrollTime,
		scrollToNow,
		opts.scrollKey,
		opts.viewportRef,
		axis,
	])

	useLayoutEffect(() => {
		applyScrollRequestIfNew({
			viewport: opts.viewportRef.current,
			lastRequestRef,
			scrollRequest: opts.scrollRequest,
			axis,
			enabled: opts.enabled,
		})
	}, [opts.enabled, opts.scrollRequest, opts.viewportRef, axis])
}
