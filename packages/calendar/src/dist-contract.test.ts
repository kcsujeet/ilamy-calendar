import { describe, expect, it } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'

const PKG_ROOT = resolve(import.meta.dir, '..')
const REPO_ROOT = resolve(PKG_ROOT, '../..')
const DIST_DIR = resolve(PKG_ROOT, 'dist')

const walk = (dir: string, files: string[] = []): string[] => {
	if (!existsSync(dir)) return files
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry)
		if (statSync(full).isDirectory()) {
			walk(full, files)
		} else {
			files.push(full)
		}
	}
	return files
}

describe('Published @ilamy/calendar dist contract', () => {
	const distFiles = walk(DIST_DIR)
	const jsFiles = distFiles.filter((f) => f.endsWith('.js'))
	const dtsFiles = distFiles.filter((f) => f.endsWith('.d.ts'))
	const pkgJson = JSON.parse(
		readFileSync(resolve(PKG_ROOT, 'package.json'), 'utf8')
	) as {
		exports: Record<string, string | { import?: string; types?: string }>
		dependencies: Record<string, string>
		peerDependencies: Record<string, string>
		peerDependenciesMeta?: Record<string, { optional?: boolean }>
	}

	it('builds every declared export path to an existing file on disk', () => {
		expect(distFiles.length).toBeGreaterThan(0)
		for (const [subpath, target] of Object.entries(pkgJson.exports)) {
			if (typeof target === 'string') {
				expect(existsSync(resolve(PKG_ROOT, target)), subpath).toBe(true)
			} else {
				if (target.import) {
					expect(
						existsSync(resolve(PKG_ROOT, target.import)),
						`${subpath} import`
					).toBe(true)
				}
				if (target.types) {
					expect(
						existsSync(resolve(PKG_ROOT, target.types)),
						`${subpath} types`
					).toBe(true)
				}
			}
		}
	})

	it('emits zero development JSX runtimes across all built chunks', () => {
		for (const file of jsFiles) {
			const code = readFileSync(file, 'utf8')
			expect(code, file).not.toContain('jsx-dev-runtime')
		}
	})

	it('never leaks preact into public .d.ts declarations or headless core dist/index.js', () => {
		for (const file of dtsFiles) {
			const dts = readFileSync(file, 'utf8')
			expect(dts, file).not.toContain('preact')
		}
		const coreJs = readFileSync(resolve(DIST_DIR, 'index.js'), 'utf8')
		expect(coreJs).not.toContain('preact')
		expect(coreJs).not.toContain("'react'")
		expect(coreJs).not.toContain('"react"')
		expect(coreJs).not.toContain('rrule')
	})

	it('keeps dependencies to preact + temporal-polyfill only and drops ./dom and removed UI/DnD deps', () => {
		expect(Object.keys(pkgJson.dependencies).sort()).toEqual([
			'preact',
			'temporal-polyfill',
		])
		expect(pkgJson.exports).not.toHaveProperty('./dom')

		const pkgRaw = JSON.stringify(pkgJson)
		const bannedManifestTokens = [
			'./dom',
			'./themes/mui',
			'./themes/stylex',
			'./styles/mui',
			'./styles/stylex',
			'@mui/material',
			'@stylexjs/stylex',
			'@dnd-kit/',
			'@radix-ui/',
			'lucide-react',
			'class-variance-authority',
			'tailwind-merge',
			'@ilamy/core',
			'@ilamy/dom',
			'@ilamy/ui',
			'@ilamy/utils',
			'@ilamy/types',
			'./plugins/drag-to-create',
		]
		for (const token of bannedManifestTokens) {
			expect(pkgRaw).not.toContain(token)
		}
		for (const file of distFiles) {
			const content = readFileSync(file, 'utf8')
			expect(content, file).not.toContain('@mui/material')
			expect(content, file).not.toContain('@stylexjs/stylex')
			expect(content, file).not.toContain('@dnd-kit/')
			expect(content, file).not.toContain('@radix-ui/')
			expect(content, file).not.toContain('lucide-react')
			expect(content, file).not.toContain('class-variance-authority')
			expect(content, file).not.toContain('tailwind-merge')
		}
	})

	it('preserves CalendarEvent declaration merging in dist/plugins/recurrence.d.ts', () => {
		const recurrenceDts = readFileSync(
			resolve(DIST_DIR, 'plugins/recurrence.d.ts'),
			'utf8'
		)
		expect(recurrenceDts).toContain('../features/plugins/recurrence/index.js')
		const recurrenceFeatureDts = readFileSync(
			resolve(DIST_DIR, 'features/plugins/recurrence/index.d.ts'),
			'utf8'
		)
		expect(recurrenceFeatureDts).toContain('./augment.js')
		const augmentDts = readFileSync(
			resolve(DIST_DIR, 'features/plugins/recurrence/augment.d.ts'),
			'utf8'
		)
		expect(augmentDts).toMatch(
			/declare module ['"](@ilamy\/calendar|\.\.\/\.\.\/\.\.\/index\.js)['"]/
		)
		expect(augmentDts).toContain('interface CalendarEvent')
		expect(augmentDts).toContain('rrule?: RRuleOptions')
	})

	it('moves rrule out of dependencies and restricts rrule imports exclusively to recurrence plugin', () => {
		expect(pkgJson.dependencies).not.toHaveProperty('rrule')
		expect(pkgJson.peerDependencies).toHaveProperty('rrule')
		expect(pkgJson.peerDependenciesMeta?.rrule?.optional).toBe(true)

		const nonRecurrenceEntries = [
			'dist/index.js',
			'dist/adapters/react.js',
			'dist/adapters/vue.js',
			'dist/adapters/svelte.js',
			'dist/adapters/solid.js',
			'dist/adapters/angular.js',
			'dist/plugins/agenda.js',
			'dist/plugins/year.js',
			'dist/plugins/ical.js',
			'dist/plugins/interaction.js',
		]
		for (const file of nonRecurrenceEntries) {
			const code = readFileSync(resolve(PKG_ROOT, file), 'utf8')
			expect(code, `Unexpected rrule reference in ${file}`).not.toMatch(
				/['"]rrule['"]/
			)
		}

		const sharedDir = resolve(PKG_ROOT, 'dist/shared')
		if (existsSync(sharedDir)) {
			for (const name of readdirSync(sharedDir)) {
				if (!name.endsWith('.js')) continue
				const code = readFileSync(resolve(sharedDir, name), 'utf8')
				expect(code, `Unexpected rrule in shared chunk ${name}`).not.toMatch(
					/['"]rrule['"]/
				)
			}
		}

		const recurrenceJs = readFileSync(
			resolve(PKG_ROOT, 'dist/plugins/recurrence.js'),
			'utf8'
		)
		expect(recurrenceJs).toMatch(/['"]rrule['"]/)

		const coreDts = readFileSync(resolve(PKG_ROOT, 'dist/index.d.ts'), 'utf8')
		expect(coreDts).not.toMatch(/['"]rrule['"]/)
	})

	it('emits zero React dependencies from framework-agnostic plugins', () => {
		const pluginFiles = [
			'dist/plugins/agenda.js',
			'dist/plugins/year.js',
			'dist/plugins/ical.js',
			'dist/plugins/interaction.js',
			'dist/plugins/recurrence.js',
		]
		for (const file of pluginFiles) {
			const code = readFileSync(resolve(PKG_ROOT, file), 'utf8')
			expect(code, `Unexpected React import in ${file}`).not.toMatch(
				/['"](react|react-dom|@ilamy\/calendar\/react)['"]/
			)
		}
	})

	it('excludes pointer interaction engine from headless core and shared renderer chunks', () => {
		const coreDts = readFileSync(resolve(DIST_DIR, 'index.d.ts'), 'utf8')
		for (const sym of [
			'attachCalendarInteractions',
			'createPointerGesture',
			'cellElementAt',
			'computeEdgeScroll',
		]) {
			expect(coreDts).not.toContain(sym)
		}

		const nonInteractionEntries = [
			'dist/index.js',
			'dist/adapters/react.js',
			'dist/adapters/vue.js',
			'dist/adapters/svelte.js',
			'dist/adapters/solid.js',
			'dist/adapters/angular.js',
		]
		for (const file of nonInteractionEntries) {
			const code = readFileSync(resolve(PKG_ROOT, file), 'utf8')
			expect(code, file).not.toContain('elementsFromPoint')
			expect(code, file).not.toContain('ilamyDropTint')
		}

		const sharedDir = resolve(PKG_ROOT, 'dist/shared')
		if (existsSync(sharedDir)) {
			for (const name of readdirSync(sharedDir)) {
				if (!name.endsWith('.js')) continue
				const code = readFileSync(resolve(sharedDir, name), 'utf8')
				expect(code, `shared/${name}`).not.toContain('elementsFromPoint')
				expect(code, `shared/${name}`).not.toContain('ilamyDropTint')
			}
		}

		const interactionJs = readFileSync(
			resolve(PKG_ROOT, 'dist/plugins/interaction.js'),
			'utf8'
		)
		expect(interactionJs).toContain('elementsFromPoint')
		expect(interactionJs).toContain('ilamyDropTint')
	})

	it('imports every built JS entry safely in a zero-DOM server subprocess (SSR)', () => {
		const entries = Object.entries(pkgJson.exports)
			.filter(([, target]) => typeof target === 'object' && target.import)
			.map(([, target]) =>
				resolve(PKG_ROOT, (target as { import: string }).import)
			)

		const script = `
if (typeof window !== 'undefined' || typeof document !== 'undefined') {
  throw new Error('Expected zero DOM globals during SSR import smoke check');
}
const entries = ${JSON.stringify(entries)};
for (const entry of entries) {
  await import(entry);
}
console.log('SSR_OK:' + entries.length);
`
		const proc = Bun.spawnSync(['bun', '-e', script], {
			cwd: REPO_ROOT,
			stdout: 'pipe',
			stderr: 'pipe',
		})
		expect(proc.exitCode, proc.stderr.toString('utf8')).toBe(0)
		expect(proc.stdout.toString('utf8')).toContain(`SSR_OK:${entries.length}`)
	})

	it('resolves and imports every declared package subpath specifier and rejects removed subpaths', () => {
		const jsSubpaths = Object.entries(pkgJson.exports)
			.filter(([, target]) => typeof target === 'object' && target.import)
			.map(([subpath]) =>
				subpath === '.'
					? '@ilamy/calendar'
					: `@ilamy/calendar/${subpath.slice(2)}`
			)
		const cssSubpaths = Object.entries(pkgJson.exports)
			.filter(([, target]) => typeof target === 'string')
			.map(([subpath]) => `@ilamy/calendar/${subpath.slice(2)}`)
		const removedSubpaths = [
			'@ilamy/calendar/dom',
			'@ilamy/calendar/plugins/drag-to-create',
			'@ilamy/calendar/styles/mui',
			'@ilamy/calendar/styles/stylex',
			'@ilamy/calendar/themes/mui',
			'@ilamy/calendar/themes/stylex',
		]

		const script = `
const jsSubpaths = ${JSON.stringify(jsSubpaths)};
const cssSubpaths = ${JSON.stringify(cssSubpaths)};
const removedSubpaths = ${JSON.stringify(removedSubpaths)};

for (const spec of jsSubpaths) {
  const mod = await import(spec);
  if (!mod || Object.keys(mod).length === 0) {
    throw new Error('Expected non-empty exports for ' + spec);
  }
}

for (const spec of cssSubpaths) {
  const resolved = Bun.resolveSync(spec, process.cwd());
  if (!resolved.endsWith('.css')) {
    throw new Error('Expected CSS path for ' + spec + ', got ' + resolved);
  }
}

for (const spec of removedSubpaths) {
  let threw = false;
  try {
    Bun.resolveSync(spec, process.cwd());
  } catch {
    threw = true;
  }
  if (!threw) {
    throw new Error('Expected removed subpath to fail resolution: ' + spec);
  }
}

console.log('SUBPATH_OK:' + jsSubpaths.length + ':' + cssSubpaths.length);
`
		const proc = Bun.spawnSync(['bun', '-e', script], {
			cwd: resolve(REPO_ROOT, 'apps/demo'),
			stdout: 'pipe',
			stderr: 'pipe',
		})
		expect(proc.exitCode, proc.stderr.toString('utf8')).toBe(0)
		expect(proc.stdout.toString('utf8')).toContain(
			`SUBPATH_OK:${jsSubpaths.length}:${cssSubpaths.length}`
		)
	})

	it('exports shared domain/slot types and SLOT_* exclusively from core, not framework adapters', async () => {
		const parseExportedSymbols = (
			filePath: string,
			seen = new Set<string>()
		): Set<string> => {
			const names = new Set<string>()
			if (seen.has(filePath) || !existsSync(filePath)) return names
			seen.add(filePath)
			const dts = readFileSync(filePath, 'utf8')
			for (const match of dts.matchAll(/export\s*(?:type\s*)?\{([^}]+)\}/g)) {
				for (const item of match[1].split(',')) {
					const trimmed = item.trim().replace(/^type\s+/, '')
					if (!trimmed) continue
					const parts = trimmed.split(/\s+as\s+/)
					names.add((parts[1] ?? parts[0]).trim())
				}
			}
			for (const match of dts.matchAll(
				/export\s*\*\s*from\s*['"](\.[^'"]+)['"]/g
			)) {
				const target = resolve(
					dirname(filePath),
					match[1].replace(/\.js$/, '.d.ts')
				)
				for (const sym of parseExportedSymbols(target, seen)) {
					names.add(sym)
				}
			}
			return names
		}

		const sharedCoreSymbols = [
			'HeaderSlotContext',
			'EventSlotContext',
			'ResourceSlotContext',
			'EventFormSlotContext',
			'MoreEventsDialogSlotContext',
			'RecurrenceScopeDialogSlotContext',
			'HourSlotContext',
			'CurrentTimeIndicatorSlotContext',
			'SlotContextMap',
			'SlotName',
			'CalendarSlotProps',
			'CalendarTheme',
			'TranslationsInput',
			'CellInfo',
			'DateRange',
			'EventSegment',
			'EventsFetcher',
			'EventsFetchInfo',
			'ResourcesFetcher',
			'OpenEventFormInput',
			'SlotDuration',
			'SnapDuration',
			'WeekNumberCalculation',
			'SLOT_EVENT_FORM',
			'SLOT_EVENT_MUTATION_SCOPE',
			'SLOT_TOOLBAR',
		]

		const coreExports = parseExportedSymbols(resolve(DIST_DIR, 'index.d.ts'))
		for (const sym of sharedCoreSymbols) {
			expect(coreExports.has(sym), `core dist/index.d.ts missing ${sym}`).toBe(
				true
			)
		}

		const adapterNames = ['react', 'vue', 'svelte', 'solid', 'angular']
		for (const adapter of adapterNames) {
			const adapterExports = parseExportedSymbols(
				resolve(DIST_DIR, `adapters/${adapter}.d.ts`)
			)
			for (const sym of [
				...sharedCoreSymbols,
				'EventMutationScopeSlotContext',
				'ToolbarSlotContext',
				'PluginEventFormContext',
			]) {
				expect(
					adapterExports.has(sym),
					`adapters/${adapter}.d.ts should not re-export core symbol ${sym}`
				).toBe(false)
			}
		}

		const reactMod = (await import(
			resolve(DIST_DIR, 'adapters/react.js')
		)) as Record<string, unknown>
		expect(reactMod).not.toHaveProperty('SLOT_EVENT_FORM')
		expect(reactMod).not.toHaveProperty('SLOT_EVENT_MUTATION_SCOPE')
		expect(reactMod).not.toHaveProperty('SLOT_TOOLBAR')
	})
})
