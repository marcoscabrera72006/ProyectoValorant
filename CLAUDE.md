@AGENTS.md

<!--
  Todas las reglas compartidas del proyecto viven en AGENTS.md para que
  Antigravity y Claude Code trabajen exactamente con las mismas convenciones.
  Edita AGENTS.md en lugar de duplicar instrucciones aquí.
-->

## Estado pendiente en Supabase (aviso para Claude Code)
Antes de empezar una tarea nueva, revisa `docs/PENDIENTE_SUPABASE.md`: tras los PRs #27–#35 falta aplicar **1 única línea SQL** en Supabase para activar el guardado de marcadores completos 5v5, asignación de cuentas smurf y stacks mixtos en `partidas`:

```sql
alter table public.partidas add column if not exists resumen jsonb;
```

*(Sin esa columna la web no falla gracias al fallback automático, pero solo guarda K/D/A del equipo. En cuanto se aplique en Supabase, borra este aviso de `CLAUDE.md` y márcalo como hecho en `docs/PENDIENTE_SUPABASE.md`.)*
