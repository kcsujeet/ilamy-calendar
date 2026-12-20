import { readdirSync } from 'node:fs'
import { basename, dirname } from 'node:path'

const GUARDED_ATTRS = new Set([
	'id',
	'key',
	'data-testid',
	'htmlFor',
	'transitionKey',
])

const VAGUE_NAMES = new Set([
	'data',
	'result',
	'temp',
	'tmp',
	'item',
	'obj',
	'arr',
	'val',
	'res',
	'str',
	'num',
])

const COMPONENT_WRAPPERS = new Set(['memo', 'forwardRef', 'defineComponent'])
const PASCAL_CASE_RE = /^[A-Z][A-Za-z0-9]*$/
const HAS_LOWERCASE_RE = /[a-z]/
const HOOK_NAME_RE = /^use[A-Z]/
const TYPES_FILE_RE = /\.types\.ts$/
const CONSTANTS_FILE_RE = /\.constants\.ts$/
const UTILS_FILE_RE = /\.utils\.tsx?$/
const EXEMPT_FACTORY_FILE_RE =
	/\/lib\/controller\/|\/lib\/plugins\/|\/lib\/view-models\/|\/features\/plugins\/[^/]+\/[^/]+-plugin\.tsx?$|\/mount-calendar\.tsx$|\/mount-calendar-render\.tsx$|\/mount-calendar-dialogs\.ts$|\/calendar-pointer-engine\.ts$|\/pointer-gesture\.ts$|\/export-ical\.ts$|\/ical\.ts$|\/portal-registry\.ts$|\/create-year-view\.ts$|\/create-agenda-view\.ts$/
const IGNORED_CLUSTER_FILE_RE =
	/\.(test|spec)\.[tj]sx?$|^index\.[tj]sx?$|^augment\.ts$/
const ROLE_SUFFIX_RE = /(?:\.(?:utils|types|constants|context))?\.tsx?$/
const dirClustersCache = new Map()

const getPrefixForFile = (fileName, parentDir) => {
	if (!/\.tsx?$/.test(fileName) || IGNORED_CLUSTER_FILE_RE.test(fileName)) {
		return null
	}
	const stem = fileName.replace(ROLE_SUFFIX_RE, '')
	const prefix = stem.split('-')[0]
	if (
		!prefix ||
		prefix === 'use' ||
		prefix === parentDir ||
		parentDir.startsWith(`${prefix}-`)
	) {
		return null
	}
	return { prefix, stem }
}

const getDirClusters = (dir) => {
	if (dirClustersCache.has(dir)) return dirClustersCache.get(dir)
	const clusters = new Map()
	const parentDir = basename(dir)
	let entries
	try {
		entries = readdirSync(dir, { withFileTypes: true })
	} catch {
		dirClustersCache.set(dir, clusters)
		return clusters
	}
	for (const entry of entries) {
		if (!entry.isFile()) continue
		const info = getPrefixForFile(entry.name, parentDir)
		if (!info) continue
		let cluster = clusters.get(info.prefix)
		if (!cluster) {
			cluster = { files: [], stems: new Set() }
			clusters.set(info.prefix, cluster)
		}
		cluster.files.push(entry.name)
		cluster.stems.add(info.stem)
	}
	for (const cluster of clusters.values()) {
		cluster.files.sort()
	}
	dirClustersCache.set(dir, clusters)
	return clusters
}

const unwrapExpression = (expr) => {
	let current = expr
	while (
		current &&
		(current.type === 'TSAsExpression' ||
			current.type === 'TSSatisfiesExpression' ||
			current.type === 'ParenthesizedExpression')
	) {
		current = current.expression
	}
	return current
}

const getCallCalleeName = (expr) => {
	if (!expr || expr.type !== 'CallExpression' || !expr.callee) return null
	if (expr.callee.type === 'Identifier') return expr.callee.name
	if (
		expr.callee.type === 'MemberExpression' &&
		expr.callee.property &&
		expr.callee.property.type === 'Identifier'
	) {
		return expr.callee.property.name
	}
	return null
}

