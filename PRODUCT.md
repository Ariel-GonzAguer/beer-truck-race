# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Waku (React metaframework) + Phaser 4 World3D + Zustand + Tailwind CSS 4; TypeScript strict; pnpm; oxlint/oxfmt; Vitest; backend PocketBase (self-hosted); deploy Netlify.

## Users

Jugadores casuales que comparten partidas con amigos: entran por link, se registran rápido con email, crean o se unen a una sala con código y corren una carrera de camiones cerveceros en 3D desde el celular o el desktop. Ariel (dueño del producto) la opera y la evoluciona.

## Product Purpose

Beer Truck Race es un juego de carreras multijugador 3D con temática cervecera: corres en camiones repartidores de cerveza por pistas de deliveries, tomas power-ups temáticos (lúpulo, malta, agua, levadura) y compites con 2 a 8 jugadores (humanos + bots). El éxito es que un grupo de amigos pueda pasar de link a carrera en menos de un minuto y volver a jugar otra.

## Positioning

"Play with friends" sin fricción: carreras online realtime (PocketBase) con relleno automático de bots deterministas y power-ups de identidad cervecera — un juego de kart con barriles y lúpulo que un Mario Kart no puede copiar sin cambiar su identidad.

## Operating Context

Se juega en sesiones cortas (carreras de 2-5 minutos), principalmente en el celular (compartir por WhatsApp/redes), también desktop. Backend self-hosted en la VPS del dueño; el juego se despliega en Netlify con dominio propio.

## Capabilities and Constraints

- Auth obligatoria email+password (PocketBase); sin login social.
- Salas con código de 6 caracteres; relleno con bots deterministas; carreras de 3 vueltas.
- Multiplayer best-effort (no autoritativo): interpolación client-side con buffer de 100 ms.
- 4 power-ups: Lúpulo (turbo +50% durante 3s), Malta (bomba de malta hacia adelante), Agua (charco resbaladizo hacia atrás), Levadura (crece x2 durante 4s).
- Perfil con stats agregadas (races/wins/podiums/best time) y últimas 5 carreras.
- Deuda conocida: favicon ausente, chunk de Phaser de 1.4 MB gzip, debug logs en race-scene.

## Brand Commitments

Nombre: Beer Truck Race. Identidad temática cervecera obligatoria: camiones repartidores, barriles, lúpulo, malta, agua, levadura. Los 4 sprites de power-ups ya generados con nano banana son el punto de partida del lenguaje visual.

## Evidence on Hand

- Juego funcional de punta a punta (6 fases merged): demo 3D verificada en producción.
- 4 sprites de power-ups en `public/sprites/powerup-*.jpg`.
- Screenshots de cada fase en la conversación; specs con evidencia en `specs/`.

## Product Principles

1. De link a carrera en un minuto: cero fricción entre compartir y jugar.
2. La cerveza es la identidad, no decoración: cada elemento visual puede venir del mundo cervecero.
3. Mobile primero, desktop sin sacrificar.
4. Lo funcional primero: el polish nunca rompe lo que ya funciona.

## Accessibility & Inclusion

- Jugable en 390×844 sin overflow; controles táctiles con áreas generosas.
- Contraste legible sobre fondos oscuros; estados de error visibles.
