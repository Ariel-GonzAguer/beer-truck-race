# Requirements

## Scope

Phase 11 del roadmap: UI videojera. Presencia arcade en landing y shell, HUD con race-feel (velocímetro con aguja, flash de vuelta, animación de posición, countdown con GO y bounce), resultados con podio animado y medallas, y transición de entrada entre pantallas. Todo con CSS sin dependencias nuevas. NO incluye: sonidos, nuevas mecánicas de juego, ni cambios de layout funcional.

## Requirements

### REQ-001 — Landing y shell con presencia arcade

**Acceptance criteria**:

- [ ] Hero de la landing con animaciones sutiles (glow del título, sprites flotantes decorativos detrás del contenido).
- [ ] Botones (`.btn-primary`/`.btn-ghost`) con juice: hover levanta con sombra, press hunde/escala.
- [ ] Cards de power-ups con hover lift.
- [ ] Transición de entrada entre pantallas: fade suave al montar cada vista (`main`).

### REQ-002 — HUD con race-feel

**Acceptance criteria**:

- [ ] Velocímetro con aguja (SVG compacto sobre el número actual), escala hasta el turbo (270 km/h) y data-testid nuevo.
- [ ] Flash "LAP N/3" a pantalla parcial al completar una vuelta (aparece y se va solo, ~1.2 s).
- [ ] El número de posición hace pop y cambia de color al moverse (verde si sube, rojo si baja) y vuelve al estado base.
- [ ] El conteo termina con "GO!" con bounce antes de desaparecer (solo si hubo conteo visible).

### REQ-003 — Resultados con podio animado y medallas

**Acceptance criteria**:

- [ ] Standings del podio con entrada escalonada (slide-up por fila).
- [ ] Top 3 con medallas SVG (oro/plata/bronce con cinta) con pop animado; posiciones 4+ mantienen el círculo simple.
- [ ] Todos los `data-testid` existentes se preservan (`race-results`, `result-podium`, `result-time`, `result-best-lap`).

### REQ-004 — Restricciones

**Acceptance criteria**:

- [ ] Tokens Brewpub y contraste AA preservados; sin dependencias nuevas.
- [ ] `prefers-reduced-motion: reduce` desactiva las animaciones decorativas.

## Assumptions

- Animaciones 100% CSS keyframes en `styles.css` (sin librerías); las imperceptiblemente costosas corren una vez o en loop barato.
- El velocímetro es decorativo-informativo: el número sigue siendo la fuente de verdad (`hud-speed` se mantiene).

## Clarifications

- **Decisión de diseño (inferida del roadmap)**: aguja con arco de progreso en vez de dial completo, para caber en la caja compacta del HUD móvil.
- **GO condicional**: solo se muestra si el conteo estuvo visible (evita el "GO" fantasma al retomar una carrera en curso tras reload).

## Change log

- 2027-01-01: Spec creada por instrucción de Ariel ("siga con las demás fases"); implementación autorizada por esa instrucción.