const analyzeInit = (rawInit) => {
	const init = unwrapExpression(rawInit)
	const calleeName = getCallCalleeName(init)
	const isContext = calleeName === 'createContext'
	const isComponentWrapper = Boolean(
		calleeName && COMPONENT_WRAPPERS.has(calleeName)
	)
	const isFunctionLike = Boolean(
		init &&
		(init.type === 'ArrowFunctionExpression' ||
			init.type === 'FunctionExpression' ||
			isComponentWrapper)
	)
	return { isClass: false, isContext, isComponentWrapper, isFunctionLike }
}

const classifyExportKind = (name, meta, isTsxOrJsx, explicitType = false) => {
	if (explicitType) return 'type'
	if (HOOK_NAME_RE.test(name)) {
		if (!meta || meta.isFunctionLike) return 'hook'
		return 'constant'
	}
	if (meta && meta.isClass) return 'class'
	if (meta && meta.isContext) return 'context'
	const isPascalName = PASCAL_CASE_RE.test(name) && HAS_LOWERCASE_RE.test(name)
	if (
		isPascalName &&
		meta &&
		meta.isFunctionLike &&
		(isTsxOrJsx || meta.isComponentWrapper || name.endsWith('Provider'))
	) {
		return 'component'
	}
	if (meta && meta.isFunctionLike) return 'fn'
	return 'constant'
}

const getSpecifierName = (node) => {
	if (!node) return null
	if (node.name) return node.name
	if (node.value !== undefined) return String(node.value)
	return null
}

const createExportCollector = (filename, onDone) => {
	const isTsxOrJsx = /\.[tj]sx$/.test(filename)
	const localDecls = new Map()
	const exportedItems = []

	const recordExport = (name, node, metaOverride, explicitType = false) => {
		const meta = metaOverride ?? localDecls.get(name) ?? null
		exportedItems.push({
			name,
			node,
			kind: classifyExportKind(name, meta, isTsxOrJsx, explicitType),
		})
	}

	const isTopLevelParent = (node) =>
		node.parent &&
		(node.parent.type === 'Program' ||
			node.parent.type === 'ExportNamedDeclaration' ||
			node.parent.type === 'ExportDefaultDeclaration')

	return {
		FunctionDeclaration(node) {
			if (isTopLevelParent(node) && node.id) {
				localDecls.set(node.id.name, {
					isClass: false,
					isContext: false,
					isComponentWrapper: false,
					isFunctionLike: true,
				})
			}
		},
		ClassDeclaration(node) {
			if (isTopLevelParent(node) && node.id) {
				localDecls.set(node.id.name, {
					isClass: true,
					isContext: false,
					isComponentWrapper: false,
					isFunctionLike: false,
				})
			}
		},
		VariableDeclarator(node) {
			const parent = node.parent
			const grandParent = parent && parent.parent
			if (
				node.id &&
				node.id.type === 'Identifier' &&
				grandParent &&
				(grandParent.type === 'Program' ||
					grandParent.type === 'ExportNamedDeclaration')
			) {
				localDecls.set(node.id.name, analyzeInit(node.init))
			}
		},
		ExportNamedDeclaration(node) {
			const decl = node.declaration
			if (decl) {
				if (
					decl.type === 'TSTypeAliasDeclaration' ||
					decl.type === 'TSInterfaceDeclaration'
				) {
					if (decl.id) recordExport(decl.id.name, node, null, true)
					return
				}
				if (decl.type === 'TSEnumDeclaration') {
					if (decl.id) {
						recordExport(decl.id.name, node, {
							isClass: false,
							isContext: false,
							isComponentWrapper: false,
							isFunctionLike: false,
						})
					}
					return
				}
				if (decl.type === 'FunctionDeclaration' && decl.id) {
					recordExport(decl.id.name, node, {
						isClass: false,
						isContext: false,
						isComponentWrapper: false,
						isFunctionLike: true,
					})
				} else if (decl.type === 'ClassDeclaration' && decl.id) {
					recordExport(decl.id.name, node, {
						isClass: true,
						isContext: false,
						isComponentWrapper: false,
						isFunctionLike: false,
					})
				} else if (decl.type === 'VariableDeclaration') {
					for (const varDecl of decl.declarations) {
						if (varDecl.id && varDecl.id.type === 'Identifier') {
							recordExport(varDecl.id.name, varDecl, analyzeInit(varDecl.init))
						}
					}
				}
			}
			if (node.specifiers && node.specifiers.length > 0) {
				for (const spec of node.specifiers) {
					const isTypeSpec =
						node.exportKind === 'type' || spec.exportKind === 'type'
					const exportedName = getSpecifierName(spec.exported)
					const localName = getSpecifierName(spec.local) ?? exportedName
					if (!exportedName) continue
					if (isTypeSpec) {
						recordExport(exportedName, spec, null, true)
						continue
					}
					const meta = node.source ? null : localDecls.get(localName)
					recordExport(exportedName, spec, meta ?? null)
				}
			}
		},
		ExportDefaultDeclaration(node) {
			const decl = node.declaration
			if (!decl) return
			if (decl.type === 'FunctionDeclaration') {
				recordExport(decl.id ? decl.id.name : 'default', node, {
					isClass: false,
					isContext: false,
					isComponentWrapper: false,
					isFunctionLike: true,
				})
			} else if (decl.type === 'ClassDeclaration') {
				recordExport(decl.id ? decl.id.name : 'default', node, {
					isClass: true,
					isContext: false,
					isComponentWrapper: false,
					isFunctionLike: false,
				})
			} else if (decl.type === 'Identifier') {
				recordExport(decl.name, node)
			} else {
				recordExport('default', node, analyzeInit(decl))
			}
		},
		'Program:exit'() {
			onDone(exportedItems)
		},
	}
}

