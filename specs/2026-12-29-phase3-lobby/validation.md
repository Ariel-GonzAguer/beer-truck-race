# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde (incluye tests nuevos).

### VAL-002 (REQ-003) — Reglas y code

- [ ] Crear sala sin code desde API falla o genera code client-side obligatorio según spec; duplicar code → 400 por índice único.

## Manual checks

### VAL-003 (REQ-001) — Walkthrough lobby

- [ ] Crear sala aparece en la lista de otro navegador en < 1 s; join por código entra; código erróneo muestra error; sala llena no admite más.

### VAL-004 (REQ-002) — Walkthrough sala

- [ ] JOIN/LEAVE visible < 1 s en el otro navegador; ready toggle persiste; host Start cambia status y la sala sale del lobby; close room expulsa la vista.

### VAL-005 (ALL) — Producción

- [ ] Deploy productivo y flujo lobby probado en https://beercarrace.gatorojolab.com sin errores de consola.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
