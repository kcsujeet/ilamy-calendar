# @ilamy/calendar — Solid 2.0 + Vite Example

Demonstrates `@ilamy/calendar/solid` across three configurations inside `src/components/`:
- `plain-css/` — `@ilamy/calendar/styles.css` + `--ilamy-*` token overrides (`plain-css-calendar.css`) and dark toggle
- `unstyled/` — raw `unstyled` output (strips visual theme styles while preserving structural `base.css` layout)
- `tailwind-custom-slots/` — Tailwind CSS v4 token auto-bridging + toggleable Solid 2.0 reactive `slots.event` (`event-chip.tsx`) and `slots.eventForm` (`event-form.tsx`)

## Run

```bash
bun install
bun run dev
```

> Inside this monorepo, `@ilamy/calendar` points to `file:../../packages/calendar`. Outside this repo, replace it with `"^4.0.0"`.

- `src/styles.css` imports `@ilamy/calendar/styles.css` once before `@import 'tailwindcss';` (`tailwindcss` is optional).
- Docs: [https://ilamy.dev/docs/introduction](https://ilamy.dev/docs/introduction)
