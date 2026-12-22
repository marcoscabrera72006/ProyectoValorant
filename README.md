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

## Quién puede ver qué

- **Sin la contraseña** no se lee ni se escribe nada. La comprueba la base de datos, no el navegador.
- **Con la contraseña** se puede ver y editar todo lo compartido. También se puede entrar con el nombre de otro: la web se fía del equipo.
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
- `src/data/`: agentes, mapas, rutinas de entrenamiento y datos de ejemplo.
- `src/pages/`: una página por sección. `src/index.css`: colores y tipografías.
- `npm run build` comprueba los tipos y compila en `dist/`. `npm run demo` genera un único archivo HTML en `demo/`.
