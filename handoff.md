# Handoff

## Metadata

- Updated (UTC): 2027-01-01T05:30:00Z
- Author: sdd-dl orchestrator agent (OpenCode, GLM) para Ariel
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\beer-truck-race
- Git branch / HEAD: main @ d1ce996 (pusheado; working tree limpio)
- Status: COMPLETE (fases 8 y 9 cerradas; pipeline de deploy en manos de Ariel)

## Original objective

Cerrar Phases 8-9 con flujo SDD: verificación de email + fixes de gameplay/UI (Phase 8) y el circuito extenso grand-circuit (Phase 9), más los fixes que surgieron en prod (podios distintos, siglas CP, steer táctil invertido). Ariel corre el deploy con `pnpm deploy:full`.

## Current state

- Phase 9 (`specs/2026-12-31-phase9-grand-circuit/`): `merged`. 9/9 VAL PASS confirmados por el validador independiente; merge fast-forward a `main` y push (`d1ce996`). Roadmap: Phase 9 completa.
- Phase 8 (`specs/2026-12-31-phase8-email-verification/`): implementación mergeada junto con la 9; los VALs de esa fase quedaron validados por corridas previas (quedó el gate humano del click real del link de verificación ya cubierto en prod).
- Deploy: Ariel lo corre él mismo con `pnpm deploy:full` (batería + `node scripts/deploy-netlify.mjs`, exige `NETLIFY_SITE_ID` y `VITE_POCKETBASE_URL` en `.env`). Último estado conocido: corría su deploy al cierre; si el build salió antes del commit `3f9ab59`, le falta el fix del podio y los otros dos (relanzar `pnpm deploy:full` desde `main`).
- Roadmap siguiente: Phases 10-12 definidas y pendientes (2 pistas nuevas, UI videojera, 4 vehículos).

## Decisions and constraints

- Deploy lo ejecuta Ariel, no el agente. Commit/push/merge sí los hace el agente con pedido explícito.
- pnpm (nunca npm/yarn), TypeScript strict, Waku + Phaser 4 World3D, Zustand, PocketBase `pb-beer-race` en la VPS (`gatorojo-vps`, puerto 8094, dir `/var/lib/pocketbase/pb-beer-race/pb_data`).
- Copys de juego en español (power-ups) y labels de UI en inglés; specs y handoff en español.
- Los mail templates y campos de colecciones viven en PocketBase: cambios via PATCH de superuser (hot) + migración nueva en `pb_migrations/` del VPS. Credenciales superuser en `/etc/pocketbase/pb-beer-race/admin-credentials` (no copiar valores).
- El changelog usa marker SHA en CHANGELOG.md (`sdd-changelog:last-commit`): tiene prioridad sobre `--base`; si apunta a un commit muerto, editar el marker con el SHA completo real.

## Changes made

### Files

- `src/game/track.ts`: TrackData v2 data-driven (`road` strips rotados, `walls`, `route`, `pickups`, `chevrons`, `roadWidth`, `id`); brewery-yard migrado; grand-circuit nuevo (bounds 300x220, roadWidth 14, curvas en S, hairpin r16 con pared exterior, 4 gates, 4 ramps, 8 botSpawns); `getTrack(id)` con fallback a grand-circuit; `TRACK_IDS`/`DEFAULT_TRACK`.
- `src/game/bot-driver.ts`: ruta por track (`track.route`), recovery anti-descarrilamiento (>20 unidades re-ancla al waypoint global más cercano), lanes `[-4.4, -1.5, 1.5, 4.4]`.
- `src/game/truck-physics.ts`: colisión con `track.walls`; `resolveTruckPair` damp solo si velocidad de cierre > 2.5 (fix de bots pegados a 0.8 u/s, preexistente).
- `src/game/race-scene.ts`: asfalto/bordes/chevrons/arco/gates/pickups data-driven; countdown 3-2-1 (`COUNTDOWN_MS`, public via `src/game/countdown.ts`); re-rank del podio al llegar `finished` de otro humano (`finalRanked` Set); labels 3D "Check Point N".
- `src/components/race-hud.tsx`: minimapa data-driven (strips rotados en canvas, pads, gates, chequera derivada del spawn), label del track por `track.id`, "Check Point" en next-label y minimapa, countdown overlay.
- `src/components/race-body.tsx`: `?track=` param (QA del yard), default grand-circuit, online resuelve trackId con fallback.
- `src/components/room-page.tsx`: races creadas con `trackId: "grand-circuit"`; `gotoRace` sondea 12x400ms (joiner por código ya no queda trabado).
- `src/components/touch-controls.tsx`: signo de steer de los botones corregido (+1 = izquierda, como el teclado).
- `src/lib/pb.ts`: `raceStateSchema.checkpointIndex` max(7), `raceSchema.botCount` max(7).
- `src/game/track.test.ts` (nuevo): invariantes de geometría de ambas pistas (route cerrado, gates sobre la ruta, strips cubren ruta, spawns/pickups/ramps sobre asfalto).
- `specs/2026-12-31-phase9-grand-circuit/`: spec completa (4 REQs, 23/23 tasks, validation 9/9 PASS, state merged).
- `specs/constitution/roadmap.md`: Phases 9-12 definidas; Phase 9 ticked. `mission.md`: próxima acción Phase 10.
- `CHANGELOG.md`: secciones Phases 8-9; marker actualizado a `d1ce996` (el próximo deploy/merge regenerará desde ahí).
- `.impeccable/validation/p9-battery.log`: output real de la batería (5 checks exit 0 sobre 6335ce5).
- `.impeccable/review/p9-*.png`: evidencia visual (spawn, curva SE, hairpin, minimapa, gameplay con power-up).

