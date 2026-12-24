# Entrenador de aim: diagnóstico y plan

Pedido por Marcos el 24/12/2026. **Estado: análisis hecho, sin una línea de código todavía.** Este documento es el punto de partida para seguir.

Lo que más le importa a Marcos:

1. **Trigger y Flicks son cosas distintas.** Trigger mide reacción y precisión temporal. Flicks mide velocidad de desplazamiento y puntería.
2. **La mirilla elegida no se pierde nunca**, ni al cambiar de modo ni al recargar.
3. **Las estadísticas salen de eventos reales** del entrenamiento.

Con «Valora» Marcos se refiere a esta web. No se cambia el nombre del sitio.

## Diagnóstico

- El calentamiento ya es un motor en primera persona en Canvas 2D: ratón capturado (Pointer Lock), giro de 0,07° por paso, 103° de campo de visión, `requestAnimationFrame` y lógica pura separada (`lib/aim.ts`, `lib/partidaAim.ts`, `lib/escenaAim.ts`). Se conserva y se amplía.
- Los objetivos son bolas y solo hay Gridshot y Microshot. De ellos dependen el ranking y la Semana de aim, que ya tienen partidas reales.
- La mirilla del juego es una cruz fija (`components/Mira.tsx`, color y tamaño guardados por ordenador). **No tiene ninguna relación con Mirillas.**
- Las mirillas están en la tabla `mirillas` (Supabase, con RLS para todo el equipo) y 41 de profesionales y populares en `data/mirillasPro.ts`. No existe la idea de «mirilla activa».
- Hay dos `AudioContext`: `lib/sonido.ts` y `lib/sonidoUi.ts`.
- XP y rangos (`lib/progreso.ts`, `data/niveles.ts`) se calculan, no se guardan. Las gráficas anteriores (Recharts) se retiraron en el PR #24: solo queda la tabla de `ComparativaSesionesRutina.tsx`.
- No hay pruebas automáticas en el repositorio.

### Errores encontrados en el lector de códigos actual (`lib/mirilla.ts`)

Riot no publica el formato. Esto sale de comparar códigos reales con los ajustes que publica ProSettings:

- **El color personalizado (`u;RRGGBBAA`) solo vale con `c;8` (o `b;1`).** Con un color de 0 a 7 es un resto que el juego ignora. ProSettings da a MiniBoo rojo, y a Meteor y f0rsakeN blanco; hoy la web los pinta azul, negro y negro. Hay que corregir también sus notas en `mirillasPro.ts`.
- **El largo vertical (`0v`, `1v`) solo cuenta con `0g;1` / `1g;1`.** Sin eso, es igual al horizontal. Con `g;1` y sin `v`, vale el de serie (6 interiores, 2 exteriores), no el horizontal. Esto último es deducción: los códigos omiten lo que está de serie.
- Un código sin bloque `P` (por ejemplo `0`) debería ser la mirilla de serie, no un error (también es deducción).
- El contorno de la vista previa usa un grosor de 1,4 que no corresponde a ningún ajuste.

Valores de serie: color 0 (blanco); contorno sí, opacidad 0,5 y grosor 1; punto no, opacidad 1 y grosor 2; interiores 0,8 / 6 / 2 / 3 (opacidad, largo, grosor, separación); exteriores 0,35 / 2 / 2 / 10. Confirmados con ProSettings: grosor del punto, del contorno y de las interiores. El resto coincide con lo que ya usaba la web.

## Decisiones

### Modos
- Cuatro modos: **Trigger** y **Flicks** (nuevos, con bots), **Gridshot** y **Microshot** (para la Semana de aim).
- En Gridshot y Microshot las bolas pasan a ser cabezas de bot **con la misma silueta redonda y el mismo radio**. Así las marcas y la semana en juego siguen siendo comparables.

### Bots e impactos
- Diseño propio: nada de arte de Riot (su política no lo permite en juegos).
- Bot de polígonos en metros, de cara al jugador, en una galería nueva a escala humana (ojos a 1,7 m), sobre plataformas.
- **Los mismos polígonos se dibujan y se comprueban**: `HEAD` (casco) y `BODY` (cuello, hombros, torso, brazos, piernas). Los detalles van siempre por dentro de la silueta, y una prueba lo comprueba.
- El disparo es un rayo que pasa por la mirilla: por el centro con el ratón capturado, o por donde esté el puntero.
- En strafe se compara con la posición **del último fotograma pintado**: lo que se ve es lo que cuenta.

