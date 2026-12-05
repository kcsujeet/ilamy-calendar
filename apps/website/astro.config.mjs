import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import starlight from '@astrojs/starlight'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import tsconfigPaths from 'vite-tsconfig-paths'

// https://astro.build/config
export default defineConfig({
	site: 'https://ilamy.dev',
	redirects: {
		'/docs/features/ical-export': '/docs/plugins/ical',
	},
	server: {
		host: true,
		port: 4200,
	},

	vite: {
		ssr: {
			noExternal: ['zod'],
		},
		plugins: [tailwindcss(), tsconfigPaths()],
	},

	integrations: [
		react(),
		sitemap(),
		starlight({
			title: 'ilamy Calendar',
			description: 'Documentation for ilamy Calendar',
			logo: {
				src: './public/ilamy.svg',
				alt: 'ilamy Calendar Logo',
			},
			favicon: '/favicon.svg',
			customCss: ['./src/styles/starlight-custom.css'],
			components: {
				Head: './src/components/starlight/Head.astro',
			},
			social: [
				{
					icon: 'github',
					label: 'GitHub',
					href: 'https://github.com/kcsujeet/ilamy-calendar',
					target: '_blank',
				},
			],
			sidebar: [
				{
					label: 'Introduction',
					slug: 'docs/introduction',
				},
				{
					label: 'Getting Started',
					items: [
						{
							label: 'Installation',
							slug: 'docs/getting-started/installation',
						},
						{ label: 'Usage', slug: 'docs/getting-started/usage' },
					],
				},
				{
					label: 'Frameworks',
					items: [
						{ label: 'Overview', slug: 'docs/frameworks/overview' },
						{ label: 'React', slug: 'docs/frameworks/react' },
						{ label: 'Vue', slug: 'docs/frameworks/vue' },
						{ label: 'Svelte', slug: 'docs/frameworks/svelte' },
						{ label: 'Solid', slug: 'docs/frameworks/solid' },
						{ label: 'Angular', slug: 'docs/frameworks/angular' },
						{ label: 'Headless Core', slug: 'docs/frameworks/headless' },
					],
				},
				{
					label: 'Components',
					items: [
						{ label: 'Calendar', slug: 'docs/components/calendar' },
						{
							label: 'Resource Calendar',
							slug: 'docs/components/resource-calendar',
						},
						{
							label: 'useIlamyCalendarContext',
							slug: 'docs/components/use-ilamy-calendar-context',
						},
					],
				},
				{
					label: 'Plugins',
					items: [
						{ label: 'Interaction', slug: 'docs/plugins/interaction' },
						{ label: 'Recurrence', slug: 'docs/plugins/recurrence' },
						{ label: 'Agenda', slug: 'docs/plugins/agenda' },
						{ label: 'Year View', slug: 'docs/plugins/year' },
						{ label: 'iCal Export', slug: 'docs/plugins/ical' },
					],
				},
				{
					label: 'Features',
					items: [
						{
							label: 'Internationalization',
							slug: 'docs/features/internationalization',
						},
					],
				},
				{
					label: 'Customization',
					items: [
						{ label: 'Components', slug: 'docs/customization/components' },
						{ label: 'Styling', slug: 'docs/customization/styling' },
					],
				},
				{
					label: 'Help',
					items: [
						{ label: 'FAQ', slug: 'docs/help/faq' },
						{ label: 'Support', slug: 'docs/help/support' },
						{
							label: 'Migrating to v4',
							slug: 'docs/help/migration-to-v4',
						},
						{
							label: 'Migrating to v3',
							slug: 'docs/help/migration-to-v3',
						},
						{
							label: 'Migrating to v2',
							slug: 'docs/help/migration-to-v2',
						},
					],
				},
			],
		}),
	],
})
