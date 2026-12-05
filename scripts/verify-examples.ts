import { existsSync, statSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { chromium, type Page } from '@playwright/test'

interface ExampleTarget {
	name: string
	dir: string
	serveKind: 'static' | 'nextjs'
	staticDir?: string
}

const ROOT_DIR = resolve(import.meta.dir, '..')
const SKIP_INSTALL = process.argv.includes('--skip-install')

const EXAMPLES: readonly ExampleTarget[] = [
	{
		name: 'vite',
		dir: resolve(ROOT_DIR, 'examples/vite'),
		serveKind: 'static',
		staticDir: 'dist',
	},
	{
		name: 'nextjs',
		dir: resolve(ROOT_DIR, 'examples/nextjs'),
		serveKind: 'nextjs',
	},
	{
		name: 'astro',
		dir: resolve(ROOT_DIR, 'examples/astro'),
		serveKind: 'static',
		staticDir: 'dist',
	},
	{
		name: 'vue',
		dir: resolve(ROOT_DIR, 'examples/vue'),
		serveKind: 'static',
		staticDir: 'dist',
	},
	{
		name: 'svelte',
		dir: resolve(ROOT_DIR, 'examples/svelte'),
		serveKind: 'static',
		staticDir: 'dist',
	},
	{
		name: 'solid',
		dir: resolve(ROOT_DIR, 'examples/solid'),
		serveKind: 'static',
		staticDir: 'dist',
	},
	{
		name: 'angular',
		dir: resolve(ROOT_DIR, 'examples/angular'),
		serveKind: 'static',
		staticDir: 'dist/angular-ilamy-calendar-example/browser',
	},
]

const MIME_TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'application/javascript; charset=utf-8',
	'.mjs': 'application/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.json': 'application/json; charset=utf-8',
	'.ico': 'image/x-icon',
	'.woff2': 'font/woff2',
}

async function runCmd(cmd: string[], cwd: string): Promise<void> {
	const proc = Bun.spawn(cmd, {
		cwd,
		stdout: 'pipe',
		stderr: 'pipe',
		env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
	})
	const [exitCode, stdout, stderr] = await Promise.all([
		proc.exited,
		new Response(proc.stdout).text(),
		new Response(proc.stderr).text(),
	])
	if (exitCode !== 0) {
		throw new Error(
			`Command "${cmd.join(' ')}" failed in ${cwd} (exit ${exitCode}):\n${stdout}\n${stderr}`
		)
	}
}

function isSafeFile(candidate: string, rootDir: string): boolean {
	return (
		candidate.startsWith(rootDir) &&
		existsSync(candidate) &&
		statSync(candidate).isFile()
	)
}

function resolveStaticAsset(rootDir: string, pathname: string): string {
	const cleanPath =
		pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
	const candidates = [
		resolve(rootDir, cleanPath),
		resolve(rootDir, cleanPath, 'index.html'),
		resolve(rootDir, `${cleanPath}.html`),
	]
	return (
		candidates.find((candidate) => isSafeFile(candidate, rootDir)) ??
		resolve(rootDir, 'index.html')
	)
}

function startStaticServer(target: ExampleTarget) {
	const staticRoot = resolve(target.dir, target.staticDir ?? 'dist')
	const server = Bun.serve({
		port: 0,
		fetch(req) {
			const filePath = resolveStaticAsset(staticRoot, new URL(req.url).pathname)
			const contentType =
				MIME_TYPES[extname(filePath)] ?? 'application/octet-stream'
			return new Response(Bun.file(filePath), {
				headers: { 'Content-Type': contentType },
			})
		},
	})
	return {
		url: `http://127.0.0.1:${server.port}`,
		stop: async () => {
			server.stop(true)
		},
	}
}

async function isUrlReady(url: string): Promise<boolean> {
	try {
		return (await fetch(url)).ok
	} catch {
		return false
	}
}

async function startNextServer(target: ExampleTarget) {
	const probe = Bun.serve({ port: 0, fetch: () => new Response('') })
	const freePort = probe.port
	probe.stop(true)

	const proc = Bun.spawn(
		['bunx', 'next', 'start', '-p', String(freePort), '-H', '127.0.0.1'],
		{ cwd: target.dir, stdout: 'pipe', stderr: 'pipe' }
	)
	const url = `http://127.0.0.1:${freePort}`
	const deadline = Date.now() + 30_000
	while (Date.now() < deadline) {
		if (await isUrlReady(url)) {
			return {
				url,
				stop: async () => {
					proc.kill()
					await proc.exited
				},
			}
		}
		await Bun.sleep(200)
	}
	proc.kill()
	throw new Error(`Next.js server for ${target.name} failed to start on ${url}`)
}

async function startServer(
	target: ExampleTarget
): Promise<{ url: string; stop: () => Promise<void> }> {
	return target.serveKind === 'static'
		? startStaticServer(target)
		: startNextServer(target)
}

async function assertMonthGridFillsHeight(
	page: Page,
	label: string
): Promise<void> {
	const geometry = await page.evaluate(() => {
		const viewport = document.querySelector('[data-testid="dom-month-view"]')
		const rows = document.querySelectorAll('[data-ilamy-part="month-row"]')
		const lastRow = rows.item(rows.length - 1)
		if (!viewport || !lastRow) return null
		const scrollRect = viewport.getBoundingClientRect()
		const lastRowRect = lastRow.getBoundingClientRect()
		return {
			gap: Math.round(scrollRect.bottom - lastRowRect.bottom),
			lastRowHeight: Math.round(lastRowRect.height),
		}
	})
	if (!geometry) {
		throw new Error(`[${label}] Missing month grid rows`)
	}
	const isValid = geometry.lastRowHeight > 60 && Math.abs(geometry.gap) <= 2
	if (!isValid) {
		throw new Error(
			`[${label}] Expected month grid rows to fill container height cleanly, got ${JSON.stringify(geometry)}`
		)
	}
}

