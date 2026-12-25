# Er Melo de Cadiz

La web privada del equipo. Funciona nada más abrirla, con datos de ejemplo guardados en tu navegador. Cuando conectes Supabase, todo el equipo verá lo mismo en tiempo real.

Solo hace falta seguir los pasos una vez. Están pensados para Windows.

## 1. Probarla en tu PC

1. Instala **Node.js** (versión LTS) desde <https://nodejs.org>. Siguiente, siguiente, y listo.
2. Descarga el código: en GitHub, botón verde **Code > Download ZIP**. Descomprímelo y entra en la carpeta que tiene dentro `package.json`.
3. Haz clic en la barra de direcciones del Explorador, escribe `cmd` y pulsa Intro. Se abre una ventana negra en esa carpeta.
4. Escribe estas dos líneas, una detrás de otra:

   ```
   npm install
   npm run dev
   ```

5. Se abre el navegador. Entra con tu nombre y cualquier contraseña: en modo local no se comprueba. Para cerrarla, `Ctrl + C` en la ventana negra.

## 2. Crear la base de datos en Supabase (gratis)

1. Crea una cuenta en <https://supabase.com> y un proyecto nuevo (**New project**). Elige una región de Europa.
2. Ve a **Authentication > Sign In / Providers** y activa **Allow anonymous sign-ins**. Guarda. Sin esto no se puede entrar.
3. Ve a **SQL Editor**, abre una consulta nueva, pega **todo** el contenido de `supabase/schema.sql`. Antes de seguir, cambia `ESCRIBE_AQUI_LA_CONTRASEÑA` (está al principio) por la contraseña del equipo y pulsa **Run**. Si Supabase avisa de que la consulta tiene operaciones delicadas, confírmalo: el script solo toca sus propias tablas.
4. Pulsa **Connect**, arriba en el proyecto, y copia dos cosas: la **Project URL** y la **Publishable key**. También las tienes en **Settings > API Keys**.

> No uses nunca la *secret key* ni la *service_role*: esas se saltan todos los permisos.

## 3. Pegar las claves en `.env`

1. En la ventana negra, dentro de la carpeta del proyecto: `copy .env.example .env`
2. Ábrelo con `notepad .env` y rellena las dos líneas:

   ```
   VITE_SUPABASE_URL=https://tuproyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_xxxxxxxx
   ```

3. Guarda, para la web con `Ctrl + C` y vuelve a lanzar `npm run dev`. Si ha ido bien, desaparece el aviso amarillo de «Modo local». La web empieza vacía, solo con agentes y mapas: los datos de ejemplo no se suben.

## 4. Subirla gratis a Vercel

El código ya está en GitHub, así que no hace falta la ventana negra:

1. Entra en <https://vercel.com> y crea la cuenta gratis con **Continue with GitHub**, usando la misma cuenta de GitHub que tiene este repositorio.
2. Pulsa **Add New > Project**. Si te pide permiso para ver tus repositorios, dáselo a `ProyectoValorant`. Después pulsa **Import** a su lado.
3. Antes de publicar, abre **Environment Variables** y añade las dos líneas del paso 3: `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Lo demás déjalo como sale.
4. Pulsa **Deploy** y espera un minuto.

Comparte con el equipo la dirección de **producción** que sale en el proyecto (la corta, acabada en `.vercel.app`). Las otras direcciones largas son de prueba y pueden pedir cuenta de Vercel.

Desde entonces, cada cambio que llegue a la rama `main` se publica solo. Si cambias las variables después, ve a **Deployments** y pulsa **Redeploy** en la última para que hagan efecto.

> Este repositorio es **público**: no subas nunca la contraseña del equipo ni el archivo `.env`. Si algún día lo pones privado, ten en cuenta que el plan gratuito de Vercel solo publica los commits de repositorios privados cuyo autor es el dueño de la cuenta.

## Poner el logo

Sube el logo como `public/logo.png` (mejor con fondo transparente). En GitHub: carpeta `public`, **Add file > Upload files**. Sale solo en la barra, en la pantalla de entrada y en la portada.

## Subir clips

En **VODs y clips**, arrastra el vídeo a la página (o la carpeta donde guardas las grabaciones, y eliges cuáles). También vale el botón **Elegir vídeo**, que es lo que hay en el móvil.

- La web reduce el vídeo a 720p en tu navegador antes de subirlo. Un clip de 30 segundos se queda en unos 13 MB. Hasta que termine, no cierres la pestaña.
- **Máximo 5 minutos por clip.** Para partidas enteras, súbelas a YouTube como «oculto» y pega el enlace.
- Caben **900 MB** en total, unos 65 clips de 30 segundos. Al llenarse, hay que borrar alguno: al borrar el VOD se borra también su vídeo.
- El plan gratuito de Supabase da además 5 GB de descargas al mes (y otros 5 GB si salen de su caché). Un clip de 30 segundos visto por 7 personas gasta unos 90 MB. Si os pasáis, Supabase avisa por correo a quien administra el proyecto, y si se repite puede parar la web hasta el mes siguiente.
- Usa Chrome o Edge actualizados. Si grabas en HEVC (H.265), tu navegador tiene que poder leerlo; en H.264 no hay problema.

## Entrenador de aim

En **Entrenamiento > Aim** hay cuatro modos. Enlace directo: la dirección de la web acabada en `#/entrenamiento?ver=aim`.

