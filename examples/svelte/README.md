# @ilamy/calendar — Svelte 5 + Vite Example

Demonstrates `@ilamy/calendar/svelte` across three configurations inside `src/components/`:
- `plain-css/` — `@ilamy/calendar/styles.css` + `--ilamy-*` token overrides (`plain-css-calendar.css`) and dark toggle
- `unstyled/` — raw `unstyled: true` output (strips visual theme styles while preserving structural `base.css` layout)
- `tailwind-bits-ui/` — Tailwind CSS v4 token auto-bridging + toggleable `bits-ui` Dialog in `slots.eventForm` (`event-form.svelte`)

## Run

```bash
bun install
bun run dev
```

> Inside this monorepo, `@ilamy/calendar` points to `file:../../packages/calendar`. Outside this repo, replace it with `"^4.0.0"`.

- `src/styles.css` imports `@ilamy/calendar/styles.css` once before `@import 'tailwindcss';` (`tailwindcss` is optional).
- Docs: [https://ilamy.dev/docs/introduction](https://ilamy.dev/docs/introduction)
