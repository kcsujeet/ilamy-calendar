import { useState } from 'react'
import { MuiCalendar } from './components/mui/mui-calendar'
import { PlainCssCalendar } from './components/plain-css/plain-css-calendar'
import { StylexRadixCalendar } from './components/stylex-radix/stylex-radix-calendar'
import { TailwindBaseUiCalendar } from './components/tailwind-base-ui/tailwind-base-ui-calendar'
import { TailwindRadixCalendar } from './components/tailwind-radix/tailwind-radix-calendar'
import { UnstyledCalendar } from './components/unstyled/unstyled-calendar'
import './index.css'

const TABS = [
	{ id: 'plain-css', label: 'Plain CSS' },
	{ id: 'unstyled', label: 'Unstyled' },
	{ id: 'tailwind-radix', label: 'Tailwind + Radix' },
	{ id: 'tailwind-base-ui', label: 'Tailwind + Base UI' },
	{ id: 'stylex-radix', label: 'StyleX + Radix' },
	{ id: 'mui', label: 'MUI' },
] as const

export default function App() {
	const [activeId, setActiveId] = useState<(typeof TABS)[number]['id']>('plain-css')

	return (
		<main className="mx-auto min-h-screen max-w-6xl bg-background p-6 text-foreground">
			<h1 className="mb-2 text-2xl font-bold">@ilamy/calendar — Vite + React 19</h1>
			<p className="mb-4 text-sm text-muted-foreground">
				Switch tabs to inspect each CSS and component-library integration recipe.
			</p>
			<div className="mb-6 flex flex-wrap gap-2">
				{TABS.map((tab) => (
					<button
						className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
							tab.id === activeId
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-foreground hover:bg-muted'
						}`}
						data-testid={`example-tab-${tab.id}`}
						key={tab.id}
						onClick={() => setActiveId(tab.id)}
						type="button"
					>
						{tab.label}
					</button>
				))}
			</div>
			{activeId === 'plain-css' && <PlainCssCalendar />}
			{activeId === 'unstyled' && <UnstyledCalendar />}
			{activeId === 'tailwind-radix' && <TailwindRadixCalendar />}
			{activeId === 'tailwind-base-ui' && <TailwindBaseUiCalendar />}
			{activeId === 'stylex-radix' && <StylexRadixCalendar />}
			{activeId === 'mui' && <MuiCalendar />}
		</main>
	)
}
