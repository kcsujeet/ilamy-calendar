import { describe, expect, it } from 'bun:test'
import type { CalendarEvent } from '@ilamy/calendar'
import { interactionPlugin } from './interaction-plugin'

const makeEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
	id: 'ev-1',
	title: 'Standup',
	start: '2026-11-19T09:00:00Z',
	end: '2026-11-19T10:00:00Z',
	...overrides,
})

describe('interactionPlugin', () => {
	it('defaults to draggableEvents=true, resizableEvents=end, dragToCreate=false', () => {
		const plugin = interactionPlugin()
		expect(plugin.name).toBe('interaction')
		expect(plugin.interaction?.getOptions()).toEqual({
			draggableEvents: true,
			resizableEvents: 'end',
			dragToCreate: false,
			snapDuration: undefined,
		})
		const ev = makeEvent()
		expect(plugin.interaction?.canDragEvent(ev)).toBe(true)
		expect(plugin.interaction?.getResizeEdges(ev)).toEqual({
			start: false,
			end: true,
		})
	})

	it('enforces all four resizableEvents modes and per-event overrides', () => {
		const ev = makeEvent()
		expect(
			interactionPlugin({
				resizableEvents: 'none',
			}).interaction?.getResizeEdges(ev)
		).toEqual({ start: false, end: false })
		expect(
			interactionPlugin({
				resizableEvents: 'start',
			}).interaction?.getResizeEdges(ev)
		).toEqual({ start: true, end: false })
		expect(
			interactionPlugin({ resizableEvents: 'end' }).interaction?.getResizeEdges(
				ev
			)
		).toEqual({ start: false, end: true })
		expect(
			interactionPlugin({
				resizableEvents: 'both',
			}).interaction?.getResizeEdges(ev)
		).toEqual({ start: true, end: true })

		const locked = makeEvent({ editable: false })
		const both = interactionPlugin({ resizableEvents: 'both' })
		expect(both.interaction?.canDragEvent(locked)).toBe(false)
		expect(both.interaction?.getResizeEdges(locked)).toEqual({
			start: false,
			end: false,
		})

		const moveOnly = makeEvent({ durationEditable: false })
		expect(both.interaction?.canDragEvent(moveOnly)).toBe(true)
		expect(both.interaction?.getResizeEdges(moveOnly)).toEqual({
			start: false,
			end: false,
		})

		const startAllowedOnLockedDrag = interactionPlugin({
			draggableEvents: false,
			resizableEvents: 'none',
		})
		expect(
			startAllowedOnLockedDrag.interaction?.canDragEvent(
				makeEvent({ startEditable: true })
			)
		).toBe(true)
		expect(
			startAllowedOnLockedDrag.interaction?.getResizeEdges(
				makeEvent({ durationEditable: true })
			)
		).toEqual({ start: false, end: true })
	})

	it('forwards dragToCreate and snapDuration options', () => {
		const plugin = interactionPlugin({
			draggableEvents: false,
			resizableEvents: 'start',
			dragToCreate: true,
			snapDuration: 15,
		})
		expect(plugin.interaction?.snapDuration).toBe(15)
		expect(plugin.interaction?.getOptions()).toEqual({
			draggableEvents: false,
			resizableEvents: 'start',
			dragToCreate: true,
			snapDuration: 15,
		})
	})
})
