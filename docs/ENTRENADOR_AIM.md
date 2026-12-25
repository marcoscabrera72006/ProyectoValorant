# Entrenador de aim: cómo funciona y por qué

Lo pidió Marcos el 24/12/2026. Este documento recoge las reglas y las decisiones, para no romperlas al tocar el código. Tres cosas mandan sobre las demás:

1. **Trigger y Flicks son cosas distintas.** Trigger mide reacción y precisión temporal. Flicks mide velocidad de desplazamiento y puntería.
2. **La mirilla elegida no se pierde nunca**, ni al cambiar de modo ni al recargar.
3. **Las estadísticas salen de eventos reales** del entrenamiento.

## Dónde está cada cosa

| Qué | Archivo |
| --- | --- |
| Tiempos, dificultades, metas y puntos | `src/data/entreno.ts` y `PUNTOS_BOT` en `src/lib/marcador.ts` |
| Forma del bot y zonas de impacto | `src/lib/bot.ts` |
| Sala, rayo del disparo y sitios donde cabe un bot | `src/lib/galeria.ts` |
| Reglas de cada modo | `src/lib/trigger.ts`, `src/lib/flicks.ts`; `src/lib/entreno.ts` los une con Gridshot y Microshot |
| Recuento, precisión, HS y medias | `src/lib/marcador.ts` |
| Motor: ratón, dedo, reloj y bucle | `src/lib/partidaAim.ts` |
| Dibujo | `src/lib/escenaAim.ts` (sala y bolas), `src/lib/dibujoBot.ts` (bots y efectos) |
| Pantalla | `src/components/JuegoAim.tsx`, `HudAim.tsx`, `MirillaCampo.tsx` |
| Lo que se guarda, récords y XP | `src/lib/sesionAim.ts` |
| Resultado, ranking y gráficas | `src/components/ResumenBots.tsx`, `RankingBots.tsx`, `EvolucionAim.tsx`, `GraficaLinea.tsx` |
| Códigos de mirilla | `src/lib/mirilla.ts` |
| Mirilla activa | `src/lib/mirillaActiva.ts` y `activeCrosshair` en `src/lib/store.tsx` |

La lógica no sabe nada de React ni del canvas, y tiene pruebas: `npm run pruebas`.

## Modos

- **Trigger** y **Flicks** llevan bots. **Gridshot** y **Microshot** siguen siendo los de la Semana de aim: sus objetivos son bolas **con el mismo radio de siempre**, para que las marcas sigan siendo comparables.
- Las bolas son **lisas y de un solo color**, sin rayas ni adornos: lo pidió Marcos el 25/12/2026, después de verlas como cabezas de bot. El color lo elige cada jugador en el panel de esos dos modos y se guarda en `perfiles.color_bolas` (`src/lib/colorBolas.ts` y `src/data/bolas.ts`). No cambia nada más: ni los bots, ni el tamaño, ni los puntos.
- La Semana de aim no cambia: Gridshot más Microshot.

### Bots e impactos

- El diseño es propio: la política de Riot no deja usar su arte en juegos.
- El bot son polígonos en metros. **Los mismos polígonos se dibujan y se comprueban**: `HEAD` (casco) y `BODY` (el resto). Los detalles van siempre por dentro de la silueta, y una prueba lo vigila.
- El disparo es un rayo que pasa por la mirilla: por el centro con el ratón capturado, o por donde esté el puntero.
- En strafe se compara con la posición **del último fotograma pintado**: lo que se ve es lo que cuenta.

### Trigger

- Estados: `WAITING`, `WARNING`, `ACTIVE`, `HIT`, `MISS`, `EARLY` y `EXPIRED`.
- Espera al azar de 800 a 2500 ms. El aviso también dura al azar (350 a 900 ms): si fuera fijo, se dispararía de memoria.
- Ventana: 1400 ms en Fácil, 1200 en Media, 1000 en Difícil y 800 en Extrema.
- El bot está cerca de la mirilla desde el principio: se mide la reacción, no el desplazamiento.
- El reloj empieza en el fotograma en que se pinta `ACTIVE` y acaba en el `timeStamp` del clic.
- Un disparo por bot. Al pausar, el bot en curso se descarta sin contar.
- Un acierto de menos de 100 ms da puntos, pero **no cuenta como reacción**: nadie reacciona tan rápido.

