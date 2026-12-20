import { defaultTranslations } from './translations.constants'
import type { TranslationsInput, TranslationKey } from './translations.types'
const defaultTranslationLookup: Record<string, string> = defaultTranslations

/**
 * Builds a translation lookup function from either a translator callback
 * or a partial translation dictionary falling back to `defaultTranslations`.
 */
export const createTranslator = (
	translations?: TranslationsInput
): ((key: TranslationKey | string, fallback?: string) => string) => {
	if (typeof translations === 'function') {
		return (key) => translations(key)
	}
	const customLookup: Partial<Record<string, string>> | undefined = translations
	return (key, fallback) =>
		customLookup?.[key] || defaultTranslationLookup[key] || fallback || key
}
