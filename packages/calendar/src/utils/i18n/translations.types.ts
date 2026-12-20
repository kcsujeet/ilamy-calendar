import { defaultTranslations } from '@/utils/i18n/translations.constants'
export type Translations = Record<keyof typeof defaultTranslations, string>

export type TranslationKey = keyof Translations

export type TranslatorFunction = (key: TranslationKey | string) => string

export type TranslationsInput =
	Partial<Translations> | Record<string, string> | TranslatorFunction
