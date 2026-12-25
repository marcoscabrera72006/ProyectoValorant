# Entrenador 3D: pre-aim, clearing y retakes

Lo pidió Marcos el 25/12/2026, con una especificación y parte del código. Este documento recoge las reglas y las decisiones, para no romperlas al tocarlo.

## Dónde está cada cosa

| Qué | Archivo |
| --- | --- |
| Armas, recoil, zona muerta, tiempos y colores | `src/data/entreno3d.ts` |
| Tipos de los mapas, lista de mapas y blockouts | `src/data/maps3d/types.ts`, `index.ts` y una carpeta por mapa |
| Motor: ratón, teclado, reloj, reglas y bucle | `src/lib/partida3d.ts` |
| Dibujo (Three.js) | `src/lib/escena3d.ts` y `src/lib/spikeVisual.ts` |
| Ratón y cámara | `src/hooks/useValorantPointerLock.ts` |
| Movimiento y choques | `src/lib/fpsMovement.ts` |
| Daño, ritmo, recarga, recoil y error por movimiento | `src/lib/armas3d.ts` |
| Bots: forma, jiggle, strafe, vista y disparos | `src/lib/bots3d.ts` |
| Rayos contra paredes, cajas y suelo | `src/lib/mundo3d.ts` |
| Spike, pitidos y defuse | `src/lib/spike.ts` |
| Sonidos | `src/lib/sound.ts` |
| Lo que se guarda y la XP | `src/lib/sesion3d.ts` |
| Ajustes de cada ordenador (`localStorage`) | `src/lib/ajustes3d.ts` |
| Pantalla | `src/components/PanelEntreno3D.tsx`, `Entrenador3D.tsx`, `Hud3D.tsx`, `Ajustes3D.tsx`, `Evolucion3D.tsx` y `PlanoSite.tsx` |

Las reglas no saben nada de React ni de Three.js, y tienen pruebas: `npm run pruebas`. La pestaña se carga con `lazy`: quien no entra en ella no descarga ni el motor ni los mapas.

## Reglas

- **Cámara:** FOV vertical fijo de 70,5 grados, 103 en horizontal a 16:9. Cada paso del ratón gira 0,07 grados por la sensibilidad. El giro se acumula en `useRef`, sin pasar por React.
- **Sensibilidad y mirilla:** las del perfil y la activa, las mismas que en el resto de la web. No hay otras aquí.
- **Zona muerta:** hasta el 27,5 % de la velocidad máxima la bala sale limpia. Se puede cambiar de 0 a 35 %.
- **Recoil:** balas 1 y 2 al centro, 3 a 6 suben y desde la 7 se quedan arriba con vaivén. Se olvida a los 0,40 s (Vandal) o 0,35 s (Phantom).
- **Bots:** 150 de vida. `PARTES` se dibuja **y** se comprueba al disparar: no separes el dibujo de la zona de impacto. La cabeza está a 1,5 m, la altura a la que apunta la guía.
- **Modo Combate:** el bot reacciona solo con línea de visión limpia, y si te pierde de vista empieza de cero. Cada bala quita 40 de tus 150. Morir es perder la ronda.
- **Estáticos:** con el movimiento apagado, el bot que hace jiggle se queda asomado. Detrás de su caja no se entrenaría nada.
- **Retake con Spike:** limpiar no basta, hay que desactivarla. Sin la cuenta atrás, se gana al limpiar. Desactivando no se anda ni se dispara, como en Valorant.
- **La tecla `R`** recarga mientras se juega. En la pausa y al acabar la ronda, reinicia la zona.

## Lo que se guarda

- Una fila en `sesiones_3d` por cada vez que se entrena una zona (mapa, site y fase), con todas sus rondas. Se cierra al cambiar de zona o al salir.
- Se guardan recuentos. Los porcentajes se calculan en la web.
- Hay una copia en `localStorage` hasta que se guarda de verdad: si se cierra la pestaña o no hay conexión, se sube la próxima vez.
- **XP:** cuenta como una sesión de aim, dentro del mismo tope de tres al día. Hace falta un minuto y diez disparos. Cada meta suma: 50 % de HS, 80 % de disparos limpios y, en Combate, tres rondas o más ganando el 60 %.
- Las cuentas de `recientes3D` y `diasBots` están también en las vistas `sesiones_3d_recientes` y `dias_bots`: se cambian en los dos sitios.

## Los mapas

Hay blockout de los 7 mapas en rotación el 25/12/2026, con todos sus sites (16): Abyss, Bind, Corrode, Haven, Lotus, Summit y Sunset. La lista que se ve sale solo de los que están «En rotación» en Mapas. Si se marca uno sin blockout, la web lo dice en vez de enseñar otro.

**Qué es fiel y qué no:**

- **A escala, medido sobre el plano oficial:** las paredes, dónde está y cuánto ocupa cada caja, y la zona de plantar. Un paso del plano son unos 13 cm.
- **Estimado:** todas las alturas, porque el plano no las dice. Las paredes miden 4 m; las cajas grandes, 2,2 m (tapan a un bot de pie); las pequeñas y los muretes, 1,1 m, y las torres, 2,8 m (2,2 y 2,4 m en Abyss B y Lotus B).
- **Simplificado:** el suelo es plano, sin rampas ni desniveles. A las torres no se sube: son para que te vigilen desde arriba. Los pasillos que salen de la zona están cerrados con una pared, y los bordes de Abyss tienen un bordillo para no caerse.
- **Puesto a mano:** los bots, las rutas y las Spikes, en sitios de uso habitual. No salen de datos de partidas.

El ejemplo de Bind A que pasó Marcos marcó la estructura del archivo; las medidas se cambiaron por las del plano.

**Para añadir o corregir un mapa:** una carpeta con un archivo por site y una línea en `src/data/maps3d/index.ts`. En el blockout se entra siempre hacia `-z`. `pruebas/mapas3d.test.ts` comprueba, en cada site y fase, que no haya huecos en las paredes, que la ruta se pueda andar, que desde cada marca se vea a su bot, que nadie te vea al aparecer, que quien hace jiggle se esconda de verdad y que se llegue a la Spike.

No se pueden subir al repositorio los planos ni nada dibujado por Riot: sus normas no dejan usar su arte en otros juegos. Aquí solo hay medidas.

## Lo que cambia en los archivos de Marcos

Se han integrado tal cual, menos esto:

- `useValorantPointerLock.ts`: captura con la función que ya usaba el entrenador de aim, porque un navegador que no conoce la lectura directa ignora la opción sin avisar y salía «Activo» sin serlo. También descarta el salto que llega al capturar el ratón y al pasar a pantalla completa.
- `fpsMovement.ts`: los choques tienen en cuenta el giro de cada bloque (`rotationY`) y se puede pasar por debajo de lo que está en alto.
- `updateSpike`: se puede reiniciar para otra ronda y apagar la cuenta atrás.
- `sound.ts`: usa el mismo contexto de audio que el resto de la web y tiene cuatro sonidos más (aviso y disparo del bot, golpe recibido y recarga).
