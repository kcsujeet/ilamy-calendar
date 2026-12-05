# Architecture: Layer and Feature Boundaries

## Shared code lives in top-level shared folders (`config/`, `types/`, `utils/`, `lib/`), not in `features/`

- **A shared contract, helper, or domain type belongs in `packages/calendar/src/{config,types,utils,lib}/`.** Do not keep shared logic inside a vertical feature (`features/adapters/*` or `features/plugins/*`) and import it across features.
- **Zero relative cross-feature imports:** plugins in `features/plugins/*` import only top-level `types/`, `utils/`, and `lib/` (or self-reference `@ilamy/calendar`) — never React or `features/adapters/*`, enforced by `biome.json` `noRestrictedImports`.
- **Minimize logic sharing between features.** A plugin owns its own plugin-specific UI and helpers; shared calendar engine primitives belong in `lib/`, `utils/`, or `types/`.
- **Do not widen `@ilamy/calendar`'s public root entry just to share an internal helper** when internal `lib/`, `utils/`, or `types/` already serves internal modules.

## Fractal layout (`packages/calendar/src/`)

Each module follows unidirectional imports: **`{config,types,utils,lib}` -> `features/{adapters,plugins}`**:

- `lib/` holds the pure engine (`controller/`, `interactions/`, `layout/`, `plugins/`, `view-models/`) plus the internal Preact renderer (`renderer/`).
- `features/` holds independent vertical features (`adapters/{react,vue,svelte,solid,angular}` and `plugins/{recurrence,agenda,year,ical,drag-to-create}`).
- No barrel re-export files: import each module directly.

When a shared file needs feature code, it belongs in the feature: move it there rather than importing upward.
