# Design: ilamy Calendar Website

The locked system for `apps/website` marketing pages (`/`, `/about`, `/pricing`, `/support`) and shared shell.

## System
- Genre: modern-minimal
- Shape of the first page: Workbench
- Theme: Cobalt (dealt 3/3, seed `open-source-multi-framework-calendar-library-6c7a·c7f8c6e9·2026-12-18·r0`)
- Axes: light/grotesk-sans/cool · posture: restrained · modes: light+dark

## Tokens
`apps/website/src/styles/tokens.css` is the source of truth:
- Paper: `oklch(98.6% 0.005 250)` (`-2`: `96.2%`, `-3`: `93%`) · dark: `15%` (`-2`: `18.5%`, `-3`: `22%`)
- Ink: `oklch(21% 0.028 262)` (`-2`: `36%`, muted: `48%`) · dark: `94%` (`-2`: `80%`, muted: `68%`)
- Rule: `oklch(90% 0.009 252)` (`-2`: `83%`) · dark: `29%` (`-2`: `37%`)
- Accent: `oklch(52% 0.19 258)` (cobalt; dark: `60% 0.16 258`), `--color-accent-ink`: `oklch(98.6% 0.005 250)`
- Graphite band/code plate: `oklch(21% 0.024 262)` (`-2`: `26.5%`), ink `oklch(93% 0.010 250)`
- Fonts: `"Familjen Grotesk"` (display 500, 600), `"IBM Plex Sans"` (body 400, 500), `"JetBrains Mono"` (code/commands only)

## Controls
- Primary: cobalt keycap (`.hl-key--primary`), `--radius-input` (`6px`), `min-height: 46px`
- Secondary: paper keycap (`.hl-key`) or underlined link (`.hl-link`), matching radius and height

## Motion
- Character: crisp micro key-press (`--dur-micro: 120ms`, `--ease-out`), zero bounce, zero scroll parallax; all transitions collapse under `prefers-reduced-motion: reduce`.

## Exports
`apps/website/src/styles/tokens.css` bridged into Tailwind v4 & shadcn variables in `apps/website/src/styles/globals.css`.
