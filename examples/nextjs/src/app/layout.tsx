import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'
import { RouteNav } from './route-nav'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
	title: 'Next.js + ilamy Calendar',
	description: 'Example integration of ilamy Calendar with Next.js App Router',
}

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body className={inter.className}>
				<main className="mx-auto min-h-screen max-w-6xl p-6">
					<h1 className="mb-2 text-2xl font-bold">
						@ilamy/calendar — Next.js App Router
					</h1>
					<p className="mb-4 text-sm text-muted-foreground">
						Each route renders a standalone calendar configuration directly.
					</p>
					<RouteNav />
					{children}
				</main>
			</body>
		</html>
	)
}
