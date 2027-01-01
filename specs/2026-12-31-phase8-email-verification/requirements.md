# Requirements

## Scope

- Infra ya configurada y probada fuera del código (documentada en Decisions): dominio de envío `gatorojolab.com` verificado en Nightmail (SES), SMTP de PocketBase, template de verificación con link al frontend, `authRule: "verified = true"`.
- Código frontend que completa el flujo: página de confirmación del token y manejo de cuenta no verificada en el login.
- Fix del bug reportado: arrancar carrera con 1 humano + bots.

## Requirements

### REQ-001 — Página de verificación `/verify`

El juego debe tener la ruta `/verify` que confirma el email de un usuario a partir del token del correo.

**Acceptance criteria**:

- [ ] `https://beercarrace.gatorojolab.com/verify?token=<token>` llama `confirmVerification(token)` con el SDK de PocketBase.
- [ ] Estado "verifying" visible al entrar (sin contenido estático engañoso).
- [ ] Éxito: mensaje claro + CTA a `/login`.
- [ ] Token ausente/inválido/expirado: error claro + CTA a `/login` para pedir un correo nuevo.
- [ ] Identidad Brewpub nocturno (tokens del proyecto), sin scaffolding genérico.

### REQ-002 — Login con cuenta no verificada

El login debe explicar por qué falla cuando el usuario no verificó su email y ofrecer el reenvío.

**Acceptance criteria**:

- [ ] Ante fallo de login por cuenta no verificada (403 "doesn't satisfy the collection requirements"), el formulario muestra un mensaje específico con CTA "Re-send verification email".
- [ ] El reenvío llama `requestVerification(email)` y confirma "Check your inbox" (PB devuelve 204 sin revelar si el email existe).
- [ ] El error genérico de credenciales inválidas sigue mostrándose como hasta ahora.

### REQ-003 — Arrancar carrera con 1 humano + bots

La sala debe permitir iniciar la carrera cuando el grid completo llega a 2 corredores, contando bots.

**Acceptance criteria**:

- [ ] Con `botsFill` activo, el host puede iniciar con 1 humano + bots (grid >= 2).
- [ ] Con grid < 2, el botón queda deshabilitado y se muestra "Need at least 2 racers on the grid (humans or bots).".

### REQ-004 — Rediseño Brewpub de la UI de pantallas (ampliación 2026-12-31)

Las pantallas del flujo (landing, login, lobby, sala, perfil, /verify y header) deben compartir la identidad Brewpub nocturno con craft real: tokens propios, contraste ≥ 4.5:1, estados completos, responsive mobile-first, sin emoji como iconos ni placeholders genéricos.

**Acceptance criteria**:

- [ ] Todas las pantallas usan los tokens `--brewpub-*` y `--font-system`; sin fuentes self-hosted.
- [ ] Contraste de textos y placeholders ≥ 4.5:1 sobre carbón (incluye danger y steel).
- [ ] Sistema de iconos SVG propio con stroke consistente; cero emoji/glyphs en la UI.
- [ ] Estados vacíos, de error, de carga y disabled presentes en lobby, sala, login y perfil.
- [ ] Todos los `data-testid` existentes se conservan (cta-race, verification-sent, resend-verification, auth-error, lobby-error, room-list, room-row, header-user, room-code, seat-list, seat-row, seat-ready, ready-toggle, start-race, start-hint, room-status, profile-stats, stat-*, profile-results).
- [ ] Copy de power-ups en landing y PRODUCT.md coincide con la spec real de `src/game/powerups.ts` (turbo/bomba/charco/crecimiento).

### REQ-005 — Correcciones urgentes de gameplay (ampliación 2, 2026-12-31)

Ariel en sesión: control de carro tipo flechas/joystick (como el proyecto adn), los carros deben chocar entre sí y el impactado por malta debe detenerse 0.5s.

**Acceptance criteria**:

- [ ] En móvil el carro se maneja con un joystick virtual (estilo controlador de adn) más el botón de power-up existente; en desktop se mantiene WASD/flechas. El "hold & drag on the road" queda eliminado.
- [ ] Humano, bots y remotos se separan al solaparse (radio 2 × TRUCK_RADIUS) con bonk suave; nunca se atraviesan.
- [ ] El rival impactado por una bomba de malta se detiene 0.5s: bots dejan de stepear y tintan; remotos congelan su interpolación; el humano neutraliza input y speed=0 durante la ventana.
- [ ] Terminada la carrera, ningún carro sigue dando vueltas: bots terminados se apartan al infield y quedan estacionados (lap congelado en 3); humano local parado en la meta; remotos congelados.

## Assumptions

