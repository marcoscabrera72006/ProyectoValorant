# Activar importación automática de partidas y rangos (HenrikDev)

Todo el código de la web y la Edge Function (`supabase/functions/henrikdev-valorant/index.ts`) ya está listo en el repositorio.
Con una **única clave gratuita de HenrikDev** se activan a la vez:
- **Importar partidas** (Ranked, Scrim/Custom y Premier) en **Partidas** con K/D/A, agentes, cero duplicados y relleno automático de **Objetivos** (`% HS`, `ADR`, `ACS`, `Asist/ronda`, `Muertes/ronda`, `First Kills`).
- **Actualizar rangos y RR** con 1 clic en las tarjetas de **Equipo**.

## 3 pasos para activarlo (5 minutos, una sola vez)

### 1. Sacar la clave gratuita de HenrikDev
1. Entra al Discord oficial de HenrikDev: https://discord.com/invite/X3GaVkX2YN
2. En el canal `#get-a-key`, pide una **Basic Key** gratuita (30 consultas/minuto, de sobra para el equipo).

### 2. Desplegar la Edge Function y actualizar el SQL en Supabase
1. En **Supabase → SQL Editor**, ejecuta de nuevo `supabase/schema.sql` (añade la columna única `riot_match_id` a `partidas` sin borrar ningún dato).
2. Desde terminal (con la CLI de Supabase vinculada al proyecto):
   ```bash
   supabase secrets set HENRIKDEV_API_KEY=PEGA_AQUI_TU_CLAVE
   supabase functions deploy henrikdev-valorant --no-verify-jwt
   ```
   *(También puedes subir `supabase/functions/henrikdev-valorant/index.ts` desde el panel web de Supabase → **Edge Functions** y añadir el secreto `HENRIKDEV_API_KEY` en **Edge Functions → Secrets**).*

### 3. Activar el botón en Vercel
1. En **Vercel → Project Settings → Environment Variables**, añade esta variable:
   - `VITE_FUNCION_RANGO` = `henrikdev-valorant`
   *(Con solo `VITE_FUNCION_RANGO` ya se activan tanto rangos como partidas automáticamente; si quieres separarlas, existe también `VITE_FUNCION_PARTIDAS`).*
2. Haz un **Redeploy** en Vercel.

> **Seguridad:** la clave `HENRIKDEV_API_KEY` vive **solo** en los secretos de Supabase. Nunca la pongas en `.env` ni en Vercel con prefijo `VITE_`.
