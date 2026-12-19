import { MenuIcon } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { GithubIcon } from '@/components/icons/github-icon'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'

interface HeaderProps {
	pathname: string
	children?: React.ReactNode
}

const navItems = [
	{ href: '/', label: 'Home', match: (p: string) => p === '/' },
	{ href: '/demo', label: 'Demo', match: (p: string) => p.startsWith('/demo') },
	{
		href: '/docs/introduction',
		label: 'Docs',
		match: (p: string) => p.startsWith('/docs'),
	},
	{
		href: '/pricing',
		label: 'Pricing',
		match: (p: string) => p.startsWith('/pricing'),
	},
]

export function Header({ pathname, children }: HeaderProps) {
	const [mobileOpen, setMobileOpen] = useState(false)

	return (
		<>
			<div className="border-b border-(--color-rule) bg-(--color-paper-2) text-sm text-(--color-ink-2)">
				<div className="hl-container flex flex-wrap items-center justify-between gap-2 py-2">
					<p className="m-0">
						v4.0 ships Temporal timezones, five framework adapters, and
						standalone CSS.
					</p>
					<a
						className="hl-link whitespace-nowrap font-medium"
						href="/docs/help/migration-to-v4"
					>
						Migration guide
					</a>
				</div>
			</div>

			<header className="sticky top-0 z-(--z-sticky-nav) border-b border-(--color-rule) bg-(--color-paper)">
				<div className="hl-container flex min-h-16 items-center justify-between gap-4">
					<div className="flex items-center gap-8">
						<a
							aria-label="ilamy Calendar home"
							className="flex items-center gap-2.5 whitespace-nowrap no-underline text-(--color-ink) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)"
							href="/"
						>
							<img
								alt=""
								className="h-7 w-7 shrink-0"
								height={28}
								src="/ilamy.svg"
								width={28}
							/>
							<span className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
								ilamy Calendar
							</span>
						</a>

						<nav
							aria-label="Main navigation"
							className="hidden md:flex items-center gap-6"
						>
							{navItems.map((item) => {
								const isActive = item.match(pathname)
								return (
									<a
										aria-current={isActive ? 'page' : undefined}
										className={`whitespace-nowrap text-sm font-medium no-underline py-1 border-b-2 transition-colors duration-150 ${
											isActive
												? 'border-(--color-accent) text-(--color-ink)'
												: 'border-transparent text-(--color-ink-2) hover:text-(--color-ink)'
										}`}
										href={item.href}
										key={item.href}
									>
										{item.label}
									</a>
								)
							})}
						</nav>
					</div>

					<div className="flex items-center gap-2.5">
						<a
							className="hidden md:inline-flex hl-key hl-key--sm px-2.5"
							href="https://github.com/kcsujeet/ilamy-calendar"
							rel="noopener noreferrer"
							target="_blank"
						>
							<GithubIcon aria-hidden="true" className="h-4 w-4 shrink-0" />
							<span className="sr-only">ilamy Calendar on GitHub</span>
						</a>
						<a
							className="hidden md:inline-flex hl-key hl-key--sm px-2.5"
							href="https://www.npmjs.com/package/@ilamy/calendar"
							rel="noopener noreferrer"
							target="_blank"
						>
							<svg
								aria-hidden="true"
								className="h-4 w-4 shrink-0"
								fill="currentColor"
								viewBox="0 0 24 24"
								xmlns="http://www.w3.org/2000/svg"
							>
								<path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z" />
							</svg>
							<span className="sr-only">ilamy Calendar on npm</span>
						</a>
						{children}

						<button
							aria-expanded={mobileOpen}
							aria-label="Open navigation menu"
							className="hl-key hl-key--sm md:hidden px-2.5"
							onClick={() => setMobileOpen(true)}
							type="button"
						>
							<MenuIcon aria-hidden="true" className="h-4 w-4 shrink-0" />
						</button>

						<Sheet onOpenChange={setMobileOpen} open={mobileOpen}>
							<SheetContent className="w-72" side="right">
								<SheetTitle className="sr-only">Navigation menu</SheetTitle>
								<nav
									aria-label="Mobile navigation"
									className="flex flex-col gap-2 mt-8"
								>
									{[
										...navItems,
										{
											href: '/about',
											label: 'About',
											match: (p: string) => p.startsWith('/about'),
										},
										{
											href: '/support',
											label: 'Support',
											match: (p: string) => p.startsWith('/support'),
										},
									].map((item) => {
										const isActive = item.match(pathname)
										return (
											<a
												aria-current={isActive ? 'page' : undefined}
												className={`px-3 py-2.5 rounded-md text-base font-medium no-underline ${
													isActive
														? 'bg-(--color-accent-wash) text-(--color-accent)'
														: 'text-(--color-ink) hover:bg-(--color-paper-2)'
												}`}
												href={item.href}
												key={item.href}
											>
												{item.label}
											</a>
										)
									})}
									<div className="border-t border-(--color-rule) pt-4 mt-3 flex flex-col gap-2">
										<a
											className="flex items-center gap-2 px-3 py-2 rounded-md text-base font-medium no-underline text-(--color-ink) hover:bg-(--color-paper-2)"
											href="https://github.com/kcsujeet/ilamy-calendar"
											rel="noopener noreferrer"
											target="_blank"
										>
											<GithubIcon aria-hidden="true" className="h-4 w-4" />
											GitHub
										</a>
										<a
											className="px-3 py-2 rounded-md text-base font-medium no-underline text-(--color-ink) hover:bg-(--color-paper-2)"
											href="https://www.npmjs.com/package/@ilamy/calendar"
											rel="noopener noreferrer"
											target="_blank"
										>
											npm
										</a>
									</div>
								</nav>
							</SheetContent>
						</Sheet>
					</div>
				</div>
			</header>
		</>
	)
}