### Flicks

- Oleadas de 3 o 4 bots al azar, a distintas distancias, sin pisarse y enteros dentro del campo, contando el recorrido del strafe.
- Estático o strafe (lento, normal o rápido). Cada oleada sube velocidad, distancia y golpes al cuerpo. A la cabeza basta uno.
- Se miden el tiempo por bot y los grados por segundo.
- «Reiniciar oleada» pone bots nuevos y corta la racha, pero **lo ya disparado sigue contando**: si no, se podría maquillar la precisión.

### Control

- **Ratón** capturado, como en Valorant. **Puntero** libre, con la mirilla siguiéndolo. **Táctil**: se arrastra para apuntar y hay un botón de disparo. Gridshot y Microshot, solo con ratón.
- Con el ratón capturado, los botones están en la pausa (Esc). No hay atajo en la R a propósito: se pulsa sin querer, por la costumbre de recargar.

## Mirilla activa

- Se guarda una **referencia** (`mirilla:<id>`, `preset:<clave>` o `pro:<id>`) y una copia del código. Si se edita la mirilla guardada, el entrenamiento la sigue; si se borra, se usa la copia.
- Tabla `mirillas_activas` (una fila por perfil) y copia en `localStorage` (`ermelo:mirilla`), marcada como pendiente hasta que Supabase confirma. Manda la elegida más tarde. No va en `perfiles` para no volver a descargar las fotos de todos con cada cambio.
- `parseValorantCrosshair(code)` devuelve la configuración o un error en español. Con un código malo se conserva la última válida.
- La vista previa de Mirillas y el campo usan el mismo cálculo (`dibujoMirilla`).

### El formato de los códigos

Riot no lo publica. Esto sale de comparar códigos reales con los ajustes que da ProSettings:

- El color propio (`u;RRGGBBAA`) solo vale con `c;8` o `b;1`. Con otro color, es un resto que el juego ignora.
- El largo vertical (`0v`, `1v`) solo cuenta con `0g;1` o `1g;1`. Sin eso, es igual al horizontal.
- Lo que falta en el código está de serie: color 0 (blanco); contorno sí, 0,5 de opacidad y 1 de grosor; punto no, opacidad 1 y grosor 2; líneas interiores 0,8 / 6 / 2 / 3 (opacidad, largo, grosor y separación); exteriores 0,35 / 2 / 2 / 10. Parte de estos valores son deducción.
- La mirilla del campo no se abre al disparar ni al moverse: esos ajustes del código se aceptan, pero no se usan.

## Estadísticas y XP

- Precisión = impactos / (impactos + fallos). % de HS = HS / impactos. Los anticipados, los tardíos y los expirados van aparte. Sin datos sale «–», nunca un 0 % inventado.
- `sesiones_aim` guarda los recuentos. La web lee la vista `sesiones_aim_recientes` (las últimas 20 de cada uno en cada modo y sus récords), no la tabla entera, para no gastar el tráfico gratuito.
- El identificador de la sesión se crea al empezar, así que reintentar el guardado no la duplica. La fecha la pone la base de datos. Sin disparos no se guarda.
- El récord compara lo mismo con lo mismo: modo, dificultad y movimiento, y solo sesiones de 60 segundos. La primera marca no da XP de récord.
- XP: 5 por sesión de un minuto con 10 disparos o más, 2 por cada meta (precisión, HS y tiempo) y 4 por récord. Cuentan las 3 mejores del día, con el **tope compartido** con Gridshot y Microshot. Las cuentas están en `sesionAim.ts` y en la vista `dias_bots`: se cambian **en los dos sitios**.

## Sonido

Un solo `AudioContext` (`src/lib/audio.ts`) para la interfaz y el aim.
