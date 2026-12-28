-- ============================================================================
--  ER MELO DE CADIZ · Base de datos (Supabase / PostgreSQL)
--  Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo,
--  cambia ESCRIBE_AQUI_LA_CONTRASEÑA (está un poco más abajo) por la de tu equipo > Run.
--  Cámbiala solo allí, en Supabase: este archivo está en un repositorio público.
--  Se puede ejecutar más de una vez sin perder datos.
--
--  ANTES: activa "Allow anonymous sign-ins" en Authentication > Sign In / Providers.
--  (Cada navegador recibe una identidad invisible; sin la contraseña del equipo
--   esa identidad no puede leer ni escribir nada.)
-- ============================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- 1. Zona privada: contraseña, miembros y PIN. La web NO puede leer este esquema.
-- ---------------------------------------------------------------------------
create schema if not exists privado;
revoke all on schema privado from public;

create table if not exists privado.config (
  id         boolean primary key default true check (id),
  clave_hash text not null
);

-- >>> CONTRASEÑA DEL EQUIPO: escríbela entre los $clave$, en lugar de ESCRIBE_AQUI_LA_CONTRASEÑA. <<<
-- Solo se usa la primera vez. Al final del archivo se explica cómo cambiarla después.
do $$
declare
  clave text := $clave$ESCRIBE_AQUI_LA_CONTRASEÑA$clave$;
begin
  if exists (select 1 from privado.config) then return; end if;
  if trim(clave) = '' or clave like 'ESCRIBE_AQUI%' then
    raise exception 'Falta escribir la contraseña del equipo. Está al principio de este archivo, entre los $clave$. Cámbiala y vuelve a pulsar Run.';
  end if;
  insert into privado.config (clave_hash) values (extensions.crypt(trim(clave), extensions.gen_salt('bf', 10)));
end $$;

create table if not exists privado.miembros (
  uid    uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  desde  timestamptz not null default now()
);

create table if not exists privado.intentos (
  uid    uuid primary key references auth.users (id) on delete cascade,
  fallos int not null default 0,
  desde  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Tablas de la web
-- ---------------------------------------------------------------------------
create table if not exists public.agentes (
  id     uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  rol    text not null check (rol in ('Duelista', 'Iniciador', 'Controlador', 'Centinela'))
);

create table if not exists public.mapas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null unique,
  en_rotacion boolean not null default false,
  sitios      int not null default 2 check (sitios between 1 and 4),
  descripcion text not null default ''
);

create table if not exists public.perfiles (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null check (length(trim(nombre)) between 1 and 40),
  riot_id        text not null default '',
  rol_principal  text not null check (rol_principal in ('Duelista', 'Iniciador', 'Controlador', 'Centinela', 'Flex')),
  rol_secundario text check (rol_secundario in ('Duelista', 'Iniciador', 'Controlador', 'Centinela', 'Flex')),
  agentes        text[] not null default '{}',
  creado         timestamptz not null default now()
);
alter table public.perfiles drop constraint if exists perfiles_rol_principal_check;
alter table public.perfiles add constraint perfiles_rol_principal_check
  check (rol_principal in ('Duelista', 'Iniciador', 'Controlador', 'Centinela', 'Flex'));
alter table public.perfiles drop constraint if exists perfiles_rol_secundario_check;
alter table public.perfiles add constraint perfiles_rol_secundario_check
  check (rol_secundario in ('Duelista', 'Iniciador', 'Controlador', 'Centinela', 'Flex'));
create unique index if not exists perfiles_nombre_unico on public.perfiles (lower(trim(nombre)));
-- Rango competitivo, escrito como 'Oro 2'. Vacío (null) es «Sin clasificar».
alter table public.perfiles add column if not exists rango text;
alter table public.perfiles add column if not exists rr int;
alter table public.perfiles add column if not exists rango_pico text;
alter table public.perfiles drop constraint if exists perfiles_rango;
alter table public.perfiles add constraint perfiles_rango check (
  rango      ~ '^((Hierro|Bronce|Plata|Oro|Platino|Diamante|Ascendente|Inmortal) [123]|Radiante)$' and
  rango_pico ~ '^((Hierro|Bronce|Plata|Oro|Platino|Diamante|Ascendente|Inmortal) [123]|Radiante)$' and
  rr >= 0);
-- DPI del ratón y sensibilidad de Valorant. Es el único sitio donde se guardan los de cada jugador:
-- Mirillas, Equipo y Entrenamiento leen y cambian estas dos columnas. El eDPI se calcula en la web.
alter table public.perfiles add column if not exists dpi int;
alter table public.perfiles add column if not exists sensibilidad numeric;
alter table public.perfiles drop constraint if exists perfiles_raton;
alter table public.perfiles add constraint perfiles_raton check (
  dpi between 50 and 100000 and sensibilidad between 0.01 and 10);
-- El agente que cada uno fija para la vitrina de su perfil. Vacío (null): la web lo elige sola.
alter table public.perfiles add column if not exists agente_main text;
-- Foto de perfil comprimida (data URL ligera) o retrato de agente ('agente:Jett').
alter table public.perfiles add column if not exists avatar text;
alter table public.perfiles drop constraint if exists perfiles_avatar_len;
alter table public.perfiles add constraint perfiles_avatar_len check (avatar is null or length(avatar) <= 120000);
-- Lo que lleva puesto en la vitrina, con las claves de src/data/premios.ts. La web solo lo enseña si
-- además lo tiene en su inventario (premios_aim).
alter table public.perfiles add column if not exists marco text;
alter table public.perfiles add column if not exists titulo text;
alter table public.perfiles add column if not exists insignia text;
-- Baño de luz sutil del color del rango competitivo en la tarjeta de Equipo y la vitrina.
alter table public.perfiles add column if not exists brillo_rango boolean not null default false;
-- Niveles de dominio del Agent Pool (`{ "Omen": "dominado", "Astra": "solido", "Viper": "aprendiendo" }`).
alter table public.perfiles add column if not exists agentes_tiers jsonb not null default '{}'::jsonb;
-- Color de las bolas de Gridshot y Microshot, como '#ff4655'. Vacío (null): el de serie.
alter table public.perfiles add column if not exists color_bolas text check (color_bolas ~ '^#[0-9a-f]{6}$');

create table if not exists public.diario (
  id        uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  fecha     date not null default current_date,
  titulo    text not null,
  texto     text not null default '',
  animo     int not null default 3 check (animo between 1 and 5),
  publica   boolean not null default false,
  creado    timestamptz not null default now()
);

create table if not exists public.vods (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null,
  url        text not null,
  mapa_id    uuid references public.mapas (id) on delete set null,
  jugadores  uuid[] not null default '{}',
  tipo_error text,
  notas      text not null default '',
  perfil_id  uuid references public.perfiles (id) on delete set null,
  creado     timestamptz not null default now()
);
-- Un VOD es un enlace, o un vídeo subido al almacén "clips" (entonces `url` va vacía).
alter table public.vods add column if not exists archivo text;
alter table public.vods add column if not exists tamano bigint; -- lo que ocupa, en bytes
alter table public.vods drop constraint if exists vods_url_check;
alter table public.vods drop constraint if exists vods_origen;
alter table public.vods add constraint vods_origen
  check (case when archivo is null then url ~* '^https?://' else url = '' and coalesce(tamano, 0) > 0 end);
alter table public.vods drop constraint if exists vods_tipo_error_check;
alter table public.vods add constraint vods_tipo_error_check
  check (tipo_error is null or tipo_error in ('Mecánica/Aim', 'Mental/Concentración', 'Posicionamiento', 'Utilidad'));

create table if not exists public.fallos (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  fecha       date not null default current_date,
  categoria   text not null check (categoria in ('Mecánica/Aim', 'Mental/Concentración', 'Posicionamiento', 'Utilidad')),
  descripcion text not null,
  rutina      text not null default '',
  estado      text not null default 'En progreso' check (estado in ('En progreso', 'Corregido')),
  vod_id      uuid references public.vods (id) on delete set null,
  creado      timestamptz not null default now()
);
-- Cuándo se marcó como corregido. Vacío en los que se corrigieron antes de existir la columna.
alter table public.fallos add column if not exists corregido_en timestamptz;

