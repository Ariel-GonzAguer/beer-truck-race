# Changelog

<!-- sdd-changelog:last-commit=950e1d36e3f0619104a6f5b7f034665fc518e87f -->

## 2026-12-29

- Phase 2 — PocketBase: instancia pb-beer-race dedicada en la VPS (systemd, TLS, backups cifrados con timer diario + restic B2), 6 colecciones del juego con reglas de API verificadas contra abuso cross-user, auth email+password con sesión persistente en el frontend, demo realtime (< 300 ms entre dos navegadores) y deploy productivo con dominio propio. Frontend: https://beercarrace.gatorojolab.com · API: https://pb-beer-race.gatorojolab.com (specs/2026-12-29-phase2-pocketbase)
- Deploy pipeline: script `pnpm deploy:netlify` (audit + tests + lint + format + typecheck + build + deploy productivo) y `pnpm deploy:full`.
- Roadmap: se agrega Phase 7 de polish de UI e identidad cervecera (skill impeccable + arte nano banana), decisión de Ariel.
