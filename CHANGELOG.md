# Changelog

<!-- sdd-changelog:last-commit=6335ce5ceed2a6e28acfee20c9f2eaef9b9ee1ef -->

## 2026-12-31

- Phase 8 — Verificación de email obligatoria (authRule `verified = true` en PocketBase, SMTP por Nightmail con dominio verificado y link directo a /verify) y rediseño Brewpub nocturno de las pantallas con iconos SVG propios, controles táctiles de botones (dirección + GAS/REV + power-up), countdown 3-2-1 previo a la carrera, colisiones entre camiones con damp por impacto, stun de malta de 0.5 s, bots que estacionan al terminar y HUD móvil sin solapes. Fixes online: `race_states.checkpointIndex` max 7 (campo PB + zod), `races.botCount` max 7 (salas de 8 con 7 bots) y navegación de carrera con reintento para el joiner por código. Deploy productivo en https://beercarrace.gatorojolab.com (specs/2026-12-31-phase8-email-verification)
- Phase 9 — Circuito extenso grand-circuit (~2x, curvas en S y horquilla) como pista por defecto, definido 100% por datos (TrackData v2: strips de asfalto rotados, ruta de bots, pads y gates por pista): escena 3D y minimapa como renderers genéricos, pared física exterior en el hairpin, bots con recovery anti-descarrilamiento y carriles espaciados, damp de colisión solo en impactos reales (fix del bug preexistente de bots pegados a 0.8 u/s), checkpoints >= 4 con `race_states.checkpointIndex` max 7 y `?track=` QA para el yard viejo. Deploy productivo en https://beercarrace.gatorojolab.com (specs/2026-12-31-phase9-grand-circuit)

## 2026-12-31 (Phase 7)

- Polish de identidad "Brewpub nocturno": paleta carbón/ámbar/tiza/acero, fuentes self-hosted Oswald + Caveat, tematización del navegador (selección, focus, scrollbar, caret), firma animada de escritura a tiza, favicon barril, y rediseño de las 6 pantallas (home con hero y showcase de power-ups, login, lobby, sala, HUD, perfil con stats). Mundo 3D upgradeado: 8 texturas nano banana (pasto tileable, roble, cajas, cab pintada, asfalto, meta a cuadros, cielo atardecer), circuito de asfalto con meta a cuadros, arco de meta con lámparas, decorado con torres de luz y banderines, kegs lathe con halo, dust trail de partículas del camión. Accesibilidad (contraste, focus rings, botón ≥ 44px) y deuda técnica limpia. Deploy productivo en https://beercarrace.gatorojolab.com (specs/2026-12-31-phase7-polish)

## 2026-12-30 (Phase 5)

- Carrera online sincronizada: colección `race_states` (publish ~12 Hz por humano, reglas self, índice único race+user), interpolación con buffer de 100 ms y snap anti-teleport, desconexiones con fade. Bots deterministas client-side (misma truck-physics + IA de checkpoints con offset de carril, semilla compartida `races.botSeed`): cero escritura de bots y sin desyncs por diseño. Ranking real en vivo (finished/lap/checkpoint/distancia), race_results reales al terminar, player_stats agregadas, podio completo con humanos y bots, timeout de carrera de 10 min. Fixs: autoCancellation off en el SDK de PocketBase y spawn del track orientado al espacio abierto. Carrera online de 2 humanos + 6 bots verificada end-to-end; deploy productivo en https://beercarrace.gatorojolab.com (specs/2026-12-30-phase5-sync)

## 2026-12-30 (Phase 4)

- Carrera core 3D: escena RaceScene con circuito brewery-yard (muros, obstáculos, 3 checkpoints), camión con física propia testeable (aceleración, frenado, reversa, giro, colisiones anti-atasco), cámara persecutora, 3 vueltas con anti-cheat, HUD React a 10 Hz (vuelta, tiempo, posición, minimap, slot de power-up), pantalla de resultados y flujo completo sala → carrera por realtime → resultados → sala cerrada. Fix de regla: el owner puede cerrar salas started. Deploy productivo verificado en https://beercarrace.gatorojolab.com (specs/2026-12-30-phase4-race)

## 2026-12-29

- Phase 6 — Power-ups cerveceros y records: 4 power-ups en pista (Lúpulo turbo +50%, Malta escudo, Agua spray que frena rivales, Levadura crece y aplasta) con sprites generados por nano banana, pickups con respawn de 10 s, slot único en el HUD, uso con Espacio/botón táctil, módulo puro `powerups.ts` con 10 tests (geometría del cono de spray corregida por el test). Página de perfil `/profile` con stats agregadas (races/wins/podiums/best time) y últimas 5 carreras, enlazada desde el header. Deploy productivo en https://beercarrace.gatorojolab.com (specs/2026-12-30-phase6-powerups)
- Phase 3 — Lobby y salas realtime: lista de salas abiertas en vivo, creación de salas con código de invitación de 6 caracteres (índice único en la VPS), unirse por código con errores claros (no existe, llena, cerrada), sala de espera con JOIN/LEAVE realtime (675 ms), ready toggle persistente y Start race del host que crea el registro de carrera y saca la sala del lobby. Colección pública `player_names` para mostrar nombres entre jugadores. Deploy productivo verificado en https://beercarrace.gatorojolab.com (specs/2026-12-29-phase3-lobby)
- Phase 1 — Scaffold: proyecto base con Waku 1.0.0-rc.8, TypeScript strict, pnpm, Phaser 4.3 y demo 3D (World3D) de camión cervecero con HUD Zustand, lint/format con oxlint/oxfmt, smoke tests con Vitest y deploy productivo en https://beer-truck-race.netlify.app. (specs/2026-12-29-phase1-scaffold)
- Constitución del proyecto: mission, tech-stack (Waku + Phaser 4 + Zustand + PocketBase realtime en VPS) y roadmap de 6 fases. (specs/constitution)