-- Una fila por cada día en que alguien hace la rutina de un fallo. Lleva su categoría para que
-- siga contando en las gráficas y en el rango de entreno aunque luego se borre el fallo.
create table if not exists public.rutinas_hechas (
  id        uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  fallo_id  uuid references public.fallos (id) on delete set null,
  categoria text not null check (categoria in ('Mecánica/Aim', 'Mental/Concentración', 'Posicionamiento', 'Utilidad')),
  fecha     date not null default current_date,
  creado    timestamptz not null default now(),
  unique (fallo_id, fecha)
);
create index if not exists rutinas_hechas_perfil on public.rutinas_hechas (perfil_id);

create table if not exists public.reacciones (
  id          uuid primary key default gen_random_uuid(),
  objeto_tipo text not null check (objeto_tipo in ('diario', 'fallo', 'vod')),
  objeto_id   uuid not null,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  tipo        text not null,
  unique (objeto_tipo, objeto_id, perfil_id, tipo)
);

create table if not exists public.comentarios (
  id          uuid primary key default gen_random_uuid(),
  objeto_tipo text not null check (objeto_tipo in ('diario', 'fallo', 'vod')),
  objeto_id   uuid not null,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  texto       text not null,
  segundo     int check (segundo >= 0),
  creado      timestamptz not null default now()
);

create table if not exists public.puntuaciones (
  id         uuid primary key default gen_random_uuid(),
  mapa_id    uuid not null references public.mapas (id) on delete cascade,
  perfil_id  uuid not null references public.perfiles (id) on delete cascade,
  nota       int not null check (nota between 1 and 10),
  comentario text not null default '',
  unique (mapa_id, perfil_id)
);

create table if not exists public.composiciones (
  id      uuid primary key default gen_random_uuid(),
  mapa_id uuid not null references public.mapas (id) on delete cascade,
  nombre  text not null,
  huecos  jsonb not null default '[]', -- [{ "agente": "Jett", "perfil_id": "…" }, …] (5)
  notas   text not null default '',
  creado  timestamptz not null default now()
);

create table if not exists public.tacticas (
  id          uuid primary key default gen_random_uuid(),
  mapa_id     uuid not null references public.mapas (id) on delete cascade,
  lado        text not null check (lado in ('Ataque', 'Defensa')),
  tipo        text not null check (tipo in ('Default', 'Execute', 'Pistol', 'Retake', 'Anti-Eco', 'Micro-combo', 'Reacción')),
  titulo      text not null,
  descripcion text not null default '',
  claves      text not null default '',
  creado      timestamptz not null default now()
);
alter table public.tacticas drop constraint if exists tacticas_tipo_check;
alter table public.tacticas add constraint tacticas_tipo_check
  check (tipo in ('Default', 'Execute', 'Pistol', 'Retake', 'Anti-Eco', 'Micro-combo', 'Reacción'));
alter table public.tacticas add column if not exists estado text not null default 'Activa'
  check (estado in ('Teoría', 'En pruebas', 'Activa', 'Archivada'));
alter table public.tacticas add column if not exists codigo_igl text not null default '';
alter table public.tacticas add column if not exists por_rol jsonb not null default '{}';
alter table public.tacticas add column if not exists condicion text not null default '';

create table if not exists public.dominadas (
  id         uuid primary key default gen_random_uuid(),
  tactica_id uuid not null references public.tacticas (id) on delete cascade,
  perfil_id  uuid not null references public.perfiles (id) on delete cascade,
  unique (tactica_id, perfil_id)
);

create table if not exists public.disponibilidad (
  id        uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  semana    date not null,               -- lunes de esa semana
  huecos    text[] not null default '{}', -- '0-Tarde' = lunes tarde … '6-Late' = domingo late
  unique (perfil_id, semana)
);

create table if not exists public.eventos (
  id      uuid primary key default gen_random_uuid(),
  tipo    text not null check (tipo in ('Scrim', 'Premier', 'Entrenamiento', 'Ranked 5-stack', 'Repaso de VODs')),
  titulo  text not null,
  fecha   date not null,
  hora    text not null check (hora ~ '^\d{2}:\d{2}$'),
  mapa_id uuid references public.mapas (id) on delete set null,
  foco    text not null default ''
);
alter table public.eventos drop constraint if exists eventos_tipo_check;
alter table public.eventos add constraint eventos_tipo_check
  check (tipo in ('Scrim', 'Premier', 'Entrenamiento', 'Ranked 5-stack', 'Repaso de VODs'));

create table if not exists public.asistencias (
  id        uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  estado    text not null check (estado in ('Voy', 'En duda', 'No puedo')),
  unique (evento_id, perfil_id)
);

create table if not exists public.partidas (
  id      uuid primary key default gen_random_uuid(),
  fecha   date not null default current_date,
  rival   text not null,
  mapa_id uuid references public.mapas (id) on delete set null,
  tipo    text not null check (tipo in ('Scrim', 'Ranked', 'Torneo', 'Amistoso')),
  favor   int not null check (favor >= 0),
  contra  int not null check (contra >= 0),
  ot      boolean not null default false,
  notas   text not null default '',
  creado  timestamptz not null default now()
);
-- Identificador de partida de Riot/HenrikDev para evitar duplicados al importar automáticamente.
alter table public.partidas add column if not exists riot_match_id text;
create unique index if not exists partidas_riot_match_unico
  on public.partidas (riot_match_id) where riot_match_id is not null;
-- Marcador completo (10 jugadores + ACS, % HS, ADR, FK) al importar una partida desde Valorant.
alter table public.partidas add column if not exists resumen jsonb;
-- Análisis post-scrim (AAR) y etiquetas de causa raíz en rondas perdidas.
alter table public.partidas add column if not exists fallos_scrim text[] not null default '{}';
alter table public.partidas drop constraint if exists partidas_fallos_scrim_check;
alter table public.partidas add constraint partidas_fallos_scrim_check
  check (fallos_scrim <@ array['Timing', 'Spacing', 'Comms', 'Utilidad', 'Mecánicas']::text[]);
alter table public.partidas add column if not exists aar jsonb;

create table if not exists public.partida_stats (
  id         uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.partidas (id) on delete cascade,
  perfil_id  uuid not null references public.perfiles (id) on delete cascade,
  agente     text,
  k          int not null default 0 check (k >= 0),
  d          int not null default 0 check (d >= 0),
  a          int not null default 0 check (a >= 0),
  unique (partida_id, perfil_id)
);

create table if not exists public.mirillas (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.perfiles (id) on delete cascade,
  nombre       text not null,
  codigo       text not null,
  sensibilidad numeric check (sensibilidad > 0), -- estos dos son un apunte de cuando se guardó la mirilla:
  dpi          int check (dpi > 0),              -- los del jugador están en su perfil
  notas        text not null default '',
  creado       timestamptz not null default now()
);

-- Calentamiento de aim. Solo se guardan las partidas de 60 s: son las que cuentan para el ranking.
create table if not exists public.puntuaciones_aim (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.perfiles (id) on delete cascade,
  modo         text not null check (modo in ('Gridshot', 'Microshot')),
  puntos       int not null check (puntos >= 0),
  precision    numeric not null check (precision between 0 and 100), -- en %
  aciertos     int not null check (aciertos >= 0),
  fallos       int not null check (fallos >= 0),
  sensibilidad numeric not null check (sensibilidad > 0),
  creado       timestamptz not null default now()
);
create index if not exists puntuaciones_aim_mejores
  on public.puntuaciones_aim (perfil_id, modo, puntos desc, precision desc, creado);

