import { createContext } from 'react'
import type { CssMode } from '@/types/settings-form.types'

export const SlotPreviewOptionsContext = createContext<{
	cssMode: CssMode
	hideNewButton: boolean
}>({
	cssMode: 'plain',
	hideNewButton: false,
})
