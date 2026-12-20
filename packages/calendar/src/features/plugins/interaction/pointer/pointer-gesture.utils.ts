import { computeEdgeScroll } from '../rect.utils'
import type { PointerPoint } from '@/features/plugins/interaction/interaction.types'

const EDGE_SCROLL_PX = 24
const EDGE_SCROLL_SPEED_PX = 5

export const lockTextSelection = () => {
	document.body.style.setProperty('user-select', 'none')
	document.body.style.setProperty('-webkit-user-select', 'none')
}

export const unlockTextSelection = () => {
	document.body.style.removeProperty('user-select')
	document.body.style.removeProperty('-webkit-user-select')
}

export const computeStepDelta = (
	axis: 'x' | 'y' | 'both',
	container: HTMLElement,
	point: PointerPoint
) =>
	computeEdgeScroll(point, container.getBoundingClientRect(), {
		edge: EDGE_SCROLL_PX,
		speed: EDGE_SCROLL_SPEED_PX,
		axis,
	})

export const createClickSuppressor = () => {
	let clickSuppressTimer: ReturnType<typeof setTimeout> | null = null

	const scheduleClickDisarm = () => {
		clickSuppressTimer = setTimeout(disarm, 0)
	}

	const suppressClickOnce = (event: MouseEvent) => {
		event.stopImmediatePropagation()
		event.preventDefault()
		disarm()
	}

	const disarm = () => {
		if (clickSuppressTimer !== null) {
			clearTimeout(clickSuppressTimer)
			clickSuppressTimer = null
		}
		window.removeEventListener('pointerup', scheduleClickDisarm, {
			capture: true,
		})
		window.removeEventListener('click', suppressClickOnce, { capture: true })
	}

	const arm = (deferUntilPointerUp = false) => {
		disarm()
		window.addEventListener('click', suppressClickOnce, { capture: true })
		if (deferUntilPointerUp) {
			window.addEventListener('pointerup', scheduleClickDisarm, {
				capture: true,
				once: true,
			})
			return
		}
		scheduleClickDisarm()
	}

	return { arm, disarm }
}
