const primaryLinks = [
	{ href: '/docs/introduction', label: 'Documentation' },
	{ href: '/demo', label: 'Demo' },
	{ href: '/pricing', label: 'Pricing' },
	{ href: '/about', label: 'About' },
	{ href: '/support', label: 'Support' },
	{
		href: 'https://github.com/kcsujeet/ilamy-calendar',
		label: 'GitHub',
		external: true,
	},
	{
		href: 'https://www.npmjs.com/package/@ilamy/calendar',
		label: 'npm',
		external: true,
	},
]

const legalLinks = [
	{ href: '/terms', label: 'Terms' },
	{ href: '/privacy', label: 'Privacy' },
	{ href: '/cookies', label: 'Cookies' },
	{ href: '/license', label: 'License' },
]

export function Footer() {
	return (
		<footer className="border-t border-(--color-rule) bg-(--color-paper) py-12">
			<div className="hl-container">
				<div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-(--color-rule)">
					<div className="flex flex-col gap-3 max-w-md">
						<div className="flex items-center gap-2.5">
							<img
								alt=""
								className="h-6 w-6 shrink-0"
								height={24}
								src="/ilamy.svg"
								width={24}
							/>
							<span className="font-(family-name:--font-display) text-base font-semibold tracking-tight text-(--color-ink)">
								ilamy Calendar
							</span>
						</div>
						<p className="text-sm text-(--color-ink-2) leading-relaxed">
							MIT-licensed calendar engine for React, Vue, Svelte, Solid,
							Angular, and headless TypeScript.
						</p>
					</div>

					<nav
						aria-label="Footer navigation"
						className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-(--color-ink-2)"
					>
						{primaryLinks.map((item) => (
							<a
								className="hl-link whitespace-nowrap"
								href={item.href}
								key={item.href}
								rel={item.external ? 'noopener noreferrer' : undefined}
								target={item.external ? '_blank' : undefined}
							>
								{item.label}
							</a>
						))}
					</nav>
				</div>

				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 text-sm text-(--color-muted)">
					<p className="m-0">
						{new Date().getFullYear()} ilamy Calendar, MIT License.
					</p>
					<div className="flex flex-wrap items-center gap-5">
						{legalLinks.map((item) => (
							<a
								className="hl-link whitespace-nowrap"
								href={item.href}
								key={item.href}
							>
								{item.label}
							</a>
						))}
					</div>
				</div>
			</div>
		</footer>
	)
}