| Modo | Qué mide | Cómo va |
| --- | --- | --- |
| **Trigger** | Tu reacción | Un bot quieto detrás de un escudo. Espera a que se active y dispara. Si te adelantas, pierdes la racha |
| **Flicks** | Tu desplazamiento y tu puntería | Oleadas de bots en sitios distintos, quietos o en strafe |
| **Gridshot** y **Microshot** | Tu ritmo | Los de la Semana de aim |

- En Trigger y Flicks hay cuatro dificultades. A la cabeza es HS y vale más; al cuerpo, en Flicks, hacen falta varios. Cuenta exactamente lo que ves dibujado.
- Se juega con la **sensibilidad de tu perfil**, que tiene que ser la misma que en Valorant (ver abajo). El giro es el de Valorant (0,07° por cada paso del ratón, por la sensibilidad) y la pantalla abarca los mismos 103°.
- En el ordenador, usa **Chrome, Edge, Opera o Firefox** al día: leen el ratón directamente, sin la aceleración de Windows. Si el navegador no puede, sale un aviso al empezar. **En el móvil** se puede jugar a Trigger y Flicks arrastrando el dedo.
- **Solo las sesiones de 60 segundos cuentan** para los récords. Trigger y Flicks también se pueden jugar sin límite: se guardan, pero sin récord. Las de 30 segundos de Gridshot y Microshot son para calentar y no se guardan.
- En Gridshot y Microshot, cada jugador elige el **color de sus bolas**. Se guarda en su perfil y solo lo ve él.
- Debajo tienes la **evolución**: precisión, HS, reacción y puntos de tus últimas 20 sesiones, o de las de un compañero.
- **Si se nota lento**, mira el resumen al terminar: dice cómo ha llegado el ratón y a cuántos fotogramas por segundo ha ido la imagen. Con menos de 50, quita el ahorro de batería del navegador y cierra lo que no uses.

### Tu mirilla en el entrenamiento

Se entrena con tu **mirilla activa**. Se elige con **Probar en entrenamiento**, en **Mirillas y DPI**, o en el desplegable **Mirilla activa** del propio entrenamiento, también a media partida. Valen las tuyas, las de tus compañeros, las de los pros y cinco que trae la web. Se queda guardada en tu perfil: al recargar, o en otro ordenador, sigue siendo la misma.

## Pre-aim, clearing y retakes en 3D

En **Entrenamiento > Pre-aim 3D** se entra en primera persona en los sites de los mapas marcados **En rotación** en la página de Mapas. Enlace directo: `#/entrenamiento?ver=3d`. Hace falta un ordenador con ratón.