- Copy en inglés, consistente con el resto de la UI (el idioma global se revisa en la fase de UI).
- La página `/verify` no redirige automáticamente; muestra el resultado y deja el CTA al usuario.
- Ninguna dependencia nueva (usa el SDK `pb` existente del proyecto).

## Open questions

- Ninguno bloqueante.

## Clarifications

- **IMPORTANT resuelto**: la verificación obligatoria era una decisión de configuración de PB, no de código. Resuelto fuera del repo: `authRule: "verified = true"` en `users` + SMTP por Nightmail. Evidencia: login sin verificar devuelve 403 en la API pública; correo real recibido con SPF/DKIM/DMARC PASS.
- **OPTIONAL**: el proveedor SMTP elegido por Ariel fue Nightmail (descartado EcoSend por no ofrecer SMTP relay). Registrado como decisión, no como spec de código.

## Change log

- 2026-12-31: REQ-003 extendida durante el clarification gate: el bug de bots ya estaba implementado en la investigación (room-page.tsx); la spec lo formaliza con su AC para trazabilidad.
- 2026-12-31 (ampliación aprobada por Ariel en la sesión): se agrega REQ-004 "Rediseño Brewpub de la UI" que cubre el rediseño profundo pedido por Ariel para todas las pantallas (tokens, iconos SVG, estados, contraste, responsive) más la corrección del copy de power-ups. No invalida VALs existentes; agrega VAL-005. TASK-004 lo implementa.
- 2026-12-31 (fix fuera del alcance REQs, pedido por Ariel): las rampas de dir "s"/"n" no funcionaban porque `insideRamp` (src/game/jump.ts) orientaba el footprint siempre a lo largo de x, invertido respecto al slab visual rotado por dir. Fix: caja de detección orientada por dir + tests (61/61). Verificado en navegador: subida, crest, vuelo parabólico y aterrizaje en las 4 rampas.
- 2026-12-31 (fixes de online, evidencia en la DB de producción): (1) `raceSchema.botCount` tenía `max(6)` y PB permite 7: en salas de 8 el parse fallaba y todos corrían con 0 bots ("aparezco solo y 0"); fix a `max(7)`. (2) `race_states.checkpointIndex` (campo PB y `raceStateSchema`) tenía `max(2)` pero el tracker usa 3 legítimo (entre el último CP y el arco, y al terminar): los publishes del tramo final y del `finished` se rechazaban en silencio, las rivales desaparecían del ranking justo antes de la meta y su estado final nunca se propagaba ("no tuvo vueltas reconocidas y nunca terminó"); fix a `max(3)` en ambos lados + migración `1798767200_updated_race_states_cp3.js` (aplicada en caliente). (3) El joiner por código quedaba trabado en la sala: la navegación a la carrera era un fetch único que competía con la creación del race record; ahora `gotoRace` sondea hasta ~5s (12 intentos x 400ms). Evidencia: filas trabadas de `ap261/p4w46/tv876` con `finished=0` y sin `race_results`; escritura real de `checkpointIndex=3` aceptada por el server tras el fix. Verificación zod en vivo: `botCount:7` y `cpIndex:3` parsean OK.

## Decisions

- **SMTP**: Nightmail relay (`smtp.nightmail.dev:465`, usuario `apikey`, API key send-only `nm_...` limitada a `gatorojolab.com`). Descarte documentado de EcoSend: plataforma de marketing sin SMTP relay.
- **Remitente**: `Beer Truck Race <no-reply@gatorojolab.com>`; dominio verificado en Nightmail con 3 CNAMEs DKIM + TXT `_nightmail` + MX `reply.` en Cloudflare (DNS only). No toca el MX del apex (PrivateEmail).
- **Template de verificación**: link directo a `https://beercarrace.gatorojolab.com/verify?token={TOKEN}` (en lugar del dashboard de PB). `meta.appName` = "Beer Truck Race".
- **Gate de verificación**: `authRule: "verified = true"` en la colección `users` (esta versión de PB no tiene `verificationRequired`).
- **Arquitectura del grid**: `gridTotal = seats.length + botCount` en `room-page.tsx` reemplaza el guard silencioso `humanSeats < 2`.

## Context

- Versión de PB en VPS: schema con `meta.senderAddress` (sender en meta), templates en la colección (`verificationTemplate`), `authRule`, sin `mails` en settings. Los PATCH planos fallan silenciosamente en algunas keys: usar JSON anidado.
- Gotcha de pruebas: `pb-admin-vps` envía token de superuser y bypassea `authRule`; el gate se prueba contra la API pública sin auth header.
- Nightmail oculta links de correos a agentes (`hiddenContent`): la confirmación end-to-end se valida con un humano real.
