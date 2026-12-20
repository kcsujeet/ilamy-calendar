import {
	copyFileSync,
	existsSync,
	readdirSync,
	readFileSync,
	rmSync,
	unlinkSync,
	writeFileSync,
} from 'node:fs'
import { dirname, resolve } from 'node:path'

const pkgRoot = resolve(import.meta.dir, '..')
const distDir = resolve(pkgRoot, 'dist')

const PUBLIC_DTS_ENTRIES = [
	'index.d.ts',
	'testing/index.d.ts',
	'plugins/recurrence.d.ts',
	'plugins/agenda.d.ts',
	'plugins/interaction.d.ts',
	'plugins/year.d.ts',
	'plugins/ical.d.ts',
	'adapters/react.d.ts',
	'adapters/vue.d.ts',
	'adapters/svelte.d.ts',
	'adapters/solid.d.ts',
	'adapters/angular.d.ts',
]

const RELATIVE_DTS_SPECIFIER_RE =
	/(?:from|import|declare\s+module)\s*\(?\s*['"](\.[^'"]+)['"]/g

const resolveDtsTarget = (
	fromFile: string,
	specifier: string
): string | null => {
	const base = resolve(dirname(fromFile), specifier.replace(/\.js$/, ''))
	for (const candidate of [`${base}.d.ts`, resolve(base, 'index.d.ts')]) {
		if (existsSync(candidate)) return candidate
	}
	return null
}

const removeEmptyDirs = (dir: string, keepRoot: string): void => {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) {
			removeEmptyDirs(resolve(dir, entry.name), keepRoot)
		}
	}
	if (dir !== keepRoot && readdirSync(dir).length === 0) {
		rmSync(dir, { recursive: true })
	}
}

const pruneUnreachableDts = (rootDir: string, entries: string[]): void => {
	const reachable = new Set<string>()
	const queue = entries.map((entry) => resolve(rootDir, entry))

	while (queue.length > 0) {
		const file = queue.shift()
		if (!file || reachable.has(file) || !existsSync(file)) continue
		reachable.add(file)
		const text = readFileSync(file, 'utf8')
		const cleaned = text.replace(
			/^\/\*\*\s*@jsxImportSource\s+preact\s*\*\/\r?\n/,
			''
		)
		if (cleaned !== text) {
			writeFileSync(file, cleaned)
		}
		for (const match of cleaned.matchAll(RELATIVE_DTS_SPECIFIER_RE)) {
			const spec = match[1]
			if (!spec) continue
			const target = resolveDtsTarget(file, spec)
			if (target && !reachable.has(target)) {
				queue.push(target)
			}
		}
	}

	const allDts = new Bun.Glob('**/*.d.ts').scanSync(rootDir)
	for (const rel of allDts) {
		const full = resolve(rootDir, rel)
		if (!reachable.has(full)) {
			unlinkSync(full)
		}
	}
	removeEmptyDirs(rootDir, rootDir)
}

const sharedOptions: Omit<Bun.BuildConfig, 'entrypoints'> = {
	root: resolve(pkgRoot, 'src'),
	outdir: distDir,
	target: 'browser',
	format: 'esm',
	splitting: true,
	naming: {
		chunk: 'shared/[name]-[hash].[ext]',
	},
	minify: true,
	dts: true,
	tsconfig: resolve(pkgRoot, 'tsconfig.build.json'),
	external: [
		'react',
		'react-dom',
		'preact',
		'preact/*',
		'vue',
		'svelte',
		'svelte/*',
		'solid-js',
		'solid-js/*',
		'@angular/core',
		'rxjs',
		'@ilamy/calendar',
		'@ilamy/calendar/react',
		'rrule',
		'temporal-polyfill',
		'temporal-polyfill/*',
	],
}

const runBuild = async (label: string, entrypoints: string[]) => {
	const result = await Bun.build({ ...sharedOptions, entrypoints })
	if (!result.success) {
		console.error(`Build failed (${label}):`)
		for (const log of result.logs) {
			console.error(log)
		}
		process.exit(1)
	}
}

rmSync(distDir, { recursive: true, force: true })

// Stage 1: build core entry so dist/index.d.ts exists for self-referencing plugins.
await runBuild('core', [resolve(pkgRoot, 'src/index.ts')])

// Stage 2: build adapters, plugins, and testing against built @ilamy/calendar.
await runBuild('subpaths', [
	resolve(pkgRoot, 'src/testing/index.tsx'),
	resolve(pkgRoot, 'src/plugins/recurrence.ts'),
	resolve(pkgRoot, 'src/plugins/agenda.ts'),
	resolve(pkgRoot, 'src/plugins/interaction.ts'),
	resolve(pkgRoot, 'src/plugins/year.ts'),
	resolve(pkgRoot, 'src/plugins/ical.ts'),
	resolve(pkgRoot, 'src/adapters/react.ts'),
	resolve(pkgRoot, 'src/adapters/vue.ts'),
	resolve(pkgRoot, 'src/adapters/svelte.ts'),
	resolve(pkgRoot, 'src/adapters/solid.ts'),
	resolve(pkgRoot, 'src/adapters/angular.ts'),
])

pruneUnreachableDts(distDir, PUBLIC_DTS_ENTRIES)

// Keep repo-root README.md and LICENSE as the single source of truth for npm tarballs.
copyFileSync(resolve(pkgRoot, '../../README.md'), resolve(pkgRoot, 'README.md'))
copyFileSync(resolve(pkgRoot, '../../LICENSE'), resolve(pkgRoot, 'LICENSE'))
