/** @jsxImportSource preact */
import { useLayoutEffect, useRef } from 'preact/hooks'
import type { SlotMount, SlotMountHandle } from '../../../index'

interface SlotHostProps<P> {
	slot: SlotMount<P>
	slotKey: string
	context: P
}

/**
 * Renders a stable DOM host for one region slot so external framework trees
 * mount once and update in place without losing state or focus.
 */
export const SlotHost = <P,>({ slot, slotKey, context }: SlotHostProps<P>) => {
	const hostRef = useRef<HTMLDivElement>(null)
	const handleRef = useRef<SlotMountHandle<P> | null>(null)
	const mountedSlotRef = useRef<SlotMount<P> | null>(null)

	useLayoutEffect(() => {
		const host = hostRef.current
		if (!host) return
		if (mountedSlotRef.current === slot && handleRef.current) {
			handleRef.current.update(context)
			return
		}
		handleRef.current?.destroy()
		mountedSlotRef.current = slot
		handleRef.current = slot.mount(host, context)
	}, [slot, context])

	useLayoutEffect(
		() => () => {
			handleRef.current?.destroy()
			handleRef.current = null
			mountedSlotRef.current = null
		},
		[]
	)

	return (
		<div
			data-ilamy-slot-host={slotKey}
			ref={hostRef}
			style={{ display: 'contents' }}
		/>
	)
}
