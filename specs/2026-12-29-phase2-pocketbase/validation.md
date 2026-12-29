# Validation

<!-- Cada VAL referencia el/los REQ que valida. ALL conserva su significado: es una validación transversal aplicable a todos los REQ. El validator marca checkboxes solo con evidencia real. Resultado final por VAL: PASS / FAIL / PARTIAL / NOT EXECUTED. -->

## Automated checks

### VAL-001 (REQ-001) — Health de la VPS

- [ ] `https://<subdominio>/api/health` responde 200 desde local y el servicio systemd está activo (`systemctl status pb-*`).

### VAL-002 (REQ-002) — Reglas de colecciones

- [ ] curl sin token: POST a `rooms` → 400/401/403; GET list auth-only → 401.
- [ ] curl con token de user A: escribir room_player de user B → bloqueado (regla).
- [ ] curl con token: crear sala y room_player propios → 200/201.

### VAL-003 (REQ-003) — Tests del auth store

- [ ] `pnpm test` pasa con los tests del auth store (login ok, credenciales inválidas, logout).

### VAL-004 (ALL) — Typecheck, lint, format, build

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm build` exit 0.

## Manual checks

### VAL-005 (REQ-003) — Walkthrough de auth

- [ ] Registro de usuario nuevo desde `/login`, recarga de página mantiene sesión, logout limpia estado y bloquea acciones auth-only.
- [ ] Login con credenciales inválidas muestra error; con válidas entra.

### VAL-006 (REQ-004) — Realtime dos navegadores

- [ ] Dos navegadores suscritos a la colección demo ven cambios en < 1 s (verificado con DevTools MCP).
- [ ] Corte breve de red (offline/online) reconecta sin listeners duplicados (verificar una sola actualización por evento).

### VAL-007 (REQ-001, REQ-003) — Producción

- [ ] Login real funcionando en https://beer-truck-race.netlify.app contra la VPS.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |
| VAL-006 | NOT EXECUTED | -         |
| VAL-007 | NOT EXECUTED | -         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `validated`.
