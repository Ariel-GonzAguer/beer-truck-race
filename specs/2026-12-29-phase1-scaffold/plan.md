# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan. -->

## TASK-001 (REQ-001) â€” Init del proyecto

- [x] 1.1. `git init` + `.gitignore` (node_modules, dist, .env, .netlify).
- [x] 1.2. Scaffold Waku con TypeScript vÃ­a pnpm (dependencias: waku, react, react-dom; dev: typescript, @types/react, @types/react-dom).
- [x] 1.3. Instalar `phaser` y `zustand`.
- [x] 1.4. Configurar `tsconfig.json` strict + paths.
- [x] 1.5. Estructura de directorios por convenciÃ³n: `src/routes`, `src/components`, `src/game`, `src/stores`, `src/lib`.
- [x] 1.6. Commit inicial `chore: scaffold waku + phaser + zustand` (solo si Ariel lo pide).

## TASK-002 (REQ-001, REQ-004) â€” Escena demo Phaser + store Zustand

- [x] 2.1. `src/game/` con escena demo: fondo, sprite placeholder, fÃ­sica arcade y resize handler.
- [x] 2.2. Componente `GameCanvas` (client-only) que monta Phaser con config responsive (Phaser.Scale.FIT).
- [x] 2.3. Store `useGameStore` (Zustand) con un estado demo (p. ej. velocidad o score) y acciones.
- [x] 2.4. PÃ¡gina demo en `src/routes/` que consume el store y muestra su estado sobre el canvas.
- [x] 2.5. Cursor/drag mÃ³vil no bloquea el juego: touch handlers correctos.

## TASK-003 (REQ-002) â€” Tooling de calidad

- [x] 3.1. Instalar oxlint + oxfmt como devDependencies y scripts `lint`, `format`, `format:check`.
- [x] 3.2. Correr oxfmt --write sobre todo el repo.
- [x] 3.3. Corregir lo que oxlint marque; dejar lint limpio.
- [x] 3.4. `tsconfig` strict pasa typecheck.

## TASK-004 (REQ-003) â€” Build y deploy Netlify

- [x] 4.1. `pnpm build` (waku build) pasa en local.
- [x] 4.2. Configurar deploy: `netlify.toml` + wrapper serve.js si el plugin Waku-Netlify lo requiere.
- [x] 4.3. Crear sitio en Netlify y deploy inicial (CLI, cuenta de Ariel; pedir login si hace falta).
- [x] 4.4. Verificar preview renderiza la demo en mobile viewport (390x844) y desktop.

## TASK-005 (REQ-001) â€” Smoke test Vitest

- [x] 5.1. Instalar Vitest + @testing-library/react.
- [x] 5.2. Smoke test del store Zustand (estado inicial + acciÃ³n).
- [x] 5.3. Script `test` en package.json pasando.
