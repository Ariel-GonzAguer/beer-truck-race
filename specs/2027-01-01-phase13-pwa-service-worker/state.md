---
state: validated
feature: phase13-pwa-service-worker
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

- 2027-01-01: Implementación autorizada por instrucción directa de Ariel ("debemos crear un service worker y manejar versiones como en pasaporte-birra-web") al cierre de Phase 10; patrón portado de `12.1.pasaporte/pasaporte-birra-web` con dos adaptaciones: versión remota en `/version.json` estático del deploy (en vez de Firestore, respetando el hardening de PB) y registro del SW solo en producción.

## Próximos pasos

- VAL-004/005 (SW, banner y actualización en producción) se cierran post-deploy de Ariel; luego `state: merged`.
