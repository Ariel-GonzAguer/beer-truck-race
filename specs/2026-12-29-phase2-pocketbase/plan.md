# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan. -->

## TASK-001 (REQ-001) — Instancia PocketBase en la VPS (agente vps-windows)

- [ ] 1.1. Crear directorio de la app nueva `/opt/pb-beer-race` (o patrón estándar de la VPS) y preparar el binario.
- [ ] 1.2. Crear superusuario de operación y registrar credenciales en el almacén del agente VPS.
- [ ] 1.3. Servicio `pb-beer-race.service` con límite de memoria y restart policy; habilitar y arrancar.
- [ ] 1.4. Subdominio DNS + TLS para pb-beer-race (según convención de la VPS) y verificar HTTPS 200.
- [ ] 1.5. Registrar la app en el mecanismo de backups vigente y verificar una corrida.
- [ ] 1.6. Reportar URL final y health check a este spec.

## TASK-002 (REQ-002) — Colecciones y reglas

- [ ] 2.1. Crear colecciones users (auth), rooms, room_players, races, race_results, player_stats con sus campos (según data model del spec).
- [ ] 2.2. Configurar API rules por colección (list/view/create/update/delete) según REQ-002.
- [ ] 2.3. Índices únicos: room_players(room,user), race_results(race,user), player_stats(user).
- [ ] 2.4. Probar reglas desde API (curl con tokens): no-auth bloqueado, cross-user bloqueado.

## TASK-003 (REQ-003) — Cliente PB + auth frontend

- [x] 3.1. Instalar `pocketbase` y `zod` (ya está zod en stack si aplica; verificar deps).
- [x] 3.2. `src/lib/pb.ts`: instancia PB con URL por env, tipos de colecciones y schemas zod.
- [x] 3.3. `src/stores/use-auth-store.ts` con login/register/logout/refresh y sesión persistente.
- [x] 3.4. Página `/login` con form (email, password, nombre en registro) y errores visibles.
- [x] 3.5. Header del shell con usuario y logout cuando hay sesión.
- [x] 3.6. Tests de unidad del auth store con SDK mockeado.

## TASK-004 (REQ-004) — Realtime demo entre dos clientes

- [x] 4.1. Suscripción a `rooms` en un componente demo (lobby placeholder) con zod parse.
- [ ] 4.2. Verificación manual con dos navegadores (Chrome + otro perfil) via DevTools MCP: cambio visible < 1 s.
- [ ] 4.3. Verificar reconexión tras offline breve y ausencia de listeners duplicados.

## TASK-005 (REQ-003) — Env vars y deploy

- [x] 5.1. Configurar env var de URL de PB en Netlify (prod) y local (.env).
- [ ] 5.2. Redesplegar a Netlify y verificar login real contra la VPS en producción.
- [x] 5.3. Dominio custom beercarrace.gatorojolab.com: CNAME en Cloudflare (proxied) + custom_domain en Netlify; HTTPS verificado 200.
