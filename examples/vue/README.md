# @ilamy/calendar — Vue 3.5 + Vite Example

Demonstrates `@ilamy/calendar/vue` across three configurations inside `src/components/`:
- `plain-css/` — `@ilamy/calendar/styles.css` + `--ilamy-*` token overrides (`plain-css-calendar.css`) and dark toggle
- `unstyled/` — raw `unstyled` output (strips visual theme styles while preserving structural `base.css` layout)
- `tailwind-reka-ui/` — Tailwind CSS v4 token auto-bridging + toggleable `reka-ui` Dialog in `#event-form` scoped slot (`event-form.vue`) + custom `#event` slot

## Run

```bash
bun install
bun run dev
```

> Inside this monorepo, `@ilamy/calendar` points to `file:../../packages/calendar`. Outside this repo, replace it with `"^4.0.0"`.

- `src/styles.css` imports `@ilamy/calendar/styles.css` once before `@import 'tailwindcss';` (`tailwindcss` is optional).
- Docs: [https://ilamy.dev/docs/introduction](https://ilamy.dev/docs/introduction)
