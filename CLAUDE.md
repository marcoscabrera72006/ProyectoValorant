@AGENTS.md

<!--
  Todas las reglas compartidas del proyecto viven en AGENTS.md para que
  Antigravity y Claude Code trabajen exactamente con las mismas convenciones.
  Edita AGENTS.md en lugar de duplicar instrucciones aquí.
-->

## Estado pendiente en Supabase (aviso para Claude Code)
Antes de empezar una tarea nueva, revisa `docs/PENDIENTE_SUPABASE.md`: falta aplicar **1 única línea SQL** en Supabase para persistir los 3 niveles de dominio del Agent Pool (`dominado`, `solido`, `aprendiendo`) en `perfiles`:

```sql
alter table public.perfiles add column if not exists agentes_tiers jsonb not null default '{}'::jsonb;
```

*(Sin esa columna la web no falla gracias al fallback automático, pero solo guarda la lista plana `perfiles.agentes`. En cuanto se aplique en Supabase, borra este aviso de `CLAUDE.md` y márcalo como hecho en `docs/PENDIENTE_SUPABASE.md`.)*