-- La mirilla con la que entrena cada jugador: una fila por perfil. `ref` dice cuál es (una guardada, una de
-- la web o la de un profesional); `nombre` y `codigo` son la copia para cuando esa ya no exista.
create table if not exists public.mirillas_activas (
  id        uuid primary key default gen_random_uuid(),
  perfil_id uuid not null unique references public.perfiles (id) on delete cascade,
  ref       text not null check (ref ~ '^(mirilla|preset|pro):.+$'),
  nombre    text not null,
  codigo    text not null check (length(codigo) between 1 and 600),
  elegida   timestamptz not null default now()
);

-- Sesiones de Trigger y Flicks. Se guardan los recuentos de lo que ha pasado; la precisión y el % de HS se
-- calculan en la web. `ms_medio` y `ms_mejor` son la reacción en Trigger y lo que se tarda con cada bot en Flicks.
create table if not exists public.sesiones_aim (
  id             uuid primary key default gen_random_uuid(),
  perfil_id      uuid not null references public.perfiles (id) on delete cascade,
  modo           text not null check (modo in ('Trigger', 'Flicks')),
  dificultad     text not null check (dificultad in ('Fácil', 'Media', 'Difícil', 'Extrema')),
  movimiento     text not null check (movimiento in ('Estático', 'Strafe')),
  velocidad      text check (velocidad in ('Lenta', 'Normal', 'Rápida')),
  control        text not null check (control in ('Ratón', 'Puntero', 'Táctil')),
  duracion       int not null check (duracion > 0), -- en segundos
  completa       boolean not null,                  -- duró los 60 s: solo esas valen para el récord
  puntos         int not null check (puntos >= 0),
  cabeza         int not null check (cabeza >= 0),
  cuerpo         int not null check (cuerpo >= 0),
  fallos         int not null check (fallos >= 0),
  anticipados    int not null default 0 check (anticipados >= 0),
  expirados      int not null default 0 check (expirados >= 0),
  tardios        int not null default 0 check (tardios between 0 and expirados),
  ms_medio       numeric check (ms_medio > 0),
  ms_mejor       numeric check (ms_mejor > 0),
  anticipo_medio numeric check (anticipo_medio >= 0),
  giro_medio     numeric check (giro_medio >= 0),
  racha          int not null default 0 check (racha between 0 and cabeza + cuerpo),
  bots           int not null default 0 check (bots >= 0),
  oleadas        int check (oleadas > 0),
  mirilla        text not null default '',
  mirilla_codigo text,
  sensibilidad   numeric check (sensibilidad > 0),
  meritos        int not null default 0 check (meritos between 0 and 3),
  record         boolean not null default false,
  creado         timestamptz not null default now(),
  check (cabeza + cuerpo + fallos + anticipados + expirados > 0),
  check (ms_mejor <= ms_medio),
  check ((movimiento = 'Strafe') = (velocidad is not null)),
  check (completa or not record)
);
create index if not exists sesiones_aim_recientes_idx on public.sesiones_aim (perfil_id, modo, creado desc);

-- Sesiones del entrenador 3D (pre-aim, clearing y retakes): una fila por cada vez que alguien entrena una zona,
-- es decir, un mapa, un site y una fase. `limpios` son los disparos sin error por movimiento (sin barra azul) y
-- `ms_medio` y `ms_mejor`, lo que se tarda en ganar una ronda. Los porcentajes se calculan en la web.
create table if not exists public.sesiones_3d (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.perfiles (id) on delete cascade,
  mapa         text not null check (mapa ~ '^[a-z0-9-]{2,30}$'), -- el id de src/data/maps3d
  site         text not null check (site in ('A', 'B', 'C')),
  modo         text not null check (modo in ('entry', 'retake')),
  arma         text not null check (arma in ('Vandal', 'Phantom')),
  combate      boolean not null, -- los bots disparaban en todas las rondas
  dificultad   text not null check (dificultad in ('Fácil', 'Normal', 'Difícil')),
  movimiento   boolean not null,
  spike        boolean not null, -- retake con cuenta atrás
  duracion     int not null check (duracion > 0), -- en segundos, sin las pausas
  rondas       int not null check (rondas >= 0),
  ganadas      int not null check (ganadas between 0 and rondas),
  bajas        int not null check (bajas >= 0),
  cabeza       int not null check (cabeza >= 0),
  cuerpo       int not null check (cuerpo >= 0),
  fallos       int not null check (fallos >= 0),
  limpios      int not null check (limpios between 0 and cabeza + cuerpo + fallos),
  ms_medio     numeric check (ms_medio > 0),
  ms_mejor     numeric check (ms_mejor > 0),
  sensibilidad numeric check (sensibilidad > 0),
  meritos      int not null default 0 check (meritos between 0 and 3),
  creado       timestamptz not null default now(),
  check (cabeza + cuerpo + fallos + rondas > 0),
  check (ms_mejor <= ms_medio),
  check ((ganadas > 0) = (ms_medio is not null)),
  check (modo = 'retake' or not spike)
);
create index if not exists sesiones_3d_recientes_idx on public.sesiones_3d (perfil_id, creado desc);

-- Clasificación de cada semana de aim ya cerrada. La escribe solo cerrar_semanas_aim().
create table if not exists public.semanas_aim (
  id         uuid primary key default gen_random_uuid(),
  semana     date not null check (extract(isodow from semana) = 1), -- su lunes
  perfil_id  uuid not null references public.perfiles (id) on delete cascade,
  puesto     int not null check (puesto > 0),
  puntos     int not null,
  gridshot   int not null,
  microshot  int not null,
  precision  numeric not null,
  partidas   int not null,
  dias       int not null,
  unique (semana, perfil_id)
);
-- Inventario de premios. También los da solo cerrar_semanas_aim(); la web únicamente los reclama.
create table if not exists public.premios_aim (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null references public.perfiles (id) on delete cascade,
  premio     text not null,
  semana     date not null,
  reclamado  timestamptz, -- vacío: todavía por reclamar
  unique (perfil_id, premio, semana)
);

-- Plantillas de rutinas compartidas creadas por el equipo (se suman al catálogo base).
create table if not exists public.rutinas_equipo (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null check (length(trim(nombre)) between 1 and 80),
  categoria   text not null check (categoria in ('Mecánica/Aim', 'Mental/Concentración', 'Posicionamiento', 'Utilidad')),
  pasos       text not null default '',
  minutos     int check (minutos > 0),
  tiene_marca boolean not null default false,
  unidad      text not null default '',
  direccion   text not null default 'mayor' check (direccion in ('mayor', 'menor')),
  ejercicios  jsonb not null default '[]', -- [{ "id": "…", "nombre": "30 bots", "unidad": "bots", "direccion": "mayor" }]
  creado_por  uuid references public.perfiles (id) on delete set null,
  creado      timestamptz not null default now()
);
alter table public.rutinas_equipo add column if not exists ejercicios jsonb not null default '[]';

-- Sesiones de entrenamiento registradas (de catálogo base, de rutinas_equipo o libres).
create table if not exists public.sesiones_rutina (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfiles (id) on delete cascade,
  rutina_id     text,
  nombre_rutina text not null check (length(trim(nombre_rutina)) between 1 and 80),
  fecha         date not null default current_date,
  minutos       int check (minutos > 0),
  marca         numeric,
  unidad        text not null default '',
  direccion     text not null default 'mayor' check (direccion in ('mayor', 'menor')),
  marcas        jsonb not null default '{}', -- { "<ejercicio_id>": valor }
  notas         text not null default '',
  creado        timestamptz not null default now()
);
alter table public.sesiones_rutina add column if not exists marcas jsonb not null default '{}';
create index if not exists sesiones_rutina_fecha on public.sesiones_rutina (fecha desc, creado desc);

