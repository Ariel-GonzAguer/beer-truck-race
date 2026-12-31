# Validation

## Automated checks

### VAL-001 (ALL) — Calidad

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build` pasan.

## Manual checks

### VAL-002 (REQ-001) — Flujo de verificación end-to-end

- [ ] Cuenta nueva real: registro → correo recibido desde `no-reply@gatorojolab.com` → click en "Verify email" → `/verify` confirma → login funciona.
- [ ] `/verify` con token inválido: error claro con CTA a `/login`.

### VAL-003 (REQ-002) — Login sin verificar

- [ ] Intento de login de cuenta sin verificar muestra el mensaje específico con CTA "Re-send verification email"; el reenvío confirma "Check your inbox".

### VAL-004 (REQ-003) — Carrera con 1 humano + bots

- [ ] Sala nueva con `botsFill`, host solo: botón "Start race" habilitado; la carrera arranca y se juega.

### VAL-005 (REQ-004) — Craft Brewpub en todas las pantallas

- [ ] `pnpm typecheck` y `pnpm lint` y `pnpm build` pasan tras el rediseño.
- [ ] Capturas desktop 1280×800 y móvil 390×844 de /, /login, /lobby, /profile y /verify guardadas en `.impeccable/review/` con p8-ui-*.png, sin overflow horizontal en móvil.
- [ ] Todos los data-testid listados en REQ-004 siguen presentes (grep en los archivos rediseñados).
- [ ] Copys de power-ups en / y PRODUCT.md coinciden con `powerups.ts` (turbo +50% 3s, bolas de malta, charco hacia atrás, crecimiento x2 4s).

### VAL-006 (REQ-005) — Gameplay urgente verificado

- [ ] Joystick táctil: el vector compartido (steer/throttle) acelera y gira el carro en el navegador (trails).
- [ ] Colisiones: humano-bot y bot-bot se separan a 2.4 (= 2 × TRUCK_RADIUS) y nunca se atraviesan (trails).
- [ ] Malta: hit sobre un bot congela su state 0.5s (502ms medidos) con tint; remotos congelan interpolación; humano neutralizado si una bomba lo golpea.
- [ ] Ningún carro da vueltas extra tras terminar: bot parked congelado en un solo spot (test), humano local parado en la meta, remotos congelados.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |

## Evidencia de infraestructura (previa al código, ya ejecutada)

- Dominio `gatorojolab.com` verificado en Nightmail: `verificationStatus SUCCESS`, `dkim SUCCESS` (3 CNAMEs, TXT `_nightmail`, MX `reply.`).
- Correo real de verificación recibido en inbox de prueba: from `Beer Truck Race <no-reply@gatorojolab.com>`, subject "Verify your Beer Truck Race email", SPF/DKIM/DMARC PASS.
- Gate `authRule: "verified = true"`: login público sin verificar devuelve 403 "The request doesn't satisfy the collection requirements to authenticate." (con superuser token bypassea, por eso la prueba se hace sin auth header).

## Definition of done

- Todos los VAL PASS con evidencia, 0 BLOCKING, changelog actualizado, estado `validated` y merge.
