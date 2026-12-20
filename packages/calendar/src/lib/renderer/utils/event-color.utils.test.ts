import { describe, expect, it } from 'bun:test'
import { resolveEventBarSurface } from './event-color.utils'

const mkEvent = (overrides: { backgroundColor?: string; color?: string }) => ({
	id: 'evt-1',
	title: 'Sample',
	start: '2026-11-18T10:00:00.000Z',
	end: '2026-11-18T11:00:00.000Z',
	...overrides,
})

describe('resolveEventBarSurface', () => {
	it('pairs dark Tailwind background classes without an explicit text color with #ffffff', () => {
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-rose-600' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-rose-600',
			style: { color: '#ffffff' },
			hasCustomColor: true,
		})
	})

	it('pairs light Tailwind background classes without an explicit text color with #000000', () => {
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-amber-100' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-amber-100',
			style: { color: '#000000' },
			hasCustomColor: true,
		})
	})

	it('respects explicit Tailwind text classes and embedded text-* tokens', () => {
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-rose-600', color: 'text-amber-200' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-rose-600 text-amber-200',
			style: undefined,
			hasCustomColor: true,
		})

		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-rose-600 text-rose-50' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-rose-600 text-rose-50',
			style: undefined,
			hasCustomColor: true,
		})
	})

	it('pairs dark text-only CSS hex colors with a light #f8fafc fallback fill and light hex colors with #2563eb', () => {
		expect(
			resolveEventBarSurface(mkEvent({ color: '#7c3aed' }), true, false)
		).toEqual({
			className: undefined,
			style: { backgroundColor: '#f8fafc', color: '#7c3aed' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(mkEvent({ color: '#ffffff' }), true, false)
		).toEqual({
			className: undefined,
			style: { backgroundColor: '#2563eb', color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(mkEvent({ color: '#fef08a' }), false, false)
		).toEqual({
			className: undefined,
			style: { backgroundColor: '#2563eb', color: '#fef08a' },
			hasCustomColor: true,
		})
	})

	it('pairs Tailwind 400/500 and arbitrary bg-* classes with #ffffff while keeping 50-300 as #000000', () => {
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-blue-500' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-blue-500',
			style: { color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-emerald-400' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-emerald-400',
			style: { color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-brand' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-brand',
			style: { color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'bg-sky-300' }),
				false,
				false
			)
		).toEqual({
			className: 'bg-sky-300',
			style: { color: '#000000' },
			hasCustomColor: true,
		})
	})

	it('detects variant-prefixed Tailwind tokens (dark:bg-*, hover:*) and pairs readable text', () => {
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'dark:bg-blue-900' }),
				false,
				false
			)
		).toEqual({
			className: 'dark:bg-blue-900',
			style: { color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(
				mkEvent({
					backgroundColor: 'bg-blue-100 dark:bg-blue-900',
					color: 'hover:text-white',
				}),
				false,
				false
			)
		).toEqual({
			className: 'bg-blue-100 dark:bg-blue-900 hover:text-white',
			style: undefined,
			hasCustomColor: true,
		})
	})

	it('keeps #2563eb fallback background when only a Tailwind text-* color is passed', () => {
		expect(
			resolveEventBarSurface(mkEvent({ color: 'text-amber-200' }), false, false)
		).toEqual({
			className: 'text-amber-200',
			style: { backgroundColor: '#2563eb' },
			hasCustomColor: true,
		})
	})

	it('defaults non-hex CSS backgroundColor without explicit color to #ffffff while computing hex contrast', () => {
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'rgb(30, 64, 175)' }),
				false,
				false
			)
		).toEqual({
			className: undefined,
			style: { backgroundColor: 'rgb(30, 64, 175)', color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: 'hsl(220 70% 40%)' }),
				false,
				false
			)
		).toEqual({
			className: undefined,
			style: { backgroundColor: 'hsl(220 70% 40%)', color: '#ffffff' },
			hasCustomColor: true,
		})
		expect(
			resolveEventBarSurface(
				mkEvent({ backgroundColor: '#fef3c7' }),
				false,
				false
			)
		).toEqual({
			className: undefined,
			style: { backgroundColor: '#fef3c7', color: '#000000' },
			hasCustomColor: true,
		})
	})
})
