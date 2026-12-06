# @ilamy/calendar Examples

Standalone starter and reference applications covering every supported framework, host router, CSS strategy, and component library for `@ilamy/calendar` v4.

## Directory

| Project | Stack | Included Reference Combinations |
| --- | --- | --- |
| [vite](./vite) | React 19 + Vite 8 | `plain-css/`, `unstyled/`, `tailwind-radix/`, `tailwind-base-ui/`, `stylex-radix/`, `mui/` |
| [nextjs](./nextjs) | React 19 + Next.js 16 (App Router routes) | `plain-css/`, `unstyled/`, `tailwind-radix/`, `tailwind-base-ui/`, `mui/` |
| [astro](./astro) | React 19 + Astro 7 (`client:only="react"` pages) | `plain-css/`, `unstyled/`, `tailwind-radix/`, `tailwind-base-ui/`, `mui/` |
| [vue](./vue) | Vue 3.5 + Vite 8 (`@ilamy/calendar/vue`) | `plain-css/`, `unstyled/`, `tailwind-reka-ui/` |
| [svelte](./svelte) | Svelte 5 + Vite 8 (`@ilamy/calendar/svelte`) | `plain-css/`, `unstyled/`, `tailwind-bits-ui/` |
| [solid](./solid) | Solid 2.0 + Vite 8 (`@ilamy/calendar/solid`) | `plain-css/`, `unstyled/`, `tailwind-custom-slots/` |
| [angular](./angular) | Angular 22 standalone (`@ilamy/calendar/angular`) | `plain-css/`, `unstyled/`, `tailwind-custom-slots/` |

## Looking for a Specific Combination?

- **Next.js + MUI** → [examples/nextjs/src/components/mui](./nextjs/src/components/mui) & [examples/nextjs/src/app/mui/page.tsx](./nextjs/src/app/mui/page.tsx)
- **Next.js + Tailwind + Base UI** → [examples/nextjs/src/components/tailwind-base-ui](./nextjs/src/components/tailwind-base-ui) & [examples/nextjs/src/app/tailwind-base-ui/page.tsx](./nextjs/src/app/tailwind-base-ui/page.tsx)
- **Astro + Tailwind + Base UI** → [examples/astro/src/components/tailwind-base-ui](./astro/src/components/tailwind-base-ui) & [examples/astro/src/pages/tailwind-base-ui.astro](./astro/src/pages/tailwind-base-ui.astro)
- **Vite + StyleX + Radix UI** → [examples/vite/src/components/stylex-radix](./vite/src/components/stylex-radix)
- **Vue 3.5 + Tailwind + Reka UI** → [examples/vue/src/components/tailwind-reka-ui](./vue/src/components/tailwind-reka-ui)
- **Svelte 5 + Tailwind + Bits UI** → [examples/svelte/src/components/tailwind-bits-ui](./svelte/src/components/tailwind-bits-ui)
- **Solid 2.0 + Tailwind + Custom Slots** → [examples/solid/src/components/tailwind-custom-slots](./solid/src/components/tailwind-custom-slots)
- **Angular 22 + Tailwind + Custom SlotMount** → [examples/angular/src/app/components/tailwind-custom-slots](./angular/src/app/components/tailwind-custom-slots)

## Quick Start

Each folder is a self-contained project with its own `package.json`, `bunfig.toml`, and `README.md`.

```bash
cd examples/vite   # or nextjs, astro, vue, svelte, solid, angular
bun install
bun run dev
```

To verify every example install, build, and live Playwright render from the repo root:

```bash
bun run verify:examples
```

> **Note for standalone copies:** Inside this monorepo, `@ilamy/calendar` points to `file:../../packages/calendar` so changes in `packages/calendar` are validated directly. When copying an example outside the repo, replace that dependency with `"^4.0.0"`.
