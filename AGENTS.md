# AGENTS.md — Guía compartida del proyecto (Er Melo de Cadiz)

Este archivo es la **única fuente de verdad** para todos los agentes de IA (Antigravity, Claude Code, etc.) y desarrolladores del equipo. Cualquier cambio de reglas del equipo se edita aquí (`CLAUDE.md` referencia este archivo).

## 1. Idioma y convenciones
- **Idioma del proyecto:** español. Textos de interfaz, nombres de páginas, componentes, funciones de dominio, comentarios y mensajes de commit van en español (siguiendo el estilo existente: `Partidas`, `Mapas`, `FormFallo`, `calculos.ts`).
- **Nombres auto-documentados:** usa nombres claros y específicos (`obtenerPartidasPorMapa` mejor que `getData`). Evita comentarios obvios; comenta solo decisiones no evidentes o reglas de negocio complejas.
- **Estilo:** indentación de 2 espacios, UTF-8 (ver `.editorconfig`).

## 2. Stack y comandos oficiales
- **Stack:** React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), TypeScript 7 (`strict: true`, `noUnusedLocals`, `noUnusedParameters`), React Router 7, Lucide React, Supabase (`@supabase/supabase-js`).
- **Node requerido:** `>= 22.12`.
- **Comandos:**
  - `npm install` — instala dependencias.
  - `npm run dev` — servidor de desarrollo con Vite.
  - `npm run build` — **obligatorio antes de cerrar cualquier tarea** (`tsc --noEmit && vite build`).
  - `npm run pruebas` — pruebas de la lógica (`pruebas/`, con `node --test` y sin dependencias). Pásalas si tocas el aim, las mirillas o la XP.
  - `npm run demo` — genera bundle de demo en un único HTML (`demo/`).

## 3. Arquitectura y separación de responsabilidades
Respeta la estructura existente para que los cambios de distintos agentes no se pisen ni rompan capas:

- `src/lib/supabase.ts` — **único punto de acceso a Supabase** y selector entre modo Supabase y modo local. **Nunca** importes `@supabase/supabase-js` directamente en componentes o páginas.
- `src/lib/local.ts` — implementación de modo local (sin `.env`). Cualquier funcionalidad nueva de datos debe seguir funcionando en modo local sin romperse.
- `src/lib/store.tsx` — estado global de la aplicación y persistencia.
- `src/lib/clips.ts` y `src/lib/subidas.tsx` — preparación de los vídeos que se arrastran y cola de subidas. Los archivos van al almacén privado `clips` de Supabase (o a IndexedDB en modo local), siempre a través de `backend`.
- **Entrenador de aim** — reglas y decisiones en `docs/ENTRENADOR_AIM.md`; léelo antes de tocarlo. `src/lib/partidaAim.ts` es el motor (ratón, dedo, reloj y bucle) y dibuja con `escenaAim.ts` y `dibujoBot.ts`. Las reglas son lógica pura: `trigger.ts`, `flicks.ts`, `bot.ts`, `galeria.ts`, `marcador.ts` y, para Gridshot y Microshot, `aim.ts`; `entreno.ts` las une. Los tiempos y las dificultades están en `src/data/entreno.ts`. Los polígonos de `bot.ts` se dibujan **y** se comprueban al disparar: no separes el dibujo de la zona de impacto.
- `src/lib/sesionAim.ts` — lógica pura de las sesiones de Trigger y Flicks: qué se guarda, récords y XP. Las mismas cuentas están en las vistas `sesiones_aim_recientes` y `dias_bots`: se cambian **en los dos sitios**. El ranking de Gridshot y Microshot se lee de `mejores_aim`. Ninguna tabla de aim se lee entera, para no gastar el tráfico gratuito de Supabase.
- **Entrenador 3D** (pre-aim, clearing y retakes) — reglas y decisiones en `docs/ENTRENADOR_3D.md`; léelo antes de tocarlo. `src/lib/partida3d.ts` es el motor y lo dibuja `escena3d.ts` (Three.js). Las reglas son lógica pura: `armas3d.ts`, `bots3d.ts`, `mundo3d.ts` (rayos), `fpsMovement.ts` y `spike.ts`; los números están en `src/data/entreno3d.ts` y los blockouts en `src/data/maps3d/`. Lo que se guarda y la XP están en `sesion3d.ts` y en las vistas `sesiones_3d_recientes` y `dias_bots`: se cambian **en los dos sitios**. Se carga con `lazy`: no lo importes desde fuera de su pestaña.
- `src/lib/mirilla.ts` y `src/lib/mirillaActiva.ts` — lector de códigos (`parseValorantCrosshair`) y mirilla con la que se entrena. La activa se lee y se cambia **solo** con `activeCrosshair` y `setActiveCrosshair` de `useStore()`.
- `src/lib/semanaAim.ts` — lógica pura de la semana de aim: clasificación, cierre, premios e inventario. Con Supabase, las cuentas las hace la base de datos (vista `aim_por_semana` y función `cerrar_semanas_aim()`), así que una regla se cambia **en los dos sitios**. `semanas_aim` y `premios_aim` no se escriben desde la web: solo se puede reclamar (`premios_aim.reclamado`). El catálogo está en `src/data/premios.ts` y sus claves no se cambian, porque están guardadas. Las semanas van siempre en hora de España.
- `src/lib/sensibilidad.ts` — lógica pura de DPI, sensibilidad y eDPI. Los del jugador se guardan **solo** en `perfiles` (`dpi`, `sensibilidad`) y se editan siempre con los campos de `src/components/Sensibilidad.tsx`. Los de `mirillas` son un apunte antiguo de cada mirilla: no los uses como si fueran los del jugador.
- `src/lib/progreso.ts` — lógica pura del rango de entreno (XP) y de las gráficas de Entrenamiento. La XP no se guarda: se calcula con lo que ya hay apuntado. Los rangos, sus frases y lo que vale cada cosa están en `src/data/niveles.ts`, y **no pueden usar nombres de rangos de Valorant**. Los días de aim se leen de las vistas `dias_aim` y `dias_bots`.
- `src/lib/rangos.ts` — lógica pura del rango competitivo. Un perfil sin `rango` es «Sin clasificar». Para conectar una API de rangos: `docs/API_RANGOS.md`.
- **Saldo del Casino** — la web nunca guarda «mi saldo es X»: guarda «súmame o réstame esto» con la función SQL `casino_aplicar_cambio`, para no pisar lo que cambie otra pestaña, un rival o alguien a mano. En `Casino.tsx` se cambia el estado propio **solo** con `actualizar()` y el de otro jugador **solo** con `cambiarOtroPerfil()`; no hagas `upsert` ni `update` directos en `casino_perfiles`. La lógica pura está en `src/lib/sincroCasino.ts` y la cola de cada jugador en `src/lib/casinoRemoto.ts`. `aplicarCambio` hace la misma cuenta que la función SQL: se cambian **en los dos sitios**.
- `src/lib/slots.ts` — lógica pura de las slots del Casino: agentes, pagos, líneas, verticales, grupos de 4 iguales y bono. Si tocas un peso o un pago, pasa `npm run pruebas`: comprueban que la máquina devuelve de media un ~97 % y nunca llega al 100 %, porque con el Auto-Giro infinito fabricaría monedas sola.
- `src/lib/vitrina.ts` — lógica pura del perfil (`/equipo/:id`): qué agente luce cada jugador y sus números. El agente fijado va en `perfiles.agente_main`; sin él, la web elige el más jugado en Partidas o el primero del Main Pool.
- `src/lib/calculos.ts` y `src/lib/util.ts` — lógica pura y utilidades (sin acoplar a la UI).
- `src/types.ts` — tipos TypeScript compartidos del dominio.
- `src/data/` — datos estáticos (`juego.ts`, `rutinas.ts`, `ejemplo.ts`).
- `src/components/` — componentes reutilizables de UI (`ui.tsx`, `Layout.tsx`, formularios, etc.). Si un bloque visual se repite o supera ~25 líneas con entidad propia, extráelo a un componente aislado.
- `src/pages/` — una página por sección. Las páginas solo presentan datos y delegan lógica/persistencia en `src/lib/`.
- `supabase/schema.sql` — esquema SQL, políticas RLS y funciones de autenticación.