async function assertHeaderGridGap(page: Page, label: string): Promise<void> {
	const gap = await page.evaluate(() => {
		const grid = document.querySelector('[data-ilamy-slot="grid"]')
		const control = document.querySelector(
			'[data-testid="calendar-header"] button'
		)
		if (!grid || !control) return null
		return Math.round(
			grid.getBoundingClientRect().top - control.getBoundingClientRect().bottom
		)
	})
	if (gap === null || gap < 0 || gap > 14) {
		throw new Error(
			`[${label}] Expected compact gap between header controls and grid (0..14px), got ${String(gap)}px`
		)
	}
}

async function verifyCalendarInteractive(
	page: Page,
	label: string
): Promise<void> {
	const root = page.locator('[data-ilamy-root]').first()
	await root.waitFor({ state: 'visible', timeout: 15_000 })

	const header = page.getByTestId('calendar-header').first()
	await header.waitFor({ state: 'visible', timeout: 10_000 })

	await header
		.getByRole('button', { name: /^month$/i })
		.first()
		.click()
	await page.locator('[data-testid="dom-month-view"]').first().waitFor({
		state: 'visible',
		timeout: 5_000,
	})

	const eventsCount = await page
		.locator('[data-ilamy-part="event-bar"], [data-testid^="calendar-event-"]')
		.count()
	if (eventsCount < 1) {
		throw new Error(`[${label}] Expected at least 1 rendered event bar`)
	}

	await assertMonthGridFillsHeight(page, label)
	await assertHeaderGridGap(page, label)

	const weekButton = header.getByRole('button', { name: /^week$/i }).first()
	await weekButton.click()
	await page.locator('[data-ilamy-slot="grid"]').first().waitFor({
		state: 'visible',
		timeout: 5_000,
	})

	const newButton = header
		.locator('[data-testid="new-event-button"], [data-testid="new-event-btn"]')
		.first()
	await newButton.click()

	const dialog = page.locator('dialog[open], [role="dialog"]').first()
	await dialog.waitFor({ state: 'visible', timeout: 5_000 })
	const cancelBtn = dialog.getByRole('button', { name: /cancel/i }).first()
	await cancelBtn.click()
	await dialog.waitFor({ state: 'hidden', timeout: 5_000 })
}

async function verifyActiveCalendar(page: Page, label: string): Promise<void> {
	await verifyCalendarInteractive(page, label)
	const toggle = page.getByTestId('toggle-custom-slots')
	if ((await toggle.count()) === 0) return

	await toggle.click()
	await verifyCalendarInteractive(page, `${label}:built-in`)
}

function capturePageErrors(page: Page): string[] {
	const errors: string[] = []
	page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
	page.on('console', (msg) => {
		if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
	})
	return errors
}

async function collectTabTestIds(
	page: Page,
	targetName: string
): Promise<string[]> {
	const ids = await page
		.locator('[data-testid^="example-tab-"]')
		.evaluateAll((els) =>
			els
				.map((el) => el.getAttribute('data-testid'))
				.filter((id): id is string => Boolean(id))
		)
	if (ids.length === 0) {
		throw new Error(`[${targetName}] No [data-testid^="example-tab-"] found`)
	}
	return ids
}

async function verifyExampleInBrowser(
	target: ExampleTarget,
	browser: Awaited<ReturnType<typeof chromium.launch>>
): Promise<number> {
	const server = await startServer(target)
	const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
	const errors = capturePageErrors(page)

	try {
		await page.goto(server.url, { waitUntil: 'networkidle' })
		const tabTestIds = await collectTabTestIds(page, target.name)
		for (const tabId of tabTestIds) {
			await page.getByTestId(tabId).click()
			await verifyActiveCalendar(page, `${target.name}:${tabId}`)
			console.log(`  PASS ${target.name} / ${tabId}`)
		}
		if (errors.length > 0) {
			throw new Error(
				`[${target.name}] Browser errors detected:\n${errors.join('\n')}`
			)
		}
		return tabTestIds.length
	} finally {
		await page.close()
		await server.stop()
	}
}

async function main() {
	console.log('1. Building @ilamy/calendar library...')
	await runCmd(['bun', 'run', 'build:lib'], ROOT_DIR)

	for (const target of EXAMPLES) {
		if (!SKIP_INSTALL) {
			console.log(`2. Installing ${target.name}...`)
			await runCmd(['bun', 'install'], target.dir)
		}
		console.log(`3. Building examples/${target.name}...`)
		await runCmd(['bun', 'run', 'build'], target.dir)
	}

	console.log('4. Verifying all built examples in Playwright Chromium...')
	const browser = await chromium.launch()
	let totalCombos = 0
	try {
		for (const target of EXAMPLES) {
			totalCombos += await verifyExampleInBrowser(target, browser)
		}
	} finally {
		await browser.close()
	}

	console.log(
		`\nAll ${EXAMPLES.length} examples (${totalCombos} framework/style/UI combinations) built and verified in Chromium!`
	)
}

await main()
