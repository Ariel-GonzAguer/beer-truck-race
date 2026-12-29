# Plan

<!-- Cada TASK referencia el/los REQ que implementa. Marcar las sub-tareas a medida que se completan. -->

## TASK-001 (REQ-001) â€” Instancia PocketBase en la VPS (agente vps-windows)

- [ ] 1.1. Crear directorio de la app nueva segÃºn stack multiapp (p. ej. /opt/pb-beer) y bajar/configurar el binario.
- [ ] 1.2. Crear superusuario de operaciÃ³n y registrar credenciales en el almacÃ©n del agente VPS.
- [ ] 1.3. Servicio systemd (p. ej. pb-beer.service) con lÃ­mite de memoria y restart policy; habilitar y arrancar.
- [ ] 1.4. Subdominio DNS + TLS (segÃºn convenciÃ³n de la VPS) y verificar HTTPS 200.
- [ ] 1.5. Registrar la app en el mecanismo de backups vigente y verificar una corrida.
- [ ] 1.6. Reportar URL final y health check a este spec.

## TASK-002 (REQ-002) â€” Colecciones y reglas

- [ ] 2.1. Crear colecciones users (auth), rooms, room_players, races, race_results, player_stats con sus campos (segÃºn data model del spec).
- [ ] 2.2. Configurar API rules por colecciÃ³n (list/view/create/update/delete) segÃºn REQ-002.
- [ ] 2.3. Ãndices Ãºnicos: room_players(room,user), race_results(race,user), player_stats(user).
- [ ] 2.4. Probar reglas desde API (curl con tokens): no-auth bloqueado, cross-user bloqueado.

## TASK-003 (REQ-003) â€” Cliente PB + auth frontend

- [x] 3.1. Instalar `pocketbase` y `zod` (ya estÃ¡ zod en stack si aplica; verificar deps).
- [x] 3.2. `src/lib/pb.ts`: instancia PB con URL por env, tipos de colecciones y schemas zod.
- [x] 3.3. `src/stores/use-auth-store.ts` con login/register/logout/refresh y sesiÃ³n persistente.
- [x] 3.4. PÃ¡gina `/login` con form (email, password, nombre en registro) y errores visibles.
- [x] 3.5. Header del shell con usuario y logout cuando hay sesiÃ³n.
- [x] 3.6. Tests de unidad del auth store con SDK mockeado.

## TASK-004 (REQ-004) â€” Realtime demo entre dos clientes

- [ ] 4.1. SuscripciÃ³n a `rooms` en un componente demo (lobby placeholder) con zod parse.
- [ ] 4.2. VerificaciÃ³n manual con dos navegadores (Chrome + otro perfil) via DevTools MCP: cambio visible < 1 s.
- [ ] 4.3. Verificar reconexiÃ³n tras offline breve y ausencia de listeners duplicados.

## TASK-005 (REQ-003) â€” Env vars y deploy

- [ ] 5.1. Configurar env var de URL de PB en Netlify (prod) y local (.env).
- [ ] 5.2. Redesplegar a Netlify y verificar login real contra la VPS en producciÃ³n.
