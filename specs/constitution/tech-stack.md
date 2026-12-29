# Tech Stack

## Language and runtime

- TypeScript 5.x strict sobre Node 22 LTS (build en Netlify usa Node 22).
- Sin backend propio: la lógica server es configuración de PocketBase (reglas + realtime).

## Framework

- **Waku** (metaframework React minimalista) para el shell: rutas, layout, HMR, deploy a Netlify.
- **Phaser 3** (≥ 3.90) como engine del juego, montado en un componente client (`client:load`).
- No usar Next.js (restricción del usuario).

## Database and storage

- **PocketBase** en la VPS del usuario, operado por el agente `vps-windows` por SSH (alias `gatorojo-vps`).
- Colecciones: `users` (auth), `rooms`, `room_players`, `races`, `race_results`, `player_stats`.
- Realtime por suscripciones de colección; tick de carrera ~12 Hz; interpolación client-side.
- Auth: email + password obligatoria.

## Styling

- Tailwind CSS v4 + CSS Modules donde haga falta lógica (convención del usuario).

## Testing

- Vitest para unidades (stores, matchmaking helper, power-up logic, física de colisiones pura).
- Testing Library para componentes del shell (login, lobby, HUD React).
- Validación manual de carrera con 2 navegadores (humanos) + bots para realtime.

## Key libraries

- `phaser` (engine del juego, client-only).
- `zustand` (estado global: auth, lobby/room, carrera, settings).
- `@tanstack/react-query` opcional NO: preferir Zustand + fetch directo contra la REST API de PocketBase.
- `pocketbase` (SDK JS oficial para auth, CRUD y realtime).
- `zod` para validar payloads entrantes de realtime y respuestas de API.

## Validation commands

- Typecheck: `pnpm typecheck` (tsc --noEmit)
- Tests: `pnpm test` (Vitest run)
- Lint: `pnpm lint` (oxlint)
- Format check: `pnpm format` (oxfmt --check)
- Build: `pnpm build` (waku build)

## Conventions

- pnpm como package manager (nunca npm/yarn).
- Directorios: `src/routes/**` (páginas Waku), `src/components/**` (UI React), `src/game/**` (Phaser: escenas, entidades, físicas), `src/stores/**` (zustand stores), `src/lib/**` (cliente PocketBase, helpers, schemas zod).
- Sprites y assets generados en `public/sprites/**` (PNG generados con nano banana).
- Convención de nombres: componentes PascalCase, stores `use-<name>.ts`, helpers camelCase.
- Schemas zod para todo payload de realtime y respuestas de API.
- Commits convencionales (feat:, fix:, docs:, chore:), nunca con atribución de AI.
- Lint con oxlint y format con oxfmt antes de confirmar cambios.
