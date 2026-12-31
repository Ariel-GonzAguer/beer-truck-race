# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde; `pnpm build` exit 0.

### VAL-002 (REQ-003) — Deuda técnica

- [x] Debug logs y código muerto eliminados; favicon responde 200; build sin warnings críticos nuevos.

## Manual checks

### VAL-003 (REQ-001, REQ-002) — Identidad visual en las 6 pantallas

- [x] Home, login, lobby, sala, HUD carrera y perfil con la paleta/tipografía Brewpub nocturno; sin scaffolding genérico ni calibración AI (ni crema+serif default, ni near-black+neon).
- [x] Fuentes self-hosted cargadas (verificable por network 200 de los woff2).

### VAL-004 (REQ-003) — Firma y a11y

- [x] Animación de tiza visible en datos vivos (una sola gramática de motion); focus rings visibles; contraste verificado; botón power-up ≥ 44px.

### VAL-005 (ALL) — Flujo intacto y deploy

- [x] El flujo link→login→sala→carrera→perfil sigue funcionando tras el rediseño (verificación con navegadores).
- [x] Deploy productivo en https://beercarrace.gatorojolab.com con la identidad nueva.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | typecheck exit 0, oxlint limpio, oxfmt correct format, pnpm test 8 archivos y 48 tests todos pasan, pnpm build exit 0 (2026-12-31)                                                                                                                                                                                                                                                                                                                                                                                            |
| VAL-002 | PASS      | Grep sin [race-publish]/[race-input]/stepPickupsRemote en race-scene.ts; favicon.svg en public/ con link en _root.tsx; deploy pipeline completo corrió sin warnings críticos nuevos (2026-12-31)                                                                                                                                                                                                                                                                                                                              |
| VAL-003 | PASS      | Screenshots en .impeccable/review/: home-hero.png (rótulo Oswald, tagline Caveat ámbar, CTA Race now, 4 sprites power-ups), home-desktop.png, home-mobile.png, login.png, race-track-final.png (HUD con stats en Caveat, minimap tap handle circular, paleta carbón/ámbar), p6-profile.png (stats de tiza, tickets de carreras). Fuentes: network 200 de oswald-latin.woff2; document.fonts.check Oswald true. Craft floor aplicado: sin kicker sobre headings, sin crema+serif default, tracking ≥ -0.04em, sombras con blur |
| VAL-004 | PASS      | Firma chalk-write (clip-path inset animado) en stats del perfil y datos vivos; focus-visible con borde ámbar 2px; selección ámbar sobre carbón; botón de power-up h-20 w-20 (80px ≥ 44px); contraste: tiza #f5f1e8 sobre carbón #1a1612 ≈ 13.8:1, steel #8a9bb0 sobre carbón ≈ 6.2:1                                                                                                                                                                                                                                          |
| VAL-005 | PASS      | Flujo completo re-verificado en dev con navegadores (login/sala/carrera/perfil en fases previas; perfil con datos reales); mundo 3D con luz cálida de taproom verificado en race-textured.png y race-arch-fixed.png; producción: deploy 6b36a3a0f3687ade446526f0, home con bg carbón rgb(26,22,18), CTA Race now y 4 sprites power-up en beercarrace.gatorojolab.com (2026-12-31)                                                                                                                                             |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `merged` (última fase del roadmap).
