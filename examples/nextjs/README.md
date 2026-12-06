# Next.js + ilamy Calendar Example

This example demonstrates how to integrate ilamy Calendar with Next.js 16 using the App Router.

## Key Integration Points

### 1. Client Component Directive

Since ilamy Calendar is a client-side component, you must use the `'use client'` directive:

```tsx
'use client'

import { IlamyCalendar } from '@ilamy/calendar/react'

export default function Calendar() {
  // ...
}
```

### 2. Stylesheet (`src/app/globals.css`)

Import `@ilamy/calendar/styles.css` **before** `@import 'tailwindcss';` in `src/app/globals.css` so Tailwind utilities sit in a higher cascade layer (no `@source` directive needed):

```css
@import '@ilamy/calendar/styles.css';
@import 'tailwindcss';
```

### 3. Peer Dependencies

Make sure to install React and React DOM (`tailwindcss` is optional — only needed for the Tailwind routes):

```bash
npm install react react-dom
# or
yarn add react react-dom
# or
pnpm add react react-dom
# or
bun add react react-dom
```

## Getting Started

1. **Install dependencies:**

```bash
npm install
# or
yarn
# or
pnpm install
# or
bun install  # Uses isolated installs (configured in bunfig.toml)
```

This will install:

- Next.js framework
- React and React DOM
- ilamy Calendar package
- Tailwind CSS v4

> **Note for Bun users:** This example uses [isolated installs](https://bun.com/docs/pm/isolated-installs) via `bunfig.toml` to avoid lockfile conflicts with parent directories.

2. **Run the development server:**

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun run dev  # Uses bunx to run Next.js with Bun
```

> **Note:** When using Bun, the scripts use `bunx` to ensure Next.js runs correctly with Bun's runtime. Other package managers (npm/yarn/pnpm) work normally.

3. **Open [http://localhost:3000](http://localhost:3000) in your browser.**

## Project Structure

```
nextjs/
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Root layout with route nav
│   │   ├── page.tsx                     # / (Plain CSS)
│   │   ├── unstyled/page.tsx            # /unstyled
│   │   ├── tailwind-radix/page.tsx      # /tailwind-radix
│   │   ├── tailwind-base-ui/page.tsx    # /tailwind-base-ui
│   │   ├── mui/page.tsx                 # /mui
│   │   └── globals.css                  # Global styles with Tailwind v4
│   └── components/
│       ├── plain-css/
│       ├── unstyled/
│       ├── tailwind-radix/
│       ├── tailwind-base-ui/
│       └── mui/
├── package.json
├── next.config.ts
└── tsconfig.json
```

## Notes

- The calendar component must be a client component (use `'use client'`)
- Works with both Pages Router and App Router
- Supports Next.js 16+ (App Router and Pages Router)
- Full TypeScript support included
- Tailwind CSS v4 uses `@import "tailwindcss"` in CSS (no config file needed)

## Learn More

- [ilamy Calendar Documentation](https://ilamy.dev/docs/introduction)
- [Next.js Documentation](https://nextjs.org/docs)
