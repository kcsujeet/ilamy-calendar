import type { RefObject } from 'preact'
import { useLayoutEffect } from 'preact/hooks'

/** Closes an open header menu on Escape key or pointer press outside `containerRef`. */
export const useMenuDismiss = (
	open: boolean,
	containerRef: RefObject<HTMLElement | null>,
	onClose: () => void
) => {
	useLayoutEffect(() => {
		if (!open) return
		const handleKey = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.preventDefault()
				evt.stopPropagation()
				onClose()
			}
		}
		const handlePointer = (evt: PointerEvent) => {
			const target = evt.target as Node | null
			if (target && !containerRef.current?.contains(target)) {
				onClose()
			}
		}
		document.addEventListener('keydown', handleKey, true)
		document.addEventListener('pointerdown', handlePointer, true)
		return () => {
			document.removeEventListener('keydown', handleKey, true)
			document.removeEventListener('pointerdown', handlePointer, true)
		}
	}, [open, containerRef, onClose])
}