-- Objetivos cuantificables en partida (Ranked y/o Scrim), propios o propuestos por un compañero.
create table if not exists public.objetivos (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfiles (id) on delete cascade,
  propuesto_por uuid references public.perfiles (id) on delete set null,
  ambito        text not null check (ambito in ('Ranked', 'Scrim', 'Ambos')),
  modo          text not null check (modo in ('partidas', 'media')),
  metrica       text not null check (metrica in ('hs','adr','acs','kast','apr','kd','fk','dpr','utilidad','muertes_utilidad','personalizada')),
  titulo        text not null check (length(trim(titulo)) between 1 and 90),
  unidad        text not null default '',
  direccion     text not null default 'mayor' check (direccion in ('mayor', 'menor')),
  valor_meta    numeric not null,
  partidas_meta int not null default 5 check (partidas_meta between 1 and 50),
  rango_ref     text,
  estado        text not null default 'Activo' check (estado in ('Activo', 'Completado')),
  notas         text not null default '',
  creado        timestamptz not null default now()
);

-- Resultados de partidas registrados contra un objetivo concreto.
create table if not exists public.registros_objetivo (
  id          uuid primary key default gen_random_uuid(),
  objetivo_id uuid not null references public.objetivos (id) on delete cascade,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  fecha       date not null default current_date,
  ambito      text not null check (ambito in ('Ranked', 'Scrim')),
  valor       numeric not null,
  nota        text not null default '',
  creado      timestamptz not null default now()
);
create index if not exists registros_objetivo_obj on public.registros_objetivo (objetivo_id, fecha desc, creado desc);
alter table public.objetivos drop constraint if exists objetivos_rango_ref_check;
alter table public.objetivos add constraint objetivos_rango_ref_check
  check (rango_ref is null or rango_ref ~ '^((Hierro|Bronce|Plata|Oro|Platino|Diamante|Ascendente|Inmortal) [123]|Radiante)$');
-- Manual fijo del equipo: jerarquía de voz en partida y protocolo de timeout/reset mental.
create table if not exists public.manual_equipo (
  id              text primary key default 'principal',
  jerarquia_voz   text not null default '',
  protocolo_reset text not null default '',
  actualizado     timestamptz not null default now()
);

-- Un contador por tabla. La web escucha solo esta tabla en tiempo real y, cuando
-- un contador sube, vuelve a pedir esa tabla (siempre con los permisos de cada uno).
create table if not exists public.cambios (
  tabla text primary key,
  n     bigint not null default 0
);

-- PIN personal que protege las entradas privadas del diario.
create table if not exists privado.pines (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade,
  pin_hash  text not null,
  fallos    int not null default 0,
  bloqueado_hasta timestamptz
);
create table if not exists privado.accesos_diario (
  uid       uuid not null references auth.users (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  primary key (uid, perfil_id)
);

-- ---------------------------------------------------------------------------
-- 3. Funciones
-- ---------------------------------------------------------------------------
create or replace function privado.es_miembro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.miembros m where m.uid = (select auth.uid()));
$$;

-- El plan gratuito de Supabase da 1 GB para archivos. Se para antes, en 900 MB,
-- porque pasarse puede dejar sin servicio toda la web, no solo los clips.
create or replace function privado.hay_sitio_clips() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 900 * 1024 * 1024
  from storage.objects o where o.bucket_id = 'clips';
$$;

create or replace function privado.puede_ver_diario(p_perfil uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.accesos_diario a
                 where a.uid = (select auth.uid()) and a.perfil_id = p_perfil);
$$;

create or replace function public.soy_miembro() returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.es_miembro();
$$;

