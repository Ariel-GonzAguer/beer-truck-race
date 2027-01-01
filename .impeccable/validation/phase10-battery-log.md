# Batería Phase 10 — 2027-01-01 (ronda 2, change log v2: hileras + líneas de borde)

Ambiente: Windows local, pnpm, Node. Rama `main`.

| Comando                                | Resultado                                                |
| -------------------------------------- | -------------------------------------------------------- |
| `pnpm typecheck`                       | PASS (exit 0)                                            |
| `pnpm lint` (oxlint)                   | PASS (exit 0)                                            |
| `pnpm format:check` (oxfmt, 115 files) | PASS (exit 0)                                            |
| `pnpm test` (vitest run)               | PASS (exit 0): 125 tests (12 agregados por TASK-008/009) |
| `pnpm build` (waku build)              | PASS (exit 0; warning de chunk size conocido)            |

## Cambios de la ronda 2

- `TrackData.rows?: AABB[]`: 11 hileras de lúpulo a lo largo de z en el infield de `hops-hills`, fuera del asfalto (invariante en tests).
- `TrackData.edgeLines: RoadStrip[]`: líneas de borde continuas derivadas de la route (polyline simplificada + offset a ambos lados) para las cuatro pistas; el render reemplaza al dibujado por-strip que cortaba en juntas.
- `stepTruck`: freno fuerte dentro de hileras (`ROW_SPEED_KEEP = 0.9` por frame, equilibrio ~2.1 u/s con acelerador; airborne lo ignora). Tests dedicados.
- `race-scene`: hileras como cadenas de cubos con textura completa por cara (`tex-hops-row`, sin luz para que el follaje lea brillante, altura 1.8); piso de `hops-hills` regenerado sin filas pintadas (el patrón del campo lo dan las cajas 3D); `obstacles: []` en `hops-hills` (sin cajas de madera en el infield).
- QA visual: `.impeccable/qa-phase10-hops-rows-v4.png` (follaje visible, líneas continuas), `-v3.png`, `-v2.png`.

## Ronda 1 (pre-change log v2)

Ver el log original en el historial y `.impeccable/validation/phase10-online-qa.md` (QA online real en las dos pistas nuevas: races `basj6mrhtebj6mg` y `afo0z9k9n30s31x` con race_results en PB).
