# Requirements

## Scope

Polish final de la identidad "Brewpub nocturno" (elección de Ariel vía roll impeccable): sistema visual completo (paleta carbón/ámbar/tiza/acero, tipografía de rótulo condensado + mono de tiza, fuentes self-hosted), rediseño de las 6 pantallas (home, login, lobby, sala, carrera HUD, perfil), animación de firma (datos escritos a tiza), favicon, limpieza de deuda técnica, y accesibilidad. No cambia lógica de juego ni backend.

## Requirements

### REQ-001 — Sistema visual Brewpub nocturno

**Acceptance criteria**:

- [ ] `DESIGN.md` documentado (tokens del mundo: paleta, tipografía, densidad, firma).
- [ ] Paleta: carbón profundo `#1a1612` (roble oscuro) de ground, ámbar cálido `#f5a623` como color de marca, tiza blanca `#f5f1e8` para datos vivos, acero frío `#8a9bb0` para estados neutros, verde pista `#3e5a3e` preservado en el juego 3D.
- [ ] Tipografía self-hosted: display condensada con carácter de rótulo de barril (no de la lista de defaults: p. ej. Oswald o similar vía font-fetch) + mono de tiza para números vivos (p. ej. Caveat o similar escritura a tiza).
- [ ] Estados del navegador tematizados: selection, focus rings, scrollbars, caret (craft floor).

### REQ-002 — Pantallas rediseñadas (6)

**Acceptance criteria**:

- [ ] Home/demo: identidad cervecera completa, logo/rótulo, sin scaffolding genérico; el canvas del juego integrado al mundo.
- [ ] Login: tarjeta de "entrada al taproom", errores visibles con copy propio, sin kicker sobre el heading.
- [ ] Lobby: lista de salas como pizarra de grifos, filas con código estilo tiza, acciones claras; sin cards del mismo tamaño como estructura.
- [ ] Sala: jugadores como línea de la pizarra, ready/código con la firma de tiza; acciones del host diferenciadas.
- [ ] Carrera HUD: paleta aplicada al overlay (ámbar/tiza), minimap como tap handle circular, slot de power-up integrado; el mundo 3D recibe niebla/luces cálidas.
- [ ] Perfil: stats como pizarra de tiza con la firma animada, últimas carreras como tickets del bar.

### REQ-003 — Firma, animación, a11y y deuda

**Acceptance criteria**:

- [ ] Firma: datos vivos (posición, tiempo, código de sala) aparecen con animación de "escritura a tiza" (trazo, no fade genérico); una sola gramática de motion orquestada.
- [ ] Favicon propio (barril/ámbar) en todas las páginas; sin 404 de favicon.
- [ ] Debug logs `[race-publish]`/`[race-input]` eliminados; `stepPickupsRemote` muerto eliminado.
- [ ] A11y: focus rings visibles con la paleta, contraste ≥ 4.5:1 en texto de cuerpo, navegación por teclado en shell (lobby/login/perfil), botón táctil de power-up ≥ 44px.

## Assumptions

- Las fuentes self-hosted se obtienen con `impeccable font-fetch` (Google Fonts) o equivalente local; si el fetch falla, fallback a una display de sistema elegida a propósito (no Inter/Roboto).
- El mundo 3D (piso/cielo de la carrera) conserva su geometría: solo cambia iluminación (ámbar) y niebla.
- Los sprites de power-ups .jpg existentes se conservan tal cual (Phase 7 no los redibuja).

## Open questions

- Ninguna abierta.

## Clarifications

- Clarification gate ejecutado: hallazgo BLOCKING resuelto, 0 pendientes. Mundo elegido por Ariel vía roll impeccable (Brewpub nocturno, asignada; roll degradado sin challengers por telemetría off, disclosure hecho).

## Change log

- (vacío, pre-aprobación)

## Decisions

- Mundo: Brewpub nocturno (asignada por roll, confirmada por Ariel).
- Comp-led descartado: superficies Operate son code-led por regla de la skill; la ambición vive en el direction contract (THESIS/OWN-WORLD/STORY/FIRST VIEWPORT) y la audita el finish review.
- Fuentes: Oswald (display) + Caveat (tiza) self-hosted; alternativas equivalentes si el fetch falla.
- Los cambios de color del mundo 3D se aplican por configuración de la escena (luces/niebla), no por retexturado.

## Context

- Séptima y última fase del roadmap. Todo lo funcional ya está merged y verificado en producción.
- El polish no puede romper: el flujo link→carrera, el sync 12 Hz, el deploy Netlify.
