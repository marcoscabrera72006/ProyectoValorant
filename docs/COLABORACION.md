# Guía rápida de colaboración (Antigravity + Claude Code + GitHub)

Esta guía resume el flujo acordado para que todo el equipo pueda programar con IA en paralelo sin pisarse cambios ni romper `main`.

## 1. Cómo están sincronizados los agentes
- **`AGENTS.md`** (en la raíz) contiene las reglas del proyecto: stack, arquitectura, tokens de diseño, seguridad y flujo Git. **Antigravity** lo lee automáticamente.
- **`CLAUDE.md`** apunta a `@AGENTS.md`, así que **Claude Code** recibe exactamente las mismas instrucciones.
- Si el equipo decide cambiar una convención, se edita solo `AGENTS.md`.

## 2. Flujo diario para empezar una tarea
Antes de pedirle código a tu agente:

```bash
git checkout main
git pull origin main
git checkout -b feat/mi-tarea
```

1. **Pide la tarea acotada al agente** (ej.: *"Implementa el filtro por mapa en `Partidas.tsx` siguiendo `AGENTS.md`"*).
2. **Verifica que compila:**
   ```bash
   npm run build
   ```
3. **Revisa el diff** (`git status` / `git diff`) para asegurarte de que no haya archivos `.env` ni cambios fuera de alcance.
4. **Haz commit, push y abre un Pull Request** hacia `main`:
   ```bash
   git add .
   git commit -m "feat: añade filtro por mapa en partidas"
   git push -u origin feat/mi-tarea
   ```
5. Espera a que el check automático **CI** de GitHub salga en verde y mergea el PR (preferiblemente con **Squash and merge** para mantener un historial limpio).

## 3. Cómo evitar conflictos cuando varios vibecodean a la vez
- **Repartid por Issue o por sección/página:** intentad no modificar el mismo archivo (`src/lib/store.tsx`, `src/types.ts`, `src/pages/Inicio.tsx`) dos personas a la vez.
- **PRs pequeños y frecuentes:** mejor mergear cada mejora pequeña en 15-30 minutos que acumular 20 archivos sin subir.
- **Decisiones al repo, no solo al chat:** si acordáis un cambio de base de datos, nueva pantalla o librería, dejadlo en un Issue de GitHub o en `docs/`.

## 4. Configuración recomendada en GitHub (solo 1 vez, por el dueño del repo)
Quien tenga permisos de administrador en el repositorio (`marcoscabrera72006`) puede activar en **Settings > Branches > Add classic branch protection rule** (o **Rules > Rulesets**) para `main`:

- [x] **Require a pull request before merging** (evita pushes accidentales directos a `main`).
- [x] **Require status checks to pass before merging** → seleccionar el check `Build y Typecheck` (definido en `.github/workflows/ci.yml`).
- [x] En **Settings > General > Pull Requests**: activar **Automatically delete head branches** para que GitHub limpie las ramas ya mergeadas.
