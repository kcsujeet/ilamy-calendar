# @ilamy/calendar — Angular 22 Standalone Example

Demonstrates `@ilamy/calendar/angular` (`<ilamy-calendar>` Custom Element + Signals) across three configurations inside `src/app/components/`:
- `plain-css/` — `@ilamy/calendar/styles.css` + `--ilamy-*` token overrides (`plain-css-calendar.component.css`) and dark toggle
- `unstyled/` — raw `unstyled: true` output (strips visual theme styles while preserving structural `base.css` layout)
- `tailwind-custom-slots/` — Tailwind CSS v4 token auto-bridging + toggleable custom `SlotMount` (`event-form.ts`) for `slots.eventForm`

## Run

```bash
bun install
bun run dev
```

> Inside this monorepo, `@ilamy/calendar` points to `file:../../packages/calendar`. Outside this repo, replace it with `"^4.0.0"`.

- `src/styles.css` imports `@ilamy/calendar/styles.css` once before `@import 'tailwindcss';` (`tailwindcss` is optional).
- Docs: [https://ilamy.dev/docs/introduction](https://ilamy.dev/docs/introduction)