export default {
	meta: {
		name: 'ilamy',
	},
	rules: {
		'only-export-component-or-hook': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Component files must only export components and hook files must only export hooks (no exported types, constants, utils, or contexts).',
				},
			},
			create(context) {
				return createExportCollector(
					context.filename ?? '',
					(exportedItems) => {
						const hasComponent = exportedItems.some(
							(entry) => entry.kind === 'component'
						)
						const hasHook = exportedItems.some((entry) => entry.kind === 'hook')
						if (!hasComponent && !hasHook) return
						const targetKind = hasComponent ? 'component' : 'hook'
						const fileLabel = hasComponent ? 'Component' : 'Hook'
						for (const entry of exportedItems) {
							if (entry.kind !== targetKind) {
								context.report({
									node: entry.node,
									message: `${fileLabel} files must only export ${targetKind}s; move '${entry.name}' to a .types.ts, .constants.ts, .utils.ts, or ${hasComponent ? 'hook' : 'component'} module.`,
								})
							}
						}
					}
				)
			},
		},
		'types-only-in-types-file': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Exported types must live exclusively in .types.ts files, and .types.ts files must only export types.',
				},
			},
			create(context) {
				const filename = context.filename ?? ''
				const isTypesFile = TYPES_FILE_RE.test(filename)
				return createExportCollector(filename, (exportedItems) => {
					for (const entry of exportedItems) {
						if (isTypesFile && entry.kind !== 'type') {
							context.report({
								node: entry.node,
								message: `\`.types.ts\` files must only export types; move runtime export '${entry.name}' to a \`.constants.ts\` or \`.utils.ts\` module.`,
							})
						} else if (!isTypesFile && entry.kind === 'type') {
							context.report({
								node: entry.node,
								message: `Shared exported types must live in a \`.types.ts\` file; remove \`export\` if local, or move '${entry.name}' to a \`.types.ts\` module.`,
							})
						}
					}
				})
			},
		},
		'constants-only-in-constants-file': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Exported constants must live exclusively in .constants.ts files, and .constants.ts files must only export constants.',
				},
			},
			create(context) {
				const filename = context.filename ?? ''
				const isConstantsFile = CONSTANTS_FILE_RE.test(filename)
				return createExportCollector(filename, (exportedItems) => {
					for (const entry of exportedItems) {
						if (isConstantsFile && entry.kind !== 'constant') {
							context.report({
								node: entry.node,
								message: `\`.constants.ts\` files must only export constants; move '${entry.name}' to a \`.utils.ts\`, \`.types.ts\`, or component/hook module.`,
							})
						} else if (!isConstantsFile && entry.kind === 'constant') {
							context.report({
								node: entry.node,
								message: `Shared exported constants must live in a \`.constants.ts\` file; remove \`export\` if local, or move '${entry.name}' to a \`.constants.ts\` module.`,
							})
						}
					}
				})
			},
		},
		'utils-only-in-utils-file': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Exported utility functions must live in .utils.ts(x) files, and .utils.ts(x) files must only export functions.',
				},
			},
			create(context) {
				const filename = context.filename ?? ''
				const isUtilsFile = UTILS_FILE_RE.test(filename)
				const isExemptFactory = EXEMPT_FACTORY_FILE_RE.test(filename)
				return createExportCollector(filename, (exportedItems) => {
					for (const entry of exportedItems) {
						if (isUtilsFile && entry.kind !== 'fn') {
							context.report({
								node: entry.node,
								message: `\`.utils.ts\` files must only export utility functions; move '${entry.name}' to a \`.types.ts\`, \`.constants.ts\`, \`.context.ts\`, or component/hook module.`,
							})
						} else if (
							!isUtilsFile &&
							!isExemptFactory &&
							entry.kind === 'fn'
						) {
							context.report({
								node: entry.node,
								message: `Shared exported utility functions must live in a \`.utils.ts\` file; remove \`export\` if local, or move '${entry.name}' to a \`.utils.ts\` module.`,
							})
						}
					}
				})
			},
		},
		'no-inline-template-keys': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Disallow inline template literals in id/key/data-testid/htmlFor/transitionKey JSX attributes.',
				},
			},
			create(context) {
				return {
					JSXAttribute(node) {
						const name =
							node.name && node.name.type === 'JSXIdentifier'
								? node.name.name
								: null
						if (!name || !GUARDED_ATTRS.has(name)) return
						if (
							node.value &&
							node.value.type === 'JSXExpressionContainer' &&
							node.value.expression &&
							node.value.expression.type === 'TemplateLiteral'
						) {
							context.report({
								node,
								message:
									"Use the `keys.*` factory from '@/lib/renderer/constants/renderer.constants' instead of an inline template literal for id/key/data-testid/htmlFor/transitionKey.",
							})
						}
					},
				}
			},
		},
		'no-multiline-ternary': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Disallow multi-line ternary expressions in favor of helpers, early returns, or if/else.',
				},
			},
			create(context) {
				return {
					ConditionalExpression(node) {
						if (node.loc && node.loc.start.line !== node.loc.end.line) {
							context.report({
								node,
								message:
									'Avoid multi-line ternary expressions; extract a named helper, early return, or if/else block.',
							})
						}
					},
				}
			},
		},
		'group-related-files': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Group 3 or more files sharing a kebab-case prefix (with at least 2 distinct stems) into a dedicated subfolder.',
				},
			},
			create(context) {
				const filename = context.filename ?? ''
				const dir = dirname(filename)
				const parentDir = basename(dir)
				const info = getPrefixForFile(basename(filename), parentDir)
				if (!info) return {}
				const cluster = getDirClusters(dir).get(info.prefix)
				if (!cluster || cluster.files.length < 3 || cluster.stems.size < 2) {
					return {}
				}
				return {
					Program(node) {
						context.report({
							node,
							message: `Found ${cluster.files.length} files sharing prefix '${info.prefix}-*' in '${parentDir}/' (${cluster.files.join(', ')}); group related files into a '${info.prefix}/' subfolder.`,
						})
					},
				}
			},
		},
		'no-vague-names': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Disallow vague local variable names like data, result, temp, item, obj, val, res.',
				},
			},
			create(context) {
				return {
					VariableDeclarator(node) {
						if (
							node.id &&
							node.id.type === 'Identifier' &&
							VAGUE_NAMES.has(node.id.name)
						) {
							context.report({
								node: node.id,
								message: `Avoid vague variable name '${node.id.name}'; use a role-describing name.`,
							})
						}
					},
				}
			},
		},
	},
}
