# Ideas y próximos pasos (Er Melo de Cadiz)

Lista viva de ideas pendientes para próximas sesiones de equipo (compartida entre todos los agentes y compañeros).

---

## 1. Scrapeo automático de composiciones meta (VLR.gg)
- **Estado actual:** `scripts/actualizar-compos-vlr.mjs` (`npm run compos:vlr`) scrapea únicamente torneos Tier 1 y Tier 2 completados en `vlr.gg/events/?tier=60` (Champions, Masters, VCT Stage 1/2, Kickoff, SEN City Classic) y vuelca el Top 4 real por mapa en `src/data/composMeta.ts`, conectado a `FormCompo.tsx` con sugerencia automática por *Main Pool*.
- **Qué falta:**
  - Valorar una **GitHub Action semanal** (ej. todos los lunes) que ejecute `npm run compos:vlr` y abra un PR automático si cambia el meta del parche.

## 2. Volcar partidas automáticamente desde Tracker / API
- **Objetivo:** evitar meter a mano las partidas y los K/D/A en la pestaña **Partidas** (y de paso alimentar automáticamente las casillas numéricas de **Objetivos** como `% HS`, `ADR`, `ACS`, `KAST`, `Asist/ronda`).
- **Enfoque técnico:**
  - Igual que `docs/API_RANGOS.md`, usar una **Supabase Edge Function** (para no exponer claves de API en el repo público) que consulte las últimas partidas por `riot_id` (vía HenrikDev Valorant API o proveedor compatible; Tracker.gg suele bloquear scraping directo por Cloudflare).
  - Cruzar los `riot_id` de `perfiles` para detectar automáticamente partidas donde hayan jugado 2+ miembros del equipo (o importar individuales para Objetivos) sin duplicar partidas ya guardadas (guardando el `match_id` de Riot).
  - En la UI de **Partidas**, añadir un botón **"Importar últimas partidas"** con vista previa antes de confirmar el volcado.
