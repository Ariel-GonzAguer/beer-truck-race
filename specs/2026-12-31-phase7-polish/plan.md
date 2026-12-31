# Plan

## TASK-001 (REQ-001) — Sistema visual

- [ ] 1.1. DESIGN.md con los tokens del mundo (paleta, tipografía, firma, densidad).
- [ ] 1.2. Fuentes self-hosted: Oswald (display) + Caveat (tiza) en public/fonts + @font-face en styles.css.
- [ ] 1.3. Tokens CSS: variables de paleta, selección/scrollbar/focus tematizados.
- [ ] 1.4. Favicon propio (SVG barril ámbar) en el root layout.

## TASK-002 (REQ-002) — Pantallas

- [ ] 2.1. Home + shell (header) con identidad: rótulo, sin scaffolding genérico.
- [ ] 2.2. Login: tarjeta de entrada al taproom, copy propio.
- [ ] 2.3. Lobby: pizarra de grifos con filas de salas.
- [ ] 2.4. Sala: línea de pizarra de jugadores, acciones host diferenciadas.
- [ ] 2.5. HUD carrera: overlay ámbar/tiza, minimap tap handle, mundo 3D con luz cálida.
- [ ] 2.6. Perfil: stats de tiza animada + tickets de carreras.

## TASK-003 (REQ-003) — Firma, a11y y deuda

- [ ] 3.1. Animación de escritura a tiza (CSS, una gramática orquestada).
- [ ] 3.2. Debug logs eliminados, stepPickupsRemote muerto eliminado.
- [ ] 3.3. A11y: focus rings, contraste, teclado, botón ≥ 44px.

## TASK-004 — Verificación y cierre

- [ ] 4.1. Screenshots desktop + mobile de las pantallas clave, contraste verificado.
- [ ] 4.2. typecheck/lint/test/format/build verdes; deploy productivo; changelog; merge; push.
