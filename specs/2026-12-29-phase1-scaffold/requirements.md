# Requirements

## Scope

Scaffold del proyecto beer-truck-race: Waku + TypeScript + pnpm con Phaser client-only, Zustand integrado, tooling oxlint/oxfmt, Vitest configurado, build y deploy preview en Netlify, y un layout responsive mobile-first con una página demo que monta una escena Phaser funcional. No incluye backend, auth, ni lógica de juego real (eso llega en fases 2+).

## Requirements

### REQ-001 — Proyecto Waku + TypeScript + pnpm con Phaser y Zustand

El proyecto se inicializa con pnpm, Waku como metaframework y TypeScript strict. Phaser se monta client-only (sin SSR) en una escena demo 3D (World3D), y un store de Zustand queda integrado y consumido desde la página demo.

**Acceptance criteria**:

- [ ] `pnpm install` completa sin errores en un checkout limpio.
- [ ] `pnpm dev` levanta Waku con HMR sin errores.
- [ ] La página demo monta la escena Phaser demo 3D sin errores en consola.
- [ ] Un store Zustand (`src/stores/`) se consume desde la página demo y su estado se refleja en la UI.
- [ ] La estructura de directorios sigue las convenciones de tech-stack.md (`src/routes`, `src/components`, `src/game`, `src/stores`, `src/lib`).
- [ ] `git init` con `.gitignore` (node_modules, dist, .env) y commit inicial del scaffold.

### REQ-002 — Calidad: oxlint + oxfmt + typecheck

El lint corre con oxlint, el formato con oxfmt, y el typecheck con tsc strict. Los tres comandos existen como scripts de package.json y pasan.

**Acceptance criteria**:

- [ ] `pnpm lint` (oxlint) pasa sobre el proyecto sin errores.
- [ ] `pnpm format:check` (oxfmt) pasa con el formato aplicado.
- [ ] `pnpm typecheck` (tsc --noEmit) pasa sin errores.

### REQ-003 — Build local y deploy preview en Netlify

`pnpm build` (waku build) completa sin errores y el proyecto se despliega a Netlify con un preview accesible que renderiza la página demo, usando la configuración Waku-on-Netlify conocida (netlify.toml + wrapper serve.js si aplica).

**Acceptance criteria**:

- [ ] `pnpm build` completa sin errores en local.
- [ ] El sitio existe en Netlify y el deploy preview renderiza la página demo.
- [ ] La configuración de deploy (`netlify.toml`, y wrapper si aplica) queda versionada en el repo.

### REQ-004 — Layout responsive mobile-first con demo Phaser 3D

El shell es mobile-first, usable a 390×844 sin overflow horizontal, y el canvas de Phaser escala correctamente en resize en mobile y desktop. La demo muestra un mundo 3D (World3D de Phaser 4, WebGL) con un camión y cámara persecutora.

**Acceptance criteria**:

- [ ] La página demo es usable a 390×844 sin scroll horizontal ni elementos cortados.
- [ ] El canvas Phaser hace fit/resize responsivo al cambiar el tamaño de la ventana o rotar el dispositivo.
- [ ] A 1920×1080 el juego se ve centrado, sin distorsión de pixel ratio.
- [ ] `viewport-fit=cover` y safe-area insets respetados para notch.
- [ ] La demo renderiza un mundo 3D (piso, camión con ruedas, luz) con cámara que sigue al camión; sin errores en consola.

## Assumptions

- El sitio de Netlify se crea en la cuenta de Ariel con la CLI ya autenticada; si no hay sesión, se pide login puntual.
- Phaser 3.90+ y Zustand v5 sobre React 19 (versión estable actual de Waku).
- Node 22 en local y en Netlify.
- La escena demo es mínima (fondo + sprite placeholder + controles básicos); su arte final con nano banana llega en fases 4/6.

## Open questions

- Ninguna abierta que bloquee la aprobación.

## Clarifications

- Clarification gate ejecutado: hallazgos BLOCKING todos resueltos (0 pendientes). Waku-on-Netlify tiene patrón conocido (netlify.toml + wrapper) documentado en las skills del entorno; se asume aplicable y se verifica en TASK-004. El commit inicial de git se incluye en el alcance de la fase (precondición del flujo SDD para merge futuro) y la aprobación de esta spec lo cubre.

## Change log

- 2026-12-29 (pre-aprobación, spec abierta): Ariel pidió el juego en 3D. La constitución se actualiza: carrera 3D con World3D de Phaser 4 (WebGL) en lugar de 2D top-down. La demo de la fase 1 pasa de escena 2D a una demo 3D (mundo con camión, cámara persecutora). REQ-001 y REQ-004 se reescriben en consecuencia.

## Decisions

- Waku elegido como metaframework por rutas + HMR + deploy simple a Netlify, según decisión de constitución.
- Phaser client-only para evitar problemas de SSR; el canvas se monta en un componente con montaje en cliente.
- Vitest se deja cableado en esta fase con un smoke test del store, para que las fases 2+ tengan el harness listo.
- Estado global con Zustand (no React Query): estado de sesión/juego, no caché de servidor.

## Context

- Primera fase del roadmap; la rama base es `main` (repo nuevo tras git init).
- El arte del juego se generará con nano banana (fases 4/6); en esta fase solo placeholders.
- Mobile-first obligatorio: la demo ya debe verse bien en 390×844.