-- Entrada con la contraseña del equipo: se comprueba aquí, nunca en el navegador.
create or replace function public.entrar_equipo(p_clave text, p_nombre text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  t  privado.intentos;
begin
  if yo is null then
    return jsonb_build_object('ok', false, 'mensaje', 'No hay sesión. Recarga la página y prueba otra vez.');
  end if;

  insert into privado.intentos (uid) values (yo) on conflict (uid) do nothing;
  select * into t from privado.intentos where uid = yo for update;
  if t.desde < now() - interval '10 minutes' then
    update privado.intentos set fallos = 0, desde = now() where uid = yo;
    t.fallos := 0;
  end if;
  if t.fallos >= 8 then
    return jsonb_build_object('ok', false, 'mensaje', 'Demasiados intentos. Espera 10 minutos.');
  end if;

  if not exists (select 1 from privado.config c
                 where c.clave_hash = extensions.crypt(coalesce(p_clave, ''), c.clave_hash)) then
    update privado.intentos set fallos = fallos + 1 where uid = yo;
    return jsonb_build_object('ok', false, 'mensaje', 'Esa no es la contraseña del equipo.');
  end if;

  delete from privado.intentos where uid = yo;
  insert into privado.miembros (uid, nombre) values (yo, left(trim(p_nombre), 40))
  on conflict (uid) do update set nombre = excluded.nombre;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pin_estado(p_perfil uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_miembro() then raise exception 'No autorizado'; end if;
  return jsonb_build_object(
    'tiene_pin', exists (select 1 from privado.pines where perfil_id = p_perfil),
    'abierto', privado.puede_ver_diario(p_perfil));
end $$;

-- Si el perfil no tiene PIN lo crea; si lo tiene, lo comprueba y abre el diario en este dispositivo.
create or replace function public.pin_usar(p_perfil uuid, p_pin text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  p privado.pines;
begin
  if not privado.es_miembro() then raise exception 'No autorizado'; end if;
  if p_pin is null or p_pin !~ '^\d{6,12}$' then
    return jsonb_build_object('ok', false, 'mensaje', 'El PIN tiene que ser de 6 a 12 números.');
  end if;

  insert into privado.pines (perfil_id, pin_hash)
  values (p_perfil, extensions.crypt(p_pin, extensions.gen_salt('bf', 10)))
  on conflict (perfil_id) do nothing;

  select * into p from privado.pines where perfil_id = p_perfil for update;
  if p.bloqueado_hasta > now() then
    return jsonb_build_object('ok', false, 'mensaje', 'Demasiados intentos con este PIN. Prueba en 15 minutos.');
  end if;
  if p.pin_hash <> extensions.crypt(p_pin, p.pin_hash) then
    update privado.pines
       set fallos = case when p.fallos + 1 >= 5 then 0 else p.fallos + 1 end,
           bloqueado_hasta = case when p.fallos + 1 >= 5 then now() + interval '15 minutes' end
     where perfil_id = p_perfil;
    return jsonb_build_object('ok', false, 'mensaje', 'Ese no es el PIN de este perfil.');
  end if;

  update privado.pines set fallos = 0, bloqueado_hasta = null where perfil_id = p_perfil;
  insert into privado.accesos_diario (uid, perfil_id) values (auth.uid(), p_perfil) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- Cambiar el PIN: solo desde un dispositivo ya abierto. Cierra los demás dispositivos.
create or replace function public.pin_cambiar(p_perfil uuid, p_pin text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not privado.es_miembro() or not privado.puede_ver_diario(p_perfil) then
    raise exception 'No autorizado';
  end if;
  if p_pin is null or p_pin !~ '^\d{6,12}$' then
    return jsonb_build_object('ok', false, 'mensaje', 'El PIN tiene que ser de 6 a 12 números.');
  end if;
  update privado.pines
     set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 10)), fallos = 0, bloqueado_hasta = null
   where perfil_id = p_perfil;
  delete from privado.accesos_diario where perfil_id = p_perfil and uid <> auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- Nadie puede cargarse el diario privado de otro borrando su perfil.
create or replace function privado.proteger_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null
     and exists (select 1 from public.diario d where d.perfil_id = old.id and not d.publica)
     and not privado.puede_ver_diario(old.id) then
    raise exception 'Este perfil tiene entradas privadas en su diario: solo puede borrarlo su dueño.';
  end if;
  return old;
end $$;
drop trigger if exists proteger_perfil on public.perfiles;
create trigger proteger_perfil before delete on public.perfiles
for each row execute function privado.proteger_perfil();

-- Al borrar una entrada, un fallo o un VOD se van sus comentarios y reacciones.
create or replace function privado.limpiar_social() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.comentarios where objeto_tipo = tg_argv[0] and objeto_id = old.id;
  delete from public.reacciones  where objeto_tipo = tg_argv[0] and objeto_id = old.id;
  return old;
end $$;
drop trigger if exists limpiar_social on public.diario;
create trigger limpiar_social after delete on public.diario for each row execute function privado.limpiar_social('diario');
drop trigger if exists limpiar_social on public.fallos;
create trigger limpiar_social after delete on public.fallos for each row execute function privado.limpiar_social('fallo');
drop trigger if exists limpiar_social on public.vods;
create trigger limpiar_social after delete on public.vods for each row execute function privado.limpiar_social('vod');

-- La hora de una partida de aim la pone la base de datos: decide en qué semana cuenta, y no puede
-- depender de que el reloj de cada ordenador esté bien.
create or replace function privado.fechar_partida_aim() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.creado := now();
  return new;
end $$;
drop trigger if exists fechar_partida_aim on public.puntuaciones_aim;
create trigger fechar_partida_aim before insert on public.puntuaciones_aim
for each row when (auth.uid() is not null) execute function privado.fechar_partida_aim();
drop trigger if exists fechar_partida_aim on public.sesiones_aim;
create trigger fechar_partida_aim before insert on public.sesiones_aim
for each row when (auth.uid() is not null) execute function privado.fechar_partida_aim();
drop trigger if exists fechar_partida_aim on public.sesiones_3d;
create trigger fechar_partida_aim before insert on public.sesiones_3d
for each row when (auth.uid() is not null) execute function privado.fechar_partida_aim();

create or replace function privado.avisar_cambio() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.cambios set n = n + 1 where tabla = tg_table_name;
  return null;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Permisos (Row Level Security)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
  tablas text[] := array[
    'agentes','mapas','perfiles','diario','vods','fallos','reacciones','comentarios','puntuaciones',
    'composiciones','tacticas','dominadas','disponibilidad','eventos','asistencias','partidas',
    'partida_stats','mirillas','puntuaciones_aim','rutinas_hechas','semanas_aim','premios_aim',
    'rutinas_equipo','sesiones_rutina','objetivos','registros_objetivo','manual_equipo',
    'mirillas_activas','sesiones_aim','sesiones_3d'];
begin
  foreach t in array tablas loop
    insert into public.cambios (tabla) values (t) on conflict do nothing;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop trigger if exists avisar_cambio on public.%I', t);
    execute format('create trigger avisar_cambio after insert or update or delete on public.%I
                    for each statement execute function privado.avisar_cambio()', t);
    execute format('drop policy if exists equipo on public.%I', t);
    -- Todo el equipo puede ver, crear, editar y borrar. Cinco tablas llevan reglas propias más abajo.
    if t not in ('diario', 'comentarios', 'reacciones', 'semanas_aim', 'premios_aim') then
      execute format('create policy equipo on public.%I for all to authenticated
                      using ((select privado.es_miembro())) with check ((select privado.es_miembro()))', t);
    end if;
  end loop;
end $$;

-- Diario: lo público, para el equipo. Lo privado, solo con el PIN de su autor.
create policy equipo on public.diario for all to authenticated
  using      ((select privado.es_miembro()) and (publica or privado.puede_ver_diario(perfil_id)))
  with check ((select privado.es_miembro()) and (publica or privado.puede_ver_diario(perfil_id)));

-- Comentarios y reacciones de una entrada privada: igual de privados que la entrada.
create policy equipo on public.comentarios for all to authenticated
  using ((select privado.es_miembro())
         and (objeto_tipo <> 'diario' or exists (select 1 from public.diario d where d.id = objeto_id)))
  with check ((select privado.es_miembro())
         and (objeto_tipo <> 'diario' or exists (select 1 from public.diario d where d.id = objeto_id)));
create policy equipo on public.reacciones for all to authenticated
  using ((select privado.es_miembro())
         and (objeto_tipo <> 'diario' or exists (select 1 from public.diario d where d.id = objeto_id)))
  with check ((select privado.es_miembro())
         and (objeto_tipo <> 'diario' or exists (select 1 from public.diario d where d.id = objeto_id)));

-- Ranking de aim: la mejor marca de cada jugador en cada modo. Se mira con los permisos de quien
-- pregunta (security_invoker), así que sin la contraseña del equipo sale vacía.
create or replace view public.mejores_aim with (security_invoker = true) as
  select distinct on (perfil_id, modo) *
  from public.puntuaciones_aim
  order by perfil_id, modo, puntos desc, precision desc, creado;
revoke all on public.mejores_aim from anon, authenticated;
grant select on public.mejores_aim to authenticated;

-- Días de aim, para las gráficas y el rango de entreno: cuántas partidas de 60 s hizo cada uno
-- cada día, en hora española. Con los mismos permisos que la vista anterior.
create or replace view public.dias_aim with (security_invoker = true) as
  select perfil_id || '_' || dia as id, perfil_id, dia, count(*)::int as partidas
  from (select perfil_id, (creado at time zone 'Europe/Madrid')::date as dia from public.puntuaciones_aim) p
  group by perfil_id, dia;
revoke all on public.dias_aim from anon, authenticated;
grant select on public.dias_aim to authenticated;

-- Trigger y Flicks: las últimas 20 sesiones de cada jugador en cada modo, para las gráficas, y su récord en cada
-- dificultad y movimiento, para el ranking. Leer la tabla entera cada vez gastaría el tráfico gratuito.
create or replace view public.sesiones_aim_recientes with (security_invoker = true) as
  select id, perfil_id, modo, dificultad, movimiento, velocidad, control, duracion, completa, puntos, cabeza, cuerpo,
         fallos, anticipados, expirados, tardios, ms_medio, ms_mejor, anticipo_medio, giro_medio, racha, bots, oleadas,
         mirilla, sensibilidad, meritos, record, creado
  from (
    select *,
      row_number() over (partition by perfil_id, modo order by creado desc) as reciente,
      row_number() over (partition by perfil_id, modo, dificultad, movimiento order by completa desc, puntos desc, creado) as mejor
    from public.sesiones_aim
  ) s
  where reciente <= 20 or (mejor = 1 and completa);
revoke all on public.sesiones_aim_recientes from anon, authenticated;
grant select on public.sesiones_aim_recientes to authenticated;

-- Entrenador 3D: las últimas 12 sesiones de cada jugador en cada zona, con un máximo de 120 por jugador. Es lo
-- mismo que recientes3D() en src/lib/sesion3d.ts.
create or replace view public.sesiones_3d_recientes with (security_invoker = true) as
  select id, perfil_id, mapa, site, modo, arma, combate, dificultad, movimiento, spike, duracion, rondas, ganadas, bajas,
         cabeza, cuerpo, fallos, limpios, ms_medio, ms_mejor, sensibilidad, meritos, creado
  from (
    select *,
      row_number() over (partition by perfil_id, mapa, site, modo order by creado desc) as en_zona,
      row_number() over (partition by perfil_id order by creado desc) as en_total
    from public.sesiones_3d
  ) s
  where en_zona <= 12 and en_total <= 120;
revoke all on public.sesiones_3d_recientes from anon, authenticated;
grant select on public.sesiones_3d_recientes to authenticated;

-- Lo que da XP cada día con Trigger, Flicks y el entrenador 3D, en hora española: las tres mejores sesiones de al
-- menos un minuto y diez disparos. Un récord vale por dos méritos y solo los hay en Trigger y Flicks. Las reglas son
-- las mismas que en src/lib/sesionAim.ts.
create or replace view public.dias_bots with (security_invoker = true) as
  select perfil_id || '_' || dia as id, perfil_id, dia, count(*)::int as sesiones,
         sum(meritos)::int as meritos, (count(*) filter (where record))::int as records
  from (
    select perfil_id, dia, meritos, record,
      row_number() over (partition by perfil_id, dia order by meritos + case when record then 2 else 0 end desc, creado) as puesto
    from (
      select perfil_id, creado, meritos, record, duracion, cabeza + cuerpo + fallos as disparos,
             (creado at time zone 'Europe/Madrid')::date as dia
      from public.sesiones_aim
      union all
      select perfil_id, creado, meritos, false, duracion, cabeza + cuerpo + fallos,
             (creado at time zone 'Europe/Madrid')::date
      from public.sesiones_3d
    ) s
    where duracion >= 60 and disparos >= 10
  ) s
  where puesto <= 3
  group by perfil_id, dia;
revoke all on public.dias_bots from anon, authenticated;
grant select on public.dias_bots to authenticated;

-- Resultados de aim por semanas (de lunes a domingo, en hora española). Los puntos son la mejor
-- partida de la semana en Gridshot más la mejor en Microshot. Con los permisos de quien pregunta.
create or replace view public.aim_por_semana with (security_invoker = true) as
  with partidas as (
    select p.*, (p.creado at time zone 'Europe/Madrid')::date as dia,
           date_trunc('week', p.creado at time zone 'Europe/Madrid')::date as semana
    from public.puntuaciones_aim p
  ), mejores as (
    select distinct on (semana, perfil_id, modo) *
    from partidas order by semana, perfil_id, modo, puntos desc, precision desc, creado
  ), jugado as (
    select semana, perfil_id, count(*)::int as partidas, count(distinct dia)::int as dias
    from partidas group by semana, perfil_id
  )
  select j.perfil_id || '_' || j.semana as id, j.semana, j.perfil_id,
         sum(m.puntos)::int as puntos,
         coalesce(max(m.puntos) filter (where m.modo = 'Gridshot'), 0) as gridshot,
         coalesce(max(m.puntos) filter (where m.modo = 'Microshot'), 0) as microshot,
         coalesce(round(100.0 * sum(m.aciertos) / nullif(sum(m.aciertos + m.fallos), 0), 1), 0) as precision,
         j.partidas, j.dias, max(m.creado) as logrado
  from jugado j join mejores m using (semana, perfil_id)
  group by j.semana, j.perfil_id, j.partidas, j.dias;

-- Solo la semana en marcha, que es lo que se pide a menudo. Las cerradas están en semanas_aim.
create or replace view public.aim_semana with (security_invoker = true) as
  select * from public.aim_por_semana
  where semana = date_trunc('week', now() at time zone 'Europe/Madrid')::date;
revoke all on public.aim_por_semana, public.aim_semana from anon, authenticated;
grant select on public.aim_por_semana, public.aim_semana to authenticated;

-- Cierra las semanas que ya han acabado y reparte sus premios. La llama la web al abrirse, porque el
-- plan gratuito no tiene un servidor que lo haga a su hora. Se puede llamar las veces que haga falta:
-- lo cerrado no cambia, y si entran dos a la vez, el segundo espera y se encuentra el trabajo hecho.
-- Las reglas son las mismas que en src/lib/semanaAim.ts.
create or replace function public.cerrar_semanas_aim() returns int
language plpgsql volatile security definer set search_path = '' as $$
declare
  nuevas date[];
begin
  if not privado.es_miembro() then raise exception 'No autorizado'; end if;
  perform pg_advisory_xact_lock(hashtext('cerrar_semanas_aim'));

  select array_agg(distinct a.semana) into nuevas
  from public.aim_por_semana a
  where a.semana < date_trunc('week', now() at time zone 'Europe/Madrid')::date
    and not exists (select 1 from public.semanas_aim s where s.semana = a.semana);
  if nuevas is null then return 0; end if;

  insert into public.semanas_aim (semana, perfil_id, puesto, puntos, gridshot, microshot, precision, partidas, dias)
  select a.semana, a.perfil_id,
         row_number() over (partition by a.semana order by a.puntos desc, a.precision desc, a.logrado, a.perfil_id),
         a.puntos, a.gridshot, a.microshot, a.precision, a.partidas, a.dias
  from public.aim_por_semana a where a.semana = any (nuevas);

  insert into public.premios_aim (perfil_id, premio, semana)
  select s.perfil_id, p.premio, s.semana
  from (select *, count(*) over (partition by semana) as jugadores from public.semanas_aim where semana = any (nuevas)) s
  cross join lateral (
    select unnest(array['marco-campeon', 'titulo-campeon']) as premio where s.puesto = 1 and s.jugadores >= 2 and s.puntos > 0
    union all
    select unnest(array['marco-podio', 'titulo-podio']) where s.puesto in (2, 3) and s.puntos > 0
    union all
    select 'insignia-constancia' where s.dias >= 3
  ) p;
  return cardinality(nuevas);
end $$;

-- Resultados y premios: todo el equipo los ve y nadie los escribe. Reclamar es poner la fecha.
revoke insert, update, delete on public.semanas_aim, public.premios_aim from authenticated;
grant update (reclamado) on public.premios_aim to authenticated;
create policy equipo on public.semanas_aim for select to authenticated using ((select privado.es_miembro()));
create policy equipo on public.premios_aim for select to authenticated using ((select privado.es_miembro()));
drop policy if exists reclamar on public.premios_aim;
create policy reclamar on public.premios_aim for update to authenticated
  using ((select privado.es_miembro())) with check ((select privado.es_miembro()));

alter table public.cambios enable row level security;
revoke all on public.cambios from anon, authenticated;
grant select on public.cambios to authenticated;
drop policy if exists leer on public.cambios;
create policy leer on public.cambios for select to authenticated using ((select privado.es_miembro()));

-- Clips subidos: almacén cerrado. Verlos, subirlos y borrarlos, solo con la contraseña del equipo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips', 'clips', false, 50 * 1024 * 1024, array['video/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists clips_ver on storage.objects;
create policy clips_ver on storage.objects for select to authenticated
  using (bucket_id = 'clips' and (select privado.es_miembro()));
drop policy if exists clips_subir on storage.objects;
create policy clips_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'clips' and (select privado.es_miembro()) and (select privado.hay_sitio_clips()));
drop policy if exists clips_borrar on storage.objects;
create policy clips_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'clips' and (select privado.es_miembro()));

revoke all on all tables in schema privado from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;
grant usage on schema privado to authenticated;
grant execute on function privado.es_miembro(), privado.puede_ver_diario(uuid), privado.hay_sitio_clips() to authenticated;

revoke execute on function public.soy_miembro(), public.entrar_equipo(text, text), public.pin_estado(uuid),
  public.pin_usar(uuid, text), public.pin_cambiar(uuid, text), public.cerrar_semanas_aim() from public, anon;
grant execute on function public.soy_miembro(), public.entrar_equipo(text, text), public.pin_estado(uuid),
  public.pin_usar(uuid, text), public.pin_cambiar(uuid, text), public.cerrar_semanas_aim() to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Tiempo real
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cambios') then
    alter publication supabase_realtime add table public.cambios;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Datos de partida: 30 agentes y 13 mapas (parche 13.11, diciembre de 2026)
-- ---------------------------------------------------------------------------
insert into public.agentes (nombre, rol) values
  ('Hush', 'Duelista'),
  ('Iso', 'Duelista'),
  ('Jett', 'Duelista'),
  ('Neon', 'Duelista'),
  ('Phoenix', 'Duelista'),
  ('Raze', 'Duelista'),
  ('Reyna', 'Duelista'),
  ('Waylay', 'Duelista'),
  ('Yoru', 'Duelista'),
  ('Breach', 'Iniciador'),
  ('Fade', 'Iniciador'),
  ('Gekko', 'Iniciador'),
  ('KAY/O', 'Iniciador'),
  ('Skye', 'Iniciador'),
  ('Sova', 'Iniciador'),
  ('Tejo', 'Iniciador'),
  ('Astra', 'Controlador'),
  ('Brimstone', 'Controlador'),
  ('Clove', 'Controlador'),
  ('Harbor', 'Controlador'),
  ('Miks', 'Controlador'),
  ('Omen', 'Controlador'),
  ('Viper', 'Controlador'),
  ('Chamber', 'Centinela'),
  ('Cypher', 'Centinela'),
  ('Deadlock', 'Centinela'),
  ('Killjoy', 'Centinela'),
  ('Sage', 'Centinela'),
  ('Veto', 'Centinela'),
  ('Vyse', 'Centinela')
on conflict (nombre) do nothing;

insert into public.mapas (nombre, en_rotacion, sitios, descripcion) values
  ('Abyss', true, 2, 'Sin muros exteriores: un mal salto y te caes al vacío.'),
  ('Bind', true, 2, 'Sin medio y con dos teletransportadores de un solo sentido.'),
  ('Corrode', true, 2, 'Fortaleza de sal con tres líneas y sin mecánicas raras.'),
  ('Haven', true, 3, 'Tres sites: la defensa va estirada y las rotaciones mandan.'),
  ('Lotus', true, 3, 'Tres sites, puertas giratorias y una pared que se rompe.'),
  ('Summit', true, 2, 'Tres muros que caen al disparar su interruptor, en A, medio y B.'),
  ('Sunset', true, 2, 'Tres líneas; el control de medio y Market decide B.'),
  ('Ascent', false, 2, 'Medio abierto y puertas que se cierran en los dos sites.'),
  ('Breeze', false, 2, 'Sites anchos y líneas de tiro muy largas.'),
  ('Fracture', false, 2, 'El ataque entra por los dos lados y la defensa sale del centro.'),
  ('Icebox', false, 2, 'Contenedores, cuerdas y mucha pelea en vertical.'),
  ('Pearl', false, 2, 'Bajo el agua: medio estrecho y dos líneas largas.'),
  ('Split', false, 2, 'Cuerdas, pasillos estrechos y pelea por los Rafters.')
on conflict (nombre) do nothing;

-- Casino aislado (saldos, colecciones de cartas y ofertas de tradeo entre miembros).
create table if not exists public.casino_perfiles (
  perfil_id uuid primary key references public.perfiles(id) on delete cascade,
  saldo bigint not null default 1000 check (saldo >= 0),
  ultimo_bonus_dia text,
  ultimo_rescate_dia text,
  cartas jsonb not null default '{}'::jsonb,
  carta_destacada_id text,
  sobres_abiertos integer not null default 0 check (sobres_abiertos >= 0),
  ganancia_neta bigint not null default 0,
  partidas_cobradas text[] not null default '{}',
  bonus_entreno_semana text,
  actualizado timestamptz not null default now()
);
-- `revision` sube con cada cambio y `cambios_aplicados` recuerda los últimos ids de `casino_aplicar_cambio`.
alter table public.casino_perfiles add column if not exists revision bigint not null default 0;
alter table public.casino_perfiles add column if not exists cambios_aplicados text[] not null default '{}';
-- Con `integer` no cabían más de 2.147 millones y un premio más grande no se guardaba.
alter table public.casino_perfiles alter column saldo type bigint, alter column ganancia_neta type bigint;

create table if not exists public.casino_tradeos (
  id text primary key,
  de_perfil_id uuid not null references public.perfiles(id) on delete cascade,
  de_nombre text not null,
  para_perfil_id uuid not null references public.perfiles(id) on delete cascade,
  para_nombre text not null,
  ofrece_carta_id text not null,
  pide_carta_id text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada')),
  creado timestamptz not null default now()
);

alter table public.casino_perfiles enable row level security;
alter table public.casino_tradeos enable row level security;

drop policy if exists "miembros casino_perfiles" on public.casino_perfiles;
create policy "miembros casino_perfiles" on public.casino_perfiles
  for all using (privado.es_miembro()) with check (privado.es_miembro());

drop policy if exists "miembros casino_tradeos" on public.casino_tradeos;
create policy "miembros casino_tradeos" on public.casino_tradeos
  for all using (privado.es_miembro()) with check (privado.es_miembro());

-- Registro inmutable en servidor de cada partida importada (persiste aunque borren la fila de public.partidas)
-- y trigger antifraude en public.casino_perfiles que impide cobrar dos veces el mismo riot_match_id
-- incluso desde pestañas antiguas sin recargar o borrando localStorage.
create table if not exists privado.partidas_riot_log (
  partida_id uuid primary key,
  riot_match_id text not null,
  es_elegible boolean not null default true,
  registrado timestamptz not null default now()
);

insert into privado.partidas_riot_log (partida_id, riot_match_id, es_elegible)
select id, lower(btrim(riot_match_id)), (tipo <> 'Amistoso')
from public.partidas
where riot_match_id is not null and btrim(riot_match_id) <> ''
on conflict (partida_id) do update
  set riot_match_id = excluded.riot_match_id,
      es_elegible = excluded.es_elegible;

create or replace function privado.registrar_partida_riot() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.riot_match_id is not null and btrim(new.riot_match_id) <> '' then
    insert into privado.partidas_riot_log (partida_id, riot_match_id, es_elegible)
    values (new.id, lower(btrim(new.riot_match_id)), coalesce(new.tipo, '') <> 'Amistoso')
    on conflict (partida_id) do update
      set riot_match_id = excluded.riot_match_id,
          es_elegible = excluded.es_elegible;
  end if;
  return new;
end $$;

drop trigger if exists registrar_partida_riot on public.partidas;
create trigger registrar_partida_riot
  after insert or update on public.partidas
  for each row execute function privado.registrar_partida_riot();

create or replace function privado.blindar_casino_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old text[] := case when tg_op = 'UPDATE' then coalesce(old.partidas_cobradas, '{}') else '{}' end;
  v_new text[] := coalesce(new.partidas_cobradas, '{}');
  v_union text[];
  v_elem text;
  v_riot text;
  v_elegible boolean;
  v_existe_partida boolean;
  v_fraude boolean := false;
begin
  if tg_op = 'UPDATE' then
    new.revision := old.revision + 1;
  end if;

  -- Permite ediciones administrativas directas desde el SQL Editor de Supabase.
  if auth.uid() is null then
    return new;
  end if;

  -- Un upsert pasa primero por aquí como INSERT aunque la fila ya exista, y lo que se toque llega al UPDATE.
  -- Sin esta salida, quien tuviera cobrada una partida que ya no vale volvía a 1.000 en cada jugada.
  if tg_op = 'INSERT' and exists (select 1 from public.casino_perfiles c where c.perfil_id = new.perfil_id) then
    return new;
  end if;

  -- Pestañas con la web antigua: guardan la fila entera con el saldo que recuerdan. Solo pueden bajarlo si la
  -- bajada cuadra con lo perdido jugando; si no, es que el saldo cambió fuera y lo estarían borrando.
  if tg_op = 'UPDATE' and new.saldo < old.saldo
     and new.saldo <> old.saldo + new.ganancia_neta - old.ganancia_neta
     and current_setting('casino.por_funcion', true) is distinct from 'si' then
    new.saldo := old.saldo;
  end if;

  -- 1. Convierte cualquier UUID antiguo de v_old que tenga riot_match_id conocido a su clave 'riot:<id>'
  select coalesce(array_agg(distinct x), '{}') into v_old
  from (
    select unnest(v_old) as x
    union
    select 'riot:' || l.riot_match_id
    from unnest(v_old) u(k)
    join privado.partidas_riot_log l on l.partida_id::text = u.k
  ) s;

  -- 2. Revisa cada clave nueva que el cliente intenta añadir como partida cobrada
  foreach v_elem in array v_new loop
    if not (v_elem = any(v_old)) then
      if v_elem ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        select l.riot_match_id, l.es_elegible
          into v_riot, v_elegible
          from privado.partidas_riot_log l
         where l.partida_id = v_elem::uuid;

        if v_riot is not null then
          -- Si ese riot_match_id ya estaba cobrado antes (re-import tras borrar) o era Deathmatch, es fraude
          if ('riot:' || v_riot) = any(v_old) or not coalesce(v_elegible, false) then
            v_fraude := true;
          else
            v_old := array_append(v_old, 'riot:' || v_riot);
          end if;
        else
          -- Si el UUID existe en public.partidas pero NO tiene riot_match_id (partida inventada a mano), bloquea cobro
          select exists(select 1 from public.partidas p where p.id = v_elem::uuid) into v_existe_partida;
          if v_existe_partida then
            v_fraude := true;
          end if;
        end if;
      elsif v_elem like 'riot:%' then
        if v_elem = any(v_old) then
          v_fraude := true;
        end if;
      end if;
    end if;
  end loop;

  -- 3. Unión estrictamente creciente: nunca se pueden borrar partidas ya cobradas
  select coalesce(array_agg(distinct x), '{}') into v_union
  from (
    select unnest(v_old) as x
    union
    select unnest(v_new) as x
    union
    select 'riot:' || l.riot_match_id
    from unnest(v_new) u(k)
    join privado.partidas_riot_log l on l.partida_id::text = u.k
  ) t;

  new.partidas_cobradas := v_union;

  -- 4. Si intentó cobrar una partida re-importada, manual o Deathmatch, anula la subida de saldo en servidor
  if v_fraude and tg_op = 'UPDATE' and new.saldo > old.saldo then
    new.saldo := old.saldo;
  elsif v_fraude and tg_op = 'INSERT' and new.saldo > 1000 then
    new.saldo := 1000;
  end if;

  return new;
end $$;

drop trigger if exists blindar_casino_perfil on public.casino_perfiles;
create trigger blindar_casino_perfil
  before insert or update on public.casino_perfiles
  for each row execute function privado.blindar_casino_perfil();

-- Única forma de guardar el Casino desde la web: suma o resta sobre lo que haya en la fila en ese momento, así
-- que no pisa lo que cambie otra pestaña, un rival o alguien a mano. Hace la misma cuenta que `aplicarCambio`
-- en src/lib/sincroCasino.ts. Repetir un cambio con el mismo id no hace nada.
create or replace function public.casino_aplicar_cambio(p_perfil_id uuid, p_cambio jsonb)
returns public.casino_perfiles
language plpgsql set search_path = '' as $$
declare
  v public.casino_perfiles;
  v_id text := p_cambio->>'id';
  -- El mismo tope que TOPE_CASINO en la web: por encima, el navegador ya no cuenta exacto.
  v_tope constant numeric := 1000000000000000;
  v_saldo numeric := trunc(coalesce((p_cambio->>'saldo')::numeric, 0));
  v_ganancia numeric := trunc(coalesce((p_cambio->>'ganancia_neta')::numeric, 0));
  v_fijar jsonb := coalesce(p_cambio->'fijar', '{}');
  v_cobradas text[] := array(select jsonb_array_elements_text(coalesce(p_cambio->'partidas_cobradas', '[]')));
begin
  if coalesce(v_id, '') = '' then
    raise exception 'El cambio no trae id';
  end if;

  select * into v from public.casino_perfiles where perfil_id = p_perfil_id for update;
  if not found then
    insert into public.casino_perfiles (perfil_id) values (p_perfil_id) on conflict (perfil_id) do nothing;
    select * into strict v from public.casino_perfiles where perfil_id = p_perfil_id for update;
  end if;

  if v_id = any(v.cambios_aplicados) then
    return v;
  end if;

  -- Dos pestañas que cobran lo mismo: la segunda no suma nada.
  if v_saldo > 0 and (
    v_cobradas && v.partidas_cobradas
    or v_fijar->>'ultimo_bonus_dia' = v.ultimo_bonus_dia
    or v_fijar->>'ultimo_rescate_dia' = v.ultimo_rescate_dia
    or v_fijar->>'bonus_entreno_semana' = v.bonus_entreno_semana
  ) then
    return v;
  end if;

  perform set_config('casino.por_funcion', 'si', true);
  update public.casino_perfiles set
    saldo = least(v_tope, greatest(0, v.saldo + v_saldo)),
    ganancia_neta = least(v_tope, greatest(-v_tope, v.ganancia_neta + v_ganancia)),
    sobres_abiertos = greatest(0, v.sobres_abiertos + coalesce((p_cambio->>'sobres_abiertos')::integer, 0)),
    cartas = (
      select coalesce(jsonb_object_agg(id, cantidad), '{}')
      from (
        select id, sum(n) as cantidad
        from (
          select key as id, value::integer as n from jsonb_each_text(v.cartas)
          union all
          select key, value::integer from jsonb_each_text(coalesce(p_cambio->'cartas', '{}'))
        ) todas
        group by id
        having sum(n) > 0
      ) quedan
    ),
    partidas_cobradas = array(select unnest(v.partidas_cobradas) union select unnest(v_cobradas)),
    ultimo_bonus_dia = case when v_fijar ? 'ultimo_bonus_dia' then v_fijar->>'ultimo_bonus_dia' else v.ultimo_bonus_dia end,
    ultimo_rescate_dia = case when v_fijar ? 'ultimo_rescate_dia' then v_fijar->>'ultimo_rescate_dia' else v.ultimo_rescate_dia end,
    bonus_entreno_semana = case when v_fijar ? 'bonus_entreno_semana' then v_fijar->>'bonus_entreno_semana' else v.bonus_entreno_semana end,
    carta_destacada_id = case when v_fijar ? 'carta_destacada_id' then v_fijar->>'carta_destacada_id' else v.carta_destacada_id end,
    cambios_aplicados = (v.cambios_aplicados || v_id)[greatest(1, cardinality(v.cambios_aplicados) - 18):],
    actualizado = now()
  where perfil_id = p_perfil_id
  returning * into v;
  perform set_config('casino.por_funcion', '', true);
  return v;
end $$;

-- Salas en directo del Casino (Coinflip PVP y Duelo de Cartas PVP entre miembros).
create table if not exists public.casino_salas_pvp (
  id text primary key,
  tipo text not null check (tipo in ('coinflip_mc', 'duelo_coinflip', 'duelo_guerra')),
  creador_id uuid not null references public.perfiles(id) on delete cascade,
  creador_nombre text not null,
  creador_lado text not null default 'oro' check (creador_lado in ('oro', 'negro')),
  apuesta_mc bigint not null default 0 check (apuesta_mc >= 0),
  creador_cartas text[] not null default '{}',
  rival_id uuid references public.perfiles(id) on delete set null,
  rival_nombre text,
  rival_cartas text[] not null default '{}',
  estado text not null default 'abierta' check (estado in ('abierta', 'jugando', 'resuelta', 'cancelada')),
  lado_ganador text check (lado_ganador in ('oro', 'negro')),
  ganador_id uuid references public.perfiles(id) on delete set null,
  resultado_json jsonb,
  creado timestamptz not null default now(),
  resuelto_en timestamptz
);

alter table public.casino_salas_pvp alter column apuesta_mc type bigint;

create index if not exists casino_salas_pvp_estado_creado_idx
  on public.casino_salas_pvp (estado, creado desc);

alter table public.casino_salas_pvp enable row level security;

drop policy if exists "miembros casino_salas_pvp" on public.casino_salas_pvp;
create policy "miembros casino_salas_pvp" on public.casino_salas_pvp
  for all using (privado.es_miembro()) with check (privado.es_miembro());

-- Activa Realtime en las tablas del Casino si la publicación existe.
do $$
begin
  alter publication supabase_realtime add table public.casino_salas_pvp;
exception
  when duplicate_object then null;
  when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.casino_perfiles;
exception
  when duplicate_object or undefined_object then null;
end $$;

-- La API se entera de las tablas nuevas al momento.
notify pgrst, 'reload schema';

-- ============================================================================
--  CHULETA PARA EL ADMIN (ejecuta solo lo que necesites, sin los guiones)
-- ============================================================================
-- Cambiar la contraseña del equipo y obligar a todos a entrar otra vez:
--   update privado.config set clave_hash = extensions.crypt('NUEVA_CLAVE', extensions.gen_salt('bf', 10));
--   delete from privado.miembros;
--
-- Alguien ha olvidado su PIN del diario (después, que cree uno nuevo cuanto antes):
--   delete from privado.accesos_diario where perfil_id = (select id from public.perfiles where nombre = 'NOMBRE');
--   delete from privado.pines          where perfil_id = (select id from public.perfiles where nombre = 'NOMBRE');
