# Guía de puesta al día en Supabase y Vercel (para Marcos / Claude Code)

Este documento resume **todo lo que se ha añadido y mergeado en `main` desde el PR #13 (`60c426d`)** y exactamente qué hay que aplicar en **Supabase** y **Vercel** para que producción esté 100 % al día.

---

## 1. Qué se ha añadido en el código (PR #14 → PR #24)

1. **Entrenamiento (PR #14, #15, #16):**
   - Rutinas personalizadas compartibles con el equipo (`rutinas_equipo`, `sesiones_rutina`), tabla de ejercicios con medias propias/del equipo y comparativa entre sesiones.
   - Objetivos en formato ficha con casillas Sí/No y valores numéricos (`objetivos`, `registros_objetivo`), posibilidad de proponer objetivos a un compañero (`propuesto_por`) y barra de XP unificada.
   - Botón **Sincronizar Rankeds** dentro de Objetivos para rellenar automáticamente objetivos de Solo/Duo/Trio sin mezclarlas con las partidas del equipo.
2. **Mapas y Stratbook (PR #16, #17, #20):**
   - Scraper Tier 1/2 de VLR.gg (`scripts/actualizar-compos-vlr.mjs` → `src/data/composMeta.ts`) con pickrates, winrates, parches y enlaces directos a VLR.gg, más presets para montar compos en 1 clic.
   - Stratbook por capas en `tacticas`: estados (`Teoría`, `En pruebas`, `Activa`, `Archivada`), código IGL (`codigo_igl`), resumen 1 línea por rol (`por_rol`) y tipos `Micro-combo` / `Reacción` (`condicion`).
3. **Partidas, HenrikDev y AAR post-scrim (PR #18, #20):**
   - Edge Function unificada `supabase/functions/henrikdev-valorant/index.ts` (sirve a la vez para **rangos**, **importación de partidas del equipo** y **sincronizar Rankeds** con una sola clave `HENRIKDEV_API_KEY`).
   - Deduplicación por `partidas.riot_match_id` y repaso post-scrim (`partidas.fallos_scrim` — *«¿Qué trabajamos?»* — y `partidas.aar`), con alerta de patrones repetidos en scrims consecutivos.
   - Escudo oficial vectorizado (`src/data/escudoSvg.ts`, `EscudoAnimado.tsx`, `public/favicon.svg`) sustituyendo el mapa de Cádiz y el logo provisional.
4. **Calendario y Disponibilidad (PR #19):**
   - Calendario visual Mes/Semana/Lista (`CalendarioVisual.tsx`) con nuevo tipo de evento **`Premier`**.
   - Rework de Disponibilidad (`PanelDisponibilidad.tsx`): rejilla horizontal L–D con nombres visibles, nueva franja **`Mañana` (10–14 h)** y atajos en 1 clic.
5. **Equipo y Perfiles (PR #20, #21, #22, #23):**
   - Manual fijo del equipo (`manual_equipo` en Equipo: jerarquía de voz y protocolo de timeout/reset).
   - Iconos oficiales de rango y de los 4 roles clásicos de Valorant (desde `valorant-api.com`), más nuevo rol **`Flex`** para jugadores.
   - Foto de perfil (`perfiles.avatar`): imagen subida y comprimida (~10 KB), retrato de agente (`agente:<Nombre>`) o Player Card oficial de Valorant en cuadrado (`tarjeta:<uuid>`).
   - Baño de luz del color oficial del rango (`perfiles.brillo_rango`) activable desde *Editar mi perfil*.
6. **Auditoría integral y rendimiento (PR #24):**
   - Code-splitting por ruta con `React.lazy` (**-42 %** en el bundle inicial).
   - Eliminada la tormenta de 29 `SELECT *` en `borrar()`, primer `SUBSCRIBED` y `visibilitychange`.
   - Arreglados bugs en rutinas de 1 ejercicio, deduplicación de Objetivos/Partidas, `null` en tácticas, rol duplicado en perfil, PIN en Diario privado, confirmación en dos toques en Objetivos, paridad de `local.ts` y retirada de `recharts`/`react-is`.
7. **Rebranding visual, Tracker 5v5, Smurfs, Inicio y rendimiento (PR #25 → PR #35):**
   - **Marca EL MELO (`EM`):** wordmark vectorial oficial (`src/data/wordmarkSvg.ts`), tipografía display `Chakra Petch` Bold/Semibold Italic en `--font-titulo`, sonidos tácticos Web Audio silenciables (`sonidoUi.ts`), paleta rápida `Ctrl+K` (`PaletaComandos.tsx`), iluminación reactiva al cursor y precarga inteligente de rutas.
   - **Rangos y Partidas 5v5:** botones «Actualizar rangos» en Equipo y «Actualizar rango» en Perfil usando HenrikDev; importación de partidas completas 5v5 (`resumen` JSONB) con detección automática de todos los miembros del equipo, asignación de cuentas **smurf** (con memoria local), separación **Equipo / Solo·Dúo·Trío / Global** (contemplando stacks con randoms), pestaña **Partidas** dentro de cada mapa y tarjetas visuales con fondo del mapa (`FilaPartida.tsx`).
   - **Inicio, Perfil, VODs y Objetivos:** portada rediseñada como centro de mando (pulso del equipo, disponibilidad semanal, líder Aim, objetivos activos, Map Pool y accesos Pre-partido); vitrina de Perfil con `ACS`, `% HS` y `ADR`; tarjetas de VODs con mapa y avatares; menú lateral agrupado con aviso RSVP; selector manual de partidas (Ranked/Scrim/Premier) para sincronizar Objetivos (`ModalSincronizarObjetivos.tsx`).
   - **Optimización final:** separación de chunks vendor (`vendor-react`, `vendor-supabase`, `vendor-three`) para cacheo entre deploys, lazy loading de modales/paneles desplegables (`ModalImportarPartidas`, `MarcadorCompleto`, `RepasoScrim`, `PaletaComandos`) y `preconnect` a `valorant-api.com`.

---

## 2. Qué tiene que ejecutar Marcos (o su Claude) en Supabase y Vercel

### Paso A — Actualizar la base de datos (`supabase/schema.sql`)
> **Permisos en Supabase y Casino sincronizado: hecho el 26/12/2026.** Burgui ya tiene acceso al proyecto `er-melo-de-cadiz` y se ejecutó el bloque de `casino_perfiles` y `casino_tradeos` del final de `supabase/schema.sql` (con RLS `privado.es_miembro()` y `notify pgrst, 'reload schema'`). Saldos, colecciones de cartas, ranking y tradeos P2P ya se sincronizan entre todo el equipo en tiempo real.
>
> **Saldo del Casino que no se pisa: hecho el 28/12/2026** (migración `casino_guardar_por_cambios`). Ya están las columnas `revision` y `cambios_aplicados` de `casino_perfiles`, la función `casino_aplicar_cambio`, el antifraude corregido y `casino_perfiles` en tiempo real.
>
> **Premios enormes del Casino: hecho el 28/12/2026** (migración `casino_premios_enormes`). `saldo`, `ganancia_neta` y `apuesta_mc` ya son `bigint`, con un tope de mil billones de MC.
>
> **Hecho el 24/12/2026** (migraciones `puesta_al_dia_pr15_a_pr25` y `partidas_resumen_5v5`): la base real coincide con `schema.sql` hasta el PR #37, incluida la columna `partidas.resumen` del marcador 5v5. No hace falta repetirlo.
>
> **Agent Pool por 3 tiers en Perfiles (PR #38): hecho el 25/12/2026** (migración `agent_pool_tres_niveles`). Ya está la columna `perfiles.agentes_tiers`. Los niveles elegidos antes de esa fecha no se guardaron: cada jugador tiene que volver a marcarlos en su perfil.
>
> **Entrenador 3D (pre-aim, clearing y retakes): hecho el 25/12/2026.** Ya están en Supabase la tabla `sesiones_3d`, la vista `sesiones_3d_recientes` y la versión nueva de la vista `dias_bots`.
>
> Las partidas importadas antes de añadir `partidas.resumen` solo tienen K/D/A del equipo. Para ver el marcador completo hay que borrarlas y volver a importarlas.

1. Hacer `git pull origin main`.
2. Revisar `git diff 60c426d..main -- supabase/schema.sql` para ver todas las tablas, columnas y `CHECK` nuevos:
   - `perfiles`: checks de `rol_principal`/`rol_secundario` con `'Flex'`, columnas `avatar` (con check de longitud `<= 120000`) y `brillo_rango` (`boolean default false`).
   - `vods`: check `vods_tipo_error_check`.
   - `eventos`: check de `tipo` incluyendo `'Premier'`.
   - `disponibilidad`: check de franja incluyendo `'Mañana'`.
   - `tacticas`: columnas `estado`, `codigo_igl`, `por_rol`, `condicion` y tipos `'Micro-combo'`, `'Reacción'`.
   - `partidas`: `riot_match_id` + índice único parcial `partidas_riot_match_unico`, `fallos_scrim` (con check) y `aar`.
   - Tablas nuevas: `rutinas_equipo`, `sesiones_rutina`, `objetivos` (con `propuesto_por` y `objetivos_rango_ref_check`), `registros_objetivo`, `manual_equipo` + sus políticas RLS y publicación realtime.
3. Ejecutar el diff en **Supabase → SQL Editor** (todo está escrito de forma idempotente con `if not exists` / `drop constraint if exists`).
   - **IMPORTANTE:** NO ejecutar el bloque de `configuracion` con el placeholder `ESCRIBE_AQUI_LA_CONTRASEÑA` para no sobrescribir la contraseña real del equipo.

### Paso B — Desplegar la Edge Function de HenrikDev y variables de Vercel
> **Hecho el 24/12/2026**: función desplegada, clave guardada en Supabase y variables puestas en Vercel. Rangos, importación de partidas y objetivos comprobados con datos reales.
>
> **Stats estilo VLR.gg (FD y KAST % reales): hecho el 25/12/2026.** La función desplegada es la de `main` y calcula `fd` (First Deaths) y `kast` (% de rondas con Kill, Assist, Survive o Traded) en cada partida que se importe. Las importadas antes no los tienen.

Seguir `docs/HENRIKDEV_SETUP.md`:
1. Desplegar `supabase/functions/henrikdev-valorant/index.ts` en Supabase con `--no-verify-jwt`.
2. Guardar el secreto `HENRIKDEV_API_KEY` en Supabase (`supabase secrets set HENRIKDEV_API_KEY=...`).
3. En **Vercel → Settings → Environment Variables**, configurar ambas variables con el nombre de esa función:
   - `VITE_FUNCION_RANGO` = `henrikdev-valorant`
   - `VITE_FUNCION_PARTIDAS` = `henrikdev-valorant`
   - Va **solo el nombre** de la función, no la URL: la web le añade delante la dirección de Supabase y con la URL entera no la encontraría.
4. Hacer **Redeploy** en Vercel para que el frontend coja las nuevas variables.

### Paso C — Comprobación rápida en producción
- Editar un perfil: probar rol **Flex**, foto con **Tarjeta Valorant** y activar **Iluminar mi tarjeta con el color de mi rango**.
- Pulsar el botón de refrescar rango en una tarjeta con Riot ID.
- Crear un evento **Premier** en Calendario y marcar una franja de **Mañana** en Disponibilidad.
- Probar **Importar partidas** en Partidas y **Sincronizar Rankeds** en Entrenamiento → Objetivos.
