export type SettingsTabId = 'general' | 'theme' | 'plugins' | 'schedule'

export interface SelectOption<T extends string = string> {
	value: T
	label: string
}