## 4. Sistema de diseño (tokens obligatorios)
Todos los estilos parten de `src/index.css`. **No hardcodees colores hexadecimales ni fuentes nuevas** si ya existe un token:

- **Colores (`@theme`):** `fondo`, `carta`, `alza`, `linea`, `rojo`, `hueso`, `gris`, `verde`, `ambar` (ej.: `bg-fondo`, `bg-carta`, `border-linea`, `text-hueso`, `text-gris`, `text-rojo`).
- **Tipografías:** `font-sans` (Inter) para texto general y `font-titulo` (Teko) para titulares.
- **Clases utilitarias existentes:** `.btn-rojo`, `.btn-gris`, `.btn-icono`, `.campo`, `.carta`, `.ficha`, `.corte`.
- **Resiliencia visual:** toda vista o componente con datos debe contemplar estados de **carga**, **error**, **vacío** y **textos largos** (overflow/wrapping), además de funcionar bien en móvil y escritorio.

## 5. Seguridad (repositorio PÚBLICO)
- Este repositorio es **público**. **Nunca** subas `.env`, contraseñas del equipo, PINs reales ni claves `service_role` / secretas de Supabase.
- En `supabase/schema.sql` mantén siempre el placeholder `ESCRIBE_AQUI_LA_CONTRASEÑA`.
- Si una tarea requiere cambios en `supabase/schema.sql`, indícalo explícitamente en la descripción del Pull Request para que quien administra Supabase lo aplique.

## 6. Reglas de colaboración Git / GitHub (multi-agente)
1. **Nunca trabajes ni hagas push directo a `main`.** Crea siempre una rama desde `main` actualizado:
   - `feat/<descripcion-corta>`
   - `fix/<descripcion-corta>`
   - `chore/<descripcion-corta>`
   - `docs/<descripcion-corta>`
2. **Cambios atómicos y acotados:** toca solo los archivos necesarios para tu tarea. No reformatees ni refactorices archivos ajenos sin motivo para evitar *merge conflicts* con el resto del equipo.
3. **Chesterton's Fence:** antes de borrar o reescribir código que no creaste tú, lee y entiende por qué existe y qué depende de él.
4. **Inmutabilidad y errores visibles:** evita mutar estado/objetos compartidos directamente y nunca silencies errores (`catch` vacíos); propágalos o muéstralos al usuario.
5. **Commits y PRs claros (pensados para GitHub y Discord):**
   - **Títulos cortos (máx. 45 caracteres)** en español natural y directo para que Discord no los corte con `...` (ej.: `Mirillas: vista previa y catálogo de pros`).
   - **Cuerpo del commit:** 2-3 líneas en español sencillo explicando qué cambia y para qué sirve.
   - **Descripción del PR:** empieza **en la primera línea** directamente con el resumen en 1-2 frases (sin encabezado markdown como `## ¿Qué cambia?` arriba), porque el webhook de Discord solo muestra el primer párrafo.
   - **Merge limpio:** usar siempre **Squash and merge** para que en `main` quede un único commit legible y sin mensajes automáticos de `Merge pull request #...`.
6. **Verificación obligatoria antes de abrir PR:**
   - Ejecuta `npm run build` y confirma que compila sin errores de TypeScript ni de Vite.
   - Revisa `git status` y `git diff` para confirmar que no se colaron archivos locales ni cambios accidentales.
7. **Contexto compartido fuera del chat:** las decisiones de arquitectura o contratos importantes se documentan en `docs/` o en Issues de GitHub, no solo en el historial privado de cada agente.
