# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pasan; `pnpm test` verde; `pnpm build` exit 0.

### VAL-002 (REQ-003) — Deuda técnica

- [ ] Debug logs y código muerto eliminados; favicon responde 200; build sin warnings críticos nuevos.

## Manual checks

### VAL-003 (REQ-001, REQ-002) — Identidad visual en las 6 pantallas

- [ ] Home, login, lobby, sala, HUD carrera y perfil con la paleta/tipografía Brewpub nocturno; sin scaffolding genérico ni calibración AI (ni crema+serif default, ni near-black+neon).
- [ ] Fuentes self-hosted cargadas (verificable por network 200 de los woff2).

### VAL-004 (REQ-003) — Firma y a11y

- [ ] Animación de tiza visible en datos vivos (una sola gramática de motion); focus rings visibles; contraste verificado; botón power-up ≥ 44px.

### VAL-005 (ALL) — Flujo intacto y deploy

- [ ] El flujo link→login→sala→carrera→perfil sigue funcionando tras el rediseño (verificación con navegadores).
- [ ] Deploy productivo en https://beercarrace.gatorojolab.com con la identidad nueva.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |

## Definition of done

- Todos los VAL en PASS con evidencia, 0 BLOCKING, changelog actualizado y estado `merged` (última fase del roadmap).
