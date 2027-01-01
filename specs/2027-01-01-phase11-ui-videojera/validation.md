# Validation

<!-- Cada VAL referencia el/los REQ que valida. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (ALL) — Batería

- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build` pasan

## Manual checks

### VAL-002 (REQ-001) — Landing y shell arcade

- [x] Hero retro/mariokart: sunburst giratorio, bandas a cuadros, título bloque 3D, item-boxes y botones chunky (sin sprites flotantes a pedido de Ariel)

### VAL-003 (REQ-002) — HUD race-feel

- [x] Velocímetro con aguja responde a la velocidad
- [ ] Flash "LAP N/3" al completar vuelta (implementado; confirmación visual pendiente en carrera real)
- [ ] Pop de posición al cambiar (verde/rojo) (implementado; confirmación visual pendiente)
- [ ] "GO!" con bounce al terminar el conteo (implementado; confirmación visual pendiente)

### VAL-004 (REQ-003) — Podio animado

- [ ] Medallas SVG con pop para el top 3 y entrada escalonada del podio (implementado; confirmación visual pendiente en un cierre de carrera)

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                         |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-001 | PASS      | Batería completa exit 0 en el working tree (typecheck/lint/format/test 125/build)                                                                                                                                                                                 |
| VAL-002 | PASS      | `.impeccable/qa-phase11-home-mk.png`: sunburst, bandas a cuadros, título bloque 3D, item-boxes y CTA chunky                                                                                                                                                       |
| VAL-003 | PARTIAL   | Speedo verificado en vivo (`.impeccable/qa-phase11-hud-speedo.png`, aguja a 0 y testid presente); lap-flash/pos-pop/GO implementados con batería verde, pendiente confirmación visual en carrera real (la ventana de 3 s no es capturable con la latencia del QA) |
| VAL-004 | PARTIAL   | Podio con medallas SVG implementado y batería verde; pendiente confirmación visual en un cierre de carrera                                                                                                                                                        |

## Definition of done

<!-- VAL-003/004 se cierran con la confirmación visual de Ariel en su próxima carrera; entonces state: validated + merged. -->
