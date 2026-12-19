import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

type ThemeMode = 'light' | 'dark'
const storageKey = 'ilamy-calendar-theme'

const applyMode = (mode: ThemeMode, persist: boolean) => {
	const root = document.documentElement
	root.classList.remove('light', 'dark')
	root.classList.add(mode)
	root.dataset.mode = mode

	const meta = document.querySelector('meta[name="color-scheme"]')
	if (meta) {
		meta.setAttribute('content', mode)
	}

	if (persist) {
		try {
			localStorage.setItem(storageKey, mode)
		} catch {
			// Ignore storage failures in restricted browsing modes.
		}
	}
}

export function ModeToggle() {
	const [mode, setMode] = useState<ThemeMode>('light')

	useEffect(() => {
		const root = document.documentElement
		const isDark =
			root.classList.contains('dark') ||
			root.dataset.mode === 'dark' ||
			(!root.dataset.mode &&
				window.matchMedia('(prefers-color-scheme: dark)').matches)
		setMode(isDark ? 'dark' : 'light')

		const handleStorage = (event: StorageEvent) => {
			if (
				event.key === storageKey &&
				(event.newValue === 'light' || event.newValue === 'dark')
			) {
				applyMode(event.newValue, false)
				setMode(event.newValue)
			}
		}

		window.addEventListener('storage', handleStorage)
		return () => window.removeEventListener('storage', handleStorage)
	}, [])

	const toggleTheme = () => {
		const nextMode: ThemeMode = mode === 'dark' ? 'light' : 'dark'
		applyMode(nextMode, true)
		setMode(nextMode)
	}

	const label =
		mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

	return (
		<button
			aria-label={label}
			className="hl-key hl-key--sm px-2.5"
			onClick={toggleTheme}
			title={label}
			type="button"
		>
			{mode === 'dark' ? (
				<Sun aria-hidden="true" className="h-4 w-4 shrink-0" />
			) : (
				<Moon aria-hidden="true" className="h-4 w-4 shrink-0" />
			)}
		</button>
	)
}
