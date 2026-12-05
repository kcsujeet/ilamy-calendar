'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ROUTES = [
	{ id: 'plain-css', label: 'Plain CSS', href: '/' },
	{ id: 'unstyled', label: 'Unstyled', href: '/unstyled' },
	{ id: 'tailwind-radix', label: 'Tailwind + Radix', href: '/tailwind-radix' },
	{
		id: 'tailwind-base-ui',
		label: 'Tailwind + Base UI',
		href: '/tailwind-base-ui',
	},
	{ id: 'mui', label: 'MUI', href: '/mui' },
] as const

export function RouteNav() {
	const rawPathname = usePathname()
	const currentPath = rawPathname.replace(/\/+$/, '') || '/'

	return (
		<nav className="mb-6 flex flex-wrap gap-2">
			{ROUTES.map((route) => {
				const isActive = currentPath === route.href
				return (
					<Link
						aria-current={isActive ? 'page' : undefined}
						className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
							isActive
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-foreground hover:bg-muted'
						}`}
						data-testid={`example-tab-${route.id}`}
						href={route.href}
						key={route.id}
					>
						{route.label}
					</Link>
				)
			})}
		</nav>
	)
}
