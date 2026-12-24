// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import lumvarGrammar from './lumvar.tmLanguage.json' with { type: 'json' };

const SITE = process.env.SITE_URL || 'https://lumvar.veermickey.com';

/** A code theme with one colour of print. */
const printed = (/** @type {'light' | 'dark'} */ type) => {
	const dark = type === 'dark';
	const print = dark ? '#eceeed' : '#1b1b1d';
	const quiet = dark ? '#b3b8b6' : '#54585a';
	return {
		name: `lumvar-print-${type}`,
		type,
		colors: { 'editor.background': dark ? '#1f2022' : '#f8faf9', 'editor.foreground': print },
		settings: [
			{ settings: { foreground: print } },
			{ scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: quiet, fontStyle: 'italic' } },
		],
	};
};

export default defineConfig({
	markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] },
	site: SITE,
	integrations: [
		starlight({
			title: 'Lumvar',
			description:
				'Lumvar is a programming language for LLM agents. The compiler rejects prompt-injection flows and proves KV-cache memory, token cost and numeric accuracy before anything runs.',
			logo: { light: './src/assets/lockup-light.svg', dark: './src/assets/lockup-dark.svg', alt: 'Lumvar', replacesTitle: true },
			favicon: '/favicon.svg',
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/veermshah/lumvar' }],
			editLink: { baseUrl: 'https://github.com/veermshah/veer-site/edit/main/' },
			customCss: [
				'@fontsource/spectral/latin-400.css',
				'@fontsource/spectral/latin-400-italic.css',
				'@fontsource/spectral/latin-500.css',
				'@fontsource/spectral/latin-600.css',
				'@fontsource/libertinus-mono/latin-400.css',
				'katex/dist/katex.min.css',
				'./src/styles/custom.css',
			],
			head: [
				{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
				{ tag: 'link', attrs: { rel: 'alternate', type: 'text/plain', href: '/llms.txt', title: 'llms.txt' } },
				{ tag: 'meta', attrs: { name: 'theme-color', content: '#f2f4f3' } },
				{ tag: 'meta', attrs: { property: 'og:image', content: new URL('/og.png', SITE).href } },
				{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
				{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
				{
					tag: 'meta',
					attrs: {
						property: 'og:image:alt',
						content: 'Lumvar: a programming language for AI agents that rejects prompt-injection flows at compile time.',
					},
				},
				{ tag: 'meta', attrs: { name: 'twitter:image', content: new URL('/og.png', SITE).href } },
			],
			// The docs are printed: code is black (or white) with grey comments. Red is
			// kept for untrusted data, on every page of the site.
			expressiveCode: {
				shiki: { langs: [lumvarGrammar] },
				themes: [printed('light'), printed('dark')],
				styleOverrides: {
					borderRadius: '14px',
					borderColor: 'transparent',
					codeFontFamily: 'var(--sl-font-mono)',
					codeFontSize: '0.98rem',
					codeLineHeight: '1.5',
					uiFontFamily: 'var(--sl-font)',
					frames: { shadowColor: 'transparent' },
				},
			},
			components: {
				ThemeProvider: './src/components/ThemeProvider.astro',
				ThemeSelect: './src/components/ThemeSelect.astro',
			},
			lastUpdated: true,
			sidebar: [
				{ label: 'Get started with your agent', link: '/agents/' },
				{ label: 'Why Lumvar', link: '/why/' },
				{ label: 'Download', link: '/download/' },
				{ label: 'Playground', link: '/playground/' },
				{
					label: 'Start here',
					items: [
						{ label: 'Installation', slug: 'start/installation' },
						{ label: 'Quickstart', slug: 'start/quickstart' },
					],
				},
				{
					label: 'Learn the background',
					items: [
						{ label: 'Overview', slug: 'learn' },
						{ label: '1. How LLMs generate text', slug: 'learn/llm-inference' },
						{ label: '2. The KV cache', slug: 'learn/kv-cache' },
						{ label: '3. Serving systems', slug: 'learn/serving' },
						{ label: '4. Agents and context editing', slug: 'learn/agents' },
						{ label: '5. Number formats and quantization', slug: 'learn/number-formats' },
						{ label: '6. Error analysis', slug: 'learn/error-analysis' },
						{ label: '7. Types, linearity, and static analysis', slug: 'learn/type-systems' },
						{ label: 'Glossary', slug: 'learn/glossary' },
					],
				},
				{
					label: 'Tutorial',
					items: [
						{ label: '1. Contexts', slug: 'tutorial/contexts' },
						{ label: '2. Forking and sharing', slug: 'tutorial/fork' },
						{ label: '3. Structured generation', slug: 'tutorial/structured' },
						{ label: '4. Editing contexts with splice', slug: 'tutorial/splice' },
						{ label: '5. Speculation', slug: 'tutorial/speculate' },
						{ label: '6. Loops, functions, and budgets', slug: 'tutorial/budgets' },
						{ label: '7. Precision types', slug: 'tutorial/precision' },
					],
				},
				{
					label: 'Reference',
					items: [
						{ label: 'Syntax', slug: 'reference/syntax' },
						{ label: 'Types', slug: 'reference/types' },
						{ label: 'Linearity rules', slug: 'reference/linearity' },
						{ label: 'Context operations', slug: 'reference/contexts' },
						{ label: 'The planner', slug: 'reference/planner' },
						{ label: 'Precision layer', slug: 'reference/precision' },
						{ label: 'Information flow', slug: 'reference/information-flow' },
						{ label: 'Security policy', slug: 'reference/policy' },
						{ label: 'CI gate', slug: 'reference/ci' },
						{ label: 'Builtins', slug: 'reference/builtins' },
						{ label: 'CLI', slug: 'reference/cli' },
						{ label: 'Engines', slug: 'reference/engines' },
						{ label: 'Hosted models', slug: 'reference/providers' },
						{ label: 'Limitations and roadmap', slug: 'reference/limitations' },
					],
				},
				{ label: 'Cookbook', items: [{ autogenerate: { directory: 'cookbook' } }] },
				{ label: 'Research and motivation', slug: 'research' },
				{ label: 'Error index', items: [{ autogenerate: { directory: 'errors' } }] },
			],
		}),
	],
});