- **Entry** empieza en la entrada de los atacantes, con bots en los ángulos típicos de la defensa. **Retake** empieza en el lado defensor, con la Spike plantada y los bots en post-plant.
- **Modo Chill**: los bots no disparan. **Modo Combate**: cuando te ven, avisan (se les pone el visor amarillo) y te disparan a los 0,8, 0,5 o 0,3 segundos.
- **Controles**: `WASD` para moverte, clic para disparar, `1` Vandal, `2` Phantom, `R` recargar, `4` desactivar la Spike, `G` guía de clearing y `Esc` pausa. En la pausa y al acabar la ronda, `R` reinicia la zona.
- **La gráfica de error**, a la derecha, enseña tus últimos 20 disparos: azul si te estabas moviendo y naranja por la ráfaga. Sin barra, la bala ha ido al centro.
- **La Spike** explota a los 45 segundos. Desactivarla son 7 segundos y a los 3,5 se guarda la mitad, aunque sueltes el `4`.
- Se juega con la sensibilidad de tu perfil y con tu mirilla activa. En la pausa está el panel de **calibración**, con el eDPI, los centímetros por vuelta y si el ratón se lee directamente.
- Cada sesión se guarda por mapa, site y fase, y debajo tienes la evolución: HS, disparos limpios, tiempo y rondas ganadas.
- **Los mapas son blockouts**: paredes y cajas a escala, sin el arte de Riot. Sirven para aprender ángulos y recorridos, no son una copia exacta.

## Semana de aim y premios

En **Entrenamiento > Semana de aim** hay una clasificación nueva cada semana, con lo que falta para que se cierre y las semanas anteriores. Enlace directo: `#/entrenamiento?ver=semana`.

- **Tus puntos** son tu mejor partida de la semana en Gridshot más la mejor en Microshot, de las de 60 segundos. Si hay empate, gana la mejor precisión y, si sigue, quien lo hizo antes.
- **La semana** va de lunes a domingo y se cierra el lunes a las 00:00, hora de España. La cierra la base de datos cuando alguien abre la web, así que da igual si a esa hora no hay nadie.
- **Los premios** se reclaman ahí mismo o en tu perfil, y se ponen y se quitan en **Tus premios de aim**, en tu perfil. Puedes llevar un marco, un título y una insignia a la vez.

| Quién | Premio |
| --- | --- |
| 1.º | Marco de Campeón y título «Aim Demon Semanal» |
| 2.º y 3.º | Marco de Podio y título «Podio Semanal» |
| Quien juegue 3 días distintos | Insignia «Fijo en el Calentamiento» |

Si solo juega uno, no hay podio, pero la insignia sí se puede ganar. Lo que ya se ha cerrado no cambia, aunque después se borre alguna marca. Los nombres de los premios se cambian en `src/data/premios.ts`.

## DPI y sensibilidad

Cada jugador tiene un solo DPI y una sola sensibilidad, guardados en su perfil. Se pueden cambiar en **Mirillas y DPI**, en **Entrenamiento** y en **Equipo** (con el lápiz), y el cambio sale en los tres sitios. El eDPI se calcula solo: DPI por sensibilidad. Vale escribir `0,35` o `0.35`.

Las mirillas guardadas antes conservan la sensibilidad que llevaran apuntada. Si no es la de tu perfil, sale un botón para usarla.

## Rango de entreno y gráficas

En **Entrenamiento > Rango y gráficas** se ve cuánto entrena cada uno, por semanas o por meses y por tipo de fallo. Arriba se elige a quién ver, o a todo el equipo. Cada tarjeta de **Equipo** enseña también el rango de entreno.

El rango sube con XP, y premia más la constancia que la puntería:

| Qué | XP | Tope |
| --- | --- | --- |
| Hacer la rutina de un fallo (botón **Hoy he hecho la rutina**) | 20 | 3 al día |
| Corregir un fallo | 40 si se hizo su rutina 2 días o más; si no, 10 | 2 al día |
| Entrenar con el equipo: scrim, entrenamiento o repaso de VODs del calendario, ya pasado, con dos «Voy» o más | 25 | 1 al día |
| Sesión de aim de 60 segundos | 5; en Trigger, Flicks y el pre-aim 3D, 2 más por cada meta. En Trigger y Flicks, 4 por récord | Las 3 mejores del día |
| Apuntar un fallo | 5 | 2 al día |
| Entrenar 3 días en una semana (de lunes a domingo) | 50, o 100 si son 5 días | 1 a la semana |

La XP se calcula con lo que hay apuntado, así que si se borra un fallo se pierde lo que sumó por apuntarlo y corregirlo. Sus rutinas hechas siguen contando. El diario no suma, porque las entradas privadas solo las ve su autor. Los rangos y los puntos se cambian en `src/data/niveles.ts`.

## Perfil y vitrina

En **Equipo**, al pulsar una tarjeta se abre el perfil del jugador, con su agente a lo grande, su rango, sus números y sus últimas partidas. Tu nombre, abajo a la izquierda, lleva al tuyo.

