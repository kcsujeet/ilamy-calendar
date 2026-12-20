const GUARDED_ATTRS = new Set([
	'id',
	'key',
	'data-testid',
	'htmlFor',
	'transitionKey',
])

export default {
	meta: {
		name: 'ilamy',
	},
	rules: {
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
									"Use the `keys.*` factory from '@/lib/renderer/utils/keys.utils' instead of an inline template literal for id/key/data-testid/htmlFor/transitionKey.",
							})
						}
					},
				}
			},
		},
	},
}
