@AGENTS.md

<!--
  Todas las reglas compartidas del proyecto viven en AGENTS.md para que
  Antigravity y Claude Code trabajen exactamente con las mismas convenciones.
  Edita AGENTS.md en lugar de duplicar instrucciones aquí.
-->

## Estado pendiente en Supabase (aviso para Claude Code)
Antes de empezar una tarea nueva, revisa `docs/PENDIENTE_SUPABASE.md`. Quedan 2 pasos opcionales para completar al 100% las nuevas funciones en producción:

1. **SQL (1 línea)** para persistir los 3 niveles de dominio del Agent Pool (`dominado`, `solido`, `aprendiendo`) en `perfiles`:
```sql
alter table public.perfiles add column if not exists agentes_tiers jsonb not null default '{}'::jsonb;
```
2. **Redesplegar Edge Function `henrikdev-valorant`** para que las nuevas partidas importadas incluyan **FD (First Deaths)** y **KAST %** reales (estilo VLR.gg):
```bash
supabase functions deploy henrikdev-valorant --no-verify-jwt
```

*(Sin esos dos pasos la web no falla gracias a los fallbacks automáticos. En cuanto se apliquen, borra este aviso de `CLAUDE.md` y márcalo como hecho en `docs/PENDIENTE_SUPABASE.md`.)*