### Trigger
- Estados `WAITING`, `WARNING`, `ACTIVE`, `HIT`, `EARLY`, `EXPIRED`, y `MISS` para el disparo en ventana que no da al bot.
- Espera al azar de 800 a 2500 ms. El aviso también dura al azar (350 a 900 ms): si fuera fijo, se dispararía de memoria.
- Ventana de 1200 ms en Media (1400 Fácil, 1000 Difícil, 800 Extrema).
- El bot está quieto y a la vista desde el principio, cerca de la mirilla: se mide la reacción, no el desplazamiento.
- El reloj empieza en el fotograma en que se pinta `ACTIVE` y termina en el `timeStamp` del clic.
- Un solo disparo por bot. Al pausar, el bot en curso se descarta sin contar.
- Un acierto de menos de 100 ms da puntos, pero no cuenta como reacción válida: nadie reacciona tan rápido.

### Flicks
- Oleadas de 3 o 4 bots en sitios al azar, a distintas distancias, sin pisarse y siempre enteros dentro del campo (contando el recorrido del strafe).
- Estático o strafe, con velocidad lenta, normal o rápida. Cada oleada sube velocidad, distancia y golpes al cuerpo necesarios. A la cabeza siempre basta uno.
- Se mide el tiempo por objetivo y los grados por segundo del desplazamiento.
- «Reiniciar oleada» pone bots nuevos y corta la racha, pero **lo ya disparado sigue contando**: si no, se podría maquillar la precisión.

### Control
- Ratón capturado como en Valorant (el normal), puntero libre con `cursor: none` y mirilla que lo sigue, y táctil (arrastrar para apuntar y botón de disparo). Gridshot y Microshot, solo con ratón capturado, como hasta ahora.
- Pantalla en tres zonas: arriba modo, estado, tiempo, puntos y racha; en medio el campo; abajo precisión, HS, reacción, «Mirilla activa» y botones. Con el ratón capturado los botones están en la pausa (Esc). Sin atajo en la R, que se pulsa sin querer.

### Mirilla activa
- `activeCrosshair` en el estado global que ya existe (`lib/store.tsx`), sin librerías nuevas.
- Se guarda una **referencia** (`mirilla:<id>`, `preset:<clave>`, `pro:<id>`) y el último código bueno, por si la mirilla se borra. Si se edita, el entrenamiento la sigue.
- Tabla nueva `mirillas_activas` (una fila por perfil) y copia en `localStorage` marcada como pendiente hasta que Supabase confirma. No va en `perfiles` para no volver a descargar las fotos de todos en cada cambio.
- `parseValorantCrosshair(code)` devuelve la configuración o un error en español. Con un código malo se conserva la última mirilla válida.
- Un único cálculo de rectángulos para la vista previa de Mirillas y para el campo.
- Presets nuevos: Cruz fina Vandal, Cruz abierta Phantom, Punto preciso, Cuadrada y Círculo hueco. «Probar en entrenamiento» en guardadas, presets y pros.
- Al guardar una mirilla propia se ofrece usarla en el entrenamiento, activado de serie.

### Estadísticas, gráficas y XP
- Tabla nueva `sesiones_aim`: se guardan recuentos y tiempos; la precisión y el % de HS se calculan. Precisión = impactos / (impactos + fallos); los anticipados, tardíos y expirados van aparte.
- La web lee una vista con las últimas sesiones y las mejores marcas, no la tabla entera (tráfico gratuito), y otra con lo que da XP por día.
- Sin disparos no se guarda. Identificador creado al empezar, para no duplicar.
- XP: 5 por sesión de 60 s con 10 disparos o más, +2 precisión, +2 HS, +2 reacción, +4 récord. Cuentan las 3 mejores del día, **tope compartido** con Gridshot y Microshot.
- La Semana de aim no cambia: sigue siendo Gridshot más Microshot.

### Sonido
- Un solo `AudioContext` para la interfaz y el aim.

## Orden de trabajo

1. `lib/mirilla.ts`: `parseValorantCrosshair`, rectángulos compartidos, presets y pruebas con códigos reales.
2. Mirilla activa: tipos, `store.tsx`, `local.ts`, `supabase.ts` y `schema.sql`.
3. Lógica pura con pruebas: bot e impactos, Trigger, Flicks, marcador y fórmulas.
4. Dibujo del campo y de los bots, motor y pantalla en tres zonas.
5. Guardado, ranking, gráficas y XP.
6. Sonido, botones en Mirillas y versión móvil.
7. Pruebas en navegador, ensayo del SQL en un Postgres local, PR e informe.

Pruebas sin dependencias nuevas: `node --test` lee TypeScript directamente en Node 22.18 o posterior.