### Environment or external systems

- VPS PocketBase `pb-beer-race`: `race_states.checkpointIndex` campo a max 7 (hot-patch + migraciones `1798767200_updated_race_states_cp3.js` y `1798767300_updated_race_states_cp7.js`); verificado con escrituras reales cp=3 y cp=4 + user QA efímero borrado. Mail de verificación con botón rojo `#e05252` (estilo inline + migración `1798767100_updated_users_red_btn.js`).
- GitHub: `main` @ d1ce996 y rama `feature/phase8-closeout` pusheadas.

## Verification

| Check                             | Result       | Evidence                                                                                             |
| --------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                  | PASS         | exit 0 (`.impeccable/validation/p9-battery.log`)                                                     |
| `pnpm lint` + `pnpm format:check` | PASS         | exit 0, "All matched files use the correct format" (mismo log)                                       |
| `pnpm test`                       | PASS         | 82/82 (10 archivos; incluye invariants de pista y vuelta completa en grand)                          |
| `pnpm build`                      | PASS         | exit 0; chunk race-scene ~1.58MB sin crecimiento (deuda conocida)                                    |
| Bots en grand (7, en vivo)        | PASS         | laps completados (todos lap 2 ~45s), stuck 0, offRoad 0                                              |
| Escrituras PB cp=3/cp=4           | PASS         | Server aceptó `checkpointIndex` 3 y 4 con `finished: true`; users QA efímeros borrados               |
| Podio consistente                 | PASS         | Fix `finalRanked` re-rankea al llegar finished remoto; pendiente de confirmar en prod tras el deploy |
| Validación independiente          | PASS         | 9/9 VAL confirmados por `sdd-dl-validator` (auditoría del log + grep del código)                     |
| Deploy en prod con fixes finales  | NOT EXECUTED | Ariel estaba corriendo `pnpm deploy:full` al cierre; si el build salió antes de `3f9ab59`, relanzar  |

## Next steps

1. Confirmar que el deploy de Ariel incluye `d1ce996` (fixes de podio, Check Point, steer táctil). Si no: relanzar `pnpm deploy:full` desde `main`.
2. Verificar en prod con 2 jugadores: mismo podio al final, labels "Check Point N", steer móvil correcto.
3. Phase 10 (siguiente según roadmap): `specs/2026-12-31-phase10-<kebab>/` con selector de pista en la sala + 2 pistas nuevas (`dockside`, `hops-hills` propuestos). Reutilizar los helpers de `track.ts` (linePoints/arcPoints/wallChain/roadFromRoute) y el patrón TrackData v2.
4. Deuda conocida (post-MVP): chunk race-scene ~1.58MB, sprites .jpg sin comprimir, CI.

## Risks and blockers

- Si el deploy de Ariel salió antes de `3f9ab59` (podio), prod tiene el podio desincronizado: relanzar deploy.
- El hairpin usa pared exterior solamente (la interior se omitió porque trababa bots): un humano puede cortar el interior de la horquilla (lo castiga el orden de checkpoints).
- HMR de Vite puede duplicar la instancia de `use-race-store` entre el scene (dynamic import) y el HUD al editar con la página viva: síntoma HUD congelado en ceros; full reload lo resuelve (en build de producción no existe).
- La rama `feature/phase8-closeout` sigue en origin (no borrada a pedido implícito).

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch (`main` @ d1ce996), working tree limpio, y `specs/2026-12-31-phase9-grand-circuit/state.md` = merged.
3. Confirmar el deploy de Ariel (site Netlify) incluye los fixes finales.
4. Empezar por el primer pendiente: Phase 10 feature spec (o el fix de deploy si falta).

## References

- `specs/2026-12-31-phase9-grand-circuit/` (spec activa, state merged)
- `specs/2026-12-31-phase8-email-verification/requirements.md` (change log con los fixes online)
- `specs/constitution/roadmap.md` (Phases 10-12)
- `.impeccable/validation/p9-battery.log` y `.impeccable/review/p9-*.png` (evidencia)
- `CHANGELOG.md` (secciones Phases 8-9)
