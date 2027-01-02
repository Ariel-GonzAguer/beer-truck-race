---
state: validated
feature: phase12-four-vehicles
branch: main
base: main
updated: 2027-01-01
blockers: []
---

# Estado

<!--
Estados permitidos: specifying → approved → implementing → implemented → validating → validated → merged.
Flag blocked: agregar el motivo a blockers y volver al estado previo al resolverlo.
Las transiciones las valida scripts/status.js. No editar state a mano por fuera del flujo.
-->

## Decisiones aprobadas

- 2027-01-01: Implementación autorizada por instrucción directa de Ariel ("continue con las fases" — Phase 12 del roadmap). Stats multiplicativas ±10%, radio de colisión constante, meshes por primitivas con texturas existentes.
- 2027-01-01: Rediseño de los 4 vehículos nuevos según la imagen de referencia de Ariel (Camión repartidor con portaequipaje de kegs, Carro Keg hot-rod, Moto con cajón de botellas, GT dorado con barril en el alerón); el furgón se mantiene de la primera pasada.
- 2027-01-01: SSH a la VPS restaurado vía ssh-agent de Windows + binario System32 (el ssh de Git del PATH no habla con el agente); migraciones `vehicleId` aplicadas con backup, history-sync y health 200. Migraciones versionadas en `pb_migrations/` del repo.

## Próximos pasos

- Bump version (`pnpm version:patch`) + deploy de Ariel; post-deploy cerrar VAL-003(b) (remoto con vehicleId) → `merged`.
