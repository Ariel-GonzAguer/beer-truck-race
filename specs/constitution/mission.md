# Mission

## Overview

Beer Truck Race es un juego de carreras multijugador online (2–8 jugadores, humanos + bots para rellenar) con temática cervecera: camiones repartidores de cerveza, carro-cerveza, karts de barril, pistas de deliveries last-mile. Los power-ups temáticos (lúpulo, malta, agua, levadura) son la firma del juego. **Corre en 3D** usando el World3D de Phaser 4 (WebGL). Corre en desktop y mobile desde un único código base Phaser 3 + Waku, con backend realtime PocketBase en la VPS propia.

## Motivation

Proyecto de Ariel: un juego web multijugador end-to-end, divertido y compartible ("play with friends") y a la vez práctica de Phaser, Zustand, Waku, realtime en VPS propia (PocketBase) y deploy en Netlify. El MVP se juzga por su loop completo: login → lobby → sala → carrera online → resultados/records, con las mecánicas cervecas como identidad del juego.

## Success metrics

- Loop completo sin bloqueos: registro/login → lobby → sala → carrera → resultados/records.
- Carrera online fluida: desyncs perceptibles (teleports) < 1 cada 30 s por jugador en salas de 8 con ping < 150 ms.
- Jugable y legible en 390×844 (mobile) y 1920 overlays (desktop).
- Oxlint y typecheck pasan; build de Waku en Netlify sin warnings críticos.
- Primer jugador externo completa una carrera online en < 30 días desde el merge del MVP.

## Scope

### In scope

- Autenticación obligatoria con PocketBase Auth (registro email + password, login, logout).
- Carrera online realtime 2–8 jugadores (humanos + bots que rellenan hasta 8 slots).
- Carrera 3D con el World3D de Phaser 4 (WebGL, fallback 2D en Canvas) y física arcade propia; single-player es la misma sala con solo bots.
- Power-ups temáticos cerveceros con efectos de carrera (lúpulo, malta, racimo...).
- Records/estadísticas por jugador en PocketBase (mejores tiempos, victorias, podios, partidas).
- UI responsive mobile-first: login, lobby, matchmaking, HUD de carrera, resultados, perfil.
- Assets visuales generados con nano banana y exportados a PNG estáticos.

### Out of scope

- Modos no-carrera (recolecta, time-trial, batalla de power-ups).
- Editor de pistas, pistas de usuarios, sharing de códigos de pista.
- Chat de voz o texto in-game.
- Login social (Google/Apple/Steam) o magic link.
- PWA, app nativa (PWA es mejora posterior, no requisito del MVP).
- Tienda, monetización, skins o progresión.
- Servidor autoritativo custom (WebSocket propio) fuera de PocketBase.
- Spectator mode o replays.

## Próxima acción

Siguiente fase del roadmap: Phase 9 (circuito extenso con curvas que reemplaza el yard como pista por defecto).