- **El agente de la vitrina** sale solo: el que más juega según **Partidas** y, si no tiene ninguna apuntada, el primero de su Main Pool. En **Editar mi perfil** puedes fijar otro.
- **«Mi perfil»** es el del nombre con el que has entrado. La vitrina solo se cambia desde ahí; los demás datos los puede editar cualquiera, con el lápiz.
- **Las imágenes de los agentes** son de Riot Games y se cargan de <https://valorant-api.com>, un servicio gratuito que no es de Riot. Si no cargan, sale el símbolo del rol. Riot permite usarlas en proyectos de fans gratuitos con el aviso que hay al pie de cada página: no lo quites. Su política no permite usarlas en juegos, así que no van en el entrenador de aim: sus bots son un diseño propio.

## Rango competitivo

En **Equipo**, cada tarjeta enseña el rango del jugador. Se cambia con el lápiz: rango, y si quieres los RR y el pico. Quien no lo haya puesto sale como «Sin clasificar».

De momento se pone a mano. La web está preparada para actualizarlo sola si algún día se conecta una API: [docs/API_RANGOS.md](docs/API_RANGOS.md).

## Quién puede ver qué

- **Sin la contraseña** no se lee ni se escribe nada. La comprueba la base de datos, no el navegador.
- **Con la contraseña** se puede ver y editar todo lo compartido. También se puede entrar con el nombre de otro: la web se fía del equipo.
- **Clips subidos:** los mismos permisos. El reproductor usa un enlace que caduca en 24 horas; quien lo copie puede ver ese clip hasta entonces.
- **Entradas privadas del diario:** solo se ven con el PIN personal de su autor, que se crea la primera vez que alguien guarda algo en privado. La base de datos no se las envía a nadie más.
- **Quien administra el proyecto de Supabase** puede leer toda la base de datos, incluidas las entradas privadas.
- **En modo local** no hay protección real: los datos están en tu navegador.

Elige una contraseña que no se pueda adivinar por el nombre del equipo. Al final de `supabase/schema.sql` tienes la línea para cambiarla y la de quitar un PIN olvidado.

## Cosas que conviene saber

- Supabase pausa los proyectos gratuitos que pasan una semana sin uso. No se borra nada: se reactiva desde su web con un botón.
- Rotación y agentes son los del parche 13.11 (diciembre de 2026). Cuando Riot cambie algo, se actualiza desde la propia web: interruptor en **Mapas**, y botones **Añadir mapa** y **Añadir agente nuevo**.

## Para quien toque el código

- `src/lib/supabase.ts`: único punto que habla con Supabase, y elige entre Supabase y modo local.
- `src/lib/local.ts`: modo local. `src/lib/store.tsx`: estado de la web y guardado.
- `src/lib/clips.ts`: lee lo que se arrastra y reduce el vídeo (con [Mediabunny](https://mediabunny.dev)). `src/lib/subidas.tsx`: cola de subidas.
- `src/lib/partidaAim.ts`: el campo del entrenador de aim (ratón, dedo, reloj y dibujo). Las reglas de cada modo, los bots, las mirillas y lo que se guarda se explican en [docs/ENTRENADOR_AIM.md](docs/ENTRENADOR_AIM.md).
- `pruebas/`: pruebas de esa lógica. Se pasan con `npm run pruebas`.
- `src/lib/semanaAim.ts`: clasificación semanal, cierre e inventario de premios. Las mismas reglas están en `supabase/schema.sql` (`aim_por_semana` y `cerrar_semanas_aim()`): se cambian en los dos sitios.
- `src/lib/sensibilidad.ts`: límites, lectura y eDPI. Los campos están en `src/components/Sensibilidad.tsx`.
- `src/lib/progreso.ts`: XP, rango de entreno y cuentas de las gráficas (con [Recharts](https://recharts.org)).
- `src/lib/rangos.ts`: orden de los rangos, tope de RR y pico.
- `src/data/`: agentes, mapas, rangos, rangos de entreno, premios de aim, rutinas de entrenamiento y datos de ejemplo.
- `src/pages/`: una página por sección. `src/index.css`: colores y tipografías.
- `npm run build` comprueba los tipos y compila en `dist/`. `npm run demo` genera un único archivo HTML en `demo/`.
