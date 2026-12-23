# Ideas y próximos pasos (Er Melo de Cadiz)

Lista viva de ideas pendientes para próximas sesiones de equipo (compartida entre todos los agentes y compañeros).

---

## 1. Scrapeo automático de composiciones meta (VLR.gg)
- **Estado actual:** `scripts/actualizar-compos-vlr.mjs` (`npm run compos:vlr`) scrapea únicamente torneos Tier 1 y Tier 2 completados en `vlr.gg/events/?tier=60` (Champions, Masters, VCT Stage 1/2, Kickoff, SEN City Classic) y vuelca el Top 4 real por mapa en `src/data/composMeta.ts`, conectado a `FormCompo.tsx` con sugerencia automática por *Main Pool*.
- **Qué falta:**
  - Valorar una **GitHub Action semanal** (ej. todos los lunes) que ejecute `npm run compos:vlr` y abra un PR automático si cambia el meta del parche.

## 2. Volcar partidas automáticamente desde HenrikDev (Valorant)
- **Estado actual:** implementado en `supabase/functions/henrikdev-valorant/index.ts`, `src/lib/importarPartidas.ts` y `src/components/ImportarPartidas.tsx` (funciona en modo local con partidas demo y en producción en cuanto se despliegue la Edge Function con la clave gratuita de HenrikDev; ver `docs/HENRIKDEV_SETUP.md`).
- **Qué falta:**
  - Que el administrador de Supabase saque la clave gratuita de HenrikDev, despliegue la función `henrikdev-valorant` y añada `VITE_FUNCION_RANGO=henrikdev-valorant` en Vercel.
