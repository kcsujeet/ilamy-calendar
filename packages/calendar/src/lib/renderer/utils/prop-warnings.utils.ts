import { useLayoutEffect } from 'preact/hooks'
import { parseSlotRange } from '../../../index'
import type { DomCalendarOptions } from '../types/renderer.types'

interface ProcessEnvGlobal {
	process?: { env?: { NODE_ENV?: string } }
}

const isDevEnvironment = (): boolean => {
	const nodeEnv = (globalThis as ProcessEnvGlobal).process?.env?.NODE_ENV
	if (nodeEnv !== undefined) return nodeEnv !== 'production'
	return Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV)
}

/** Warns once per unusable visible-hours configuration, matching v3 prop validation. */
export const useInvalidSlotPropsWarning = (
	slotMinTime: string | undefined,
	slotMaxTime: string | undefined
): void => {
	const { invalidProps } = parseSlotRange(slotMinTime, slotMaxTime)
	const invalidNames = invalidProps.join(', ')

	useLayoutEffect(() => {
		if (!invalidNames) return
		console.warn(
			`[@ilamy/calendar] \`${invalidNames}\` is not a usable visible-hours range ('HH:mm' from '00:00' to '24:00', with slotMaxTime after slotMinTime), so the whole day is shown.`
		)
	}, [invalidNames])
}

/** Warns in development when `orientation` is configured without `resources`. */
export const useOrientationWithoutResourcesWarning = (
	orientation: DomCalendarOptions['orientation'],
	hasResources: boolean
): void => {
	const shouldWarn = orientation !== undefined && !hasResources
	useLayoutEffect(() => {
		if (!(shouldWarn && isDevEnvironment())) return
		console.warn(
			`[@ilamy/calendar] \`orientation="${orientation}"\` has no effect without \`resources\`; configure \`resources\` to enable resource layouts.`
		)
	}, [shouldWarn, orientation])
}

/** Warns in development when `onRangeSelect` is configured without `interactionPlugin({ dragToCreate: true })`. */
export const useRangeSelectWithoutDragToCreateWarning = (
	hasOnRangeSelect: boolean,
	hasDragToCreate: boolean
): void => {
	const shouldWarn = hasOnRangeSelect && !hasDragToCreate
	useLayoutEffect(() => {
		if (!(shouldWarn && isDevEnvironment())) return
		console.warn(
			'[@ilamy/calendar] `onRangeSelect` requires `interactionPlugin({ dragToCreate: true })` to trigger range selection.'
		)
	}, [shouldWarn])
}
