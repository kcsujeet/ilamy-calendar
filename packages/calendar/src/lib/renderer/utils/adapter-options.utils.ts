/**
 * Builds an update patch from `next` that explicitly sets any key present in
 * `prevKeys` but absent from `next` to `undefined`, so `mountCalendar.update`
 * clears removed callbacks, slots, or options cleanly.
 */
export const buildReplacedOptionsPatch = <T extends object>(
	prevKeys: Iterable<string>,
	next: T
): Partial<T> => {
	const patch = { ...next } as Record<string, unknown>
	for (const key of prevKeys) {
		if (!(key in patch)) {
			patch[key] = undefined
		}
	}
	return patch as Partial<T>
}

/** Shallowly compares two plain option records using `Object.is` per key. */
export const shallowEqualOptions = <T extends object>(a: T, b: T): boolean => {
	const aKeys = Object.keys(a) as Array<keyof T>
	const bKeys = Object.keys(b) as Array<keyof T>
	if (aKeys.length !== bKeys.length) return false
	for (const key of aKeys) {
		if (!Object.is(a[key], b[key])) return false
	}
	return true
}
