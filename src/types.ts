import type { ArmaId, Dificultad3D } from './data/entreno3d'
import type { SiteKey, TrainingMode } from './data/maps3d/types'

export type Rol = 'Duelista' | 'Iniciador' | 'Controlador' | 'Centinela'
export type RolJugador = Rol | 'Flex'
export type TierAgente = 'dominado' | 'solido' | 'aprendiendo'
export type Categoria = 'Mecánica/Aim' | 'Mental/Concentración' | 'Posicionamiento' | 'Utilidad'
export type Lado = 'Ataque' | 'Defensa'
export type TipoTactica = 'Default' | 'Execute' | 'Pistol' | 'Retake' | 'Anti-Eco' | 'Micro-combo' | 'Reacción'
export type EstadoTactica = 'Teoría' | 'En pruebas' | 'Activa' | 'Archivada'
export type FalloScrim = 'Timing' | 'Spacing' | 'Comms' | 'Utilidad' | 'Mecánicas'
export type TipoEvento = 'Scrim' | 'Premier' | 'Entrenamiento' | 'Ranked 5-stack' | 'Repaso de VODs'
export type Asistencia = 'Voy' | 'En duda' | 'No puedo'
export type TipoPartida = 'Scrim' | 'Ranked' | 'Torneo' | 'Amistoso'
export type ObjetoSocial = 'diario' | 'fallo' | 'vod'
export type ModoAim = 'Gridshot' | 'Microshot'
/** Los modos con bots del entrenamiento. Gridshot y Microshot son los de la semana de aim. */
export type ModoBots = 'Trigger' | 'Flicks'
export type ModoEntreno = ModoBots | ModoAim
export type Dificultad = 'Fácil' | 'Media' | 'Difícil' | 'Extrema'
export type Movimiento = 'Estático' | 'Strafe'
export type VelocidadStrafe = 'Lenta' | 'Normal' | 'Rápida'
/** Con qué se apunta: ratón capturado (como en Valorant), puntero libre o dedo. */
export type ControlAim = 'Ratón' | 'Puntero' | 'Táctil'
export type DireccionMetrica = 'mayor' | 'menor'
export type AmbitoObjetivo = 'Ranked' | 'Scrim' | 'Ambos'
export type ModoObjetivo = 'partidas' | 'media'
export type MetricaObjetivo =
  | 'hs'
  | 'adr'
  | 'acs'
  | 'kast'
  | 'apr'
  | 'kd'
  | 'fk'
  | 'dpr'
  | 'utilidad'
  | 'muertes_utilidad'
  | 'personalizada'
export type Liga = 'Hierro' | 'Bronce' | 'Plata' | 'Oro' | 'Platino' | 'Diamante' | 'Ascendente' | 'Inmortal' | 'Radiante'
/** "Oro 2". Radiante es el único sin divisiones. */
export type Rango = `${Exclude<Liga, 'Radiante'>} ${1 | 2 | 3}` | 'Radiante'

export interface Agente { id: string; nombre: string; rol: Rol }
export interface Mapa { id: string; nombre: string; en_rotacion: boolean; sitios: number; descripcion: string }
/** Sin `rango` es "Sin clasificar". Todo es opcional: los perfiles creados antes no lo traen. */
export interface RangoCompetitivo { rango?: Rango | null; rr?: number | null; rango_pico?: Rango | null }
/**
 * DPI del ratón y sensibilidad dentro de Valorant. Solo se guardan en el perfil: Mirillas, Equipo y
 * Entrenamiento leen y cambian estos dos valores. Los perfiles creados antes no los traen.
 */
export interface AjustesRaton { dpi?: number | null; sensibilidad?: number | null }
export interface Perfil extends RangoCompetitivo, AjustesRaton {
  id: string; nombre: string; riot_id: string; rol_principal: RolJugador; rol_secundario: RolJugador | null
  agentes: string[]; creado: string
  /** Nivel de dominio por agente (`dominado`, `solido`, `aprendiendo`). Los agentes sin entrada heredan `dominado`. */
  agentes_tiers?: Record<string, TierAgente> | null
  /** El agente que ha fijado para su vitrina. Sin él sale solo: ver `agentePrincipal` en lib/vitrina.ts. */
  agente_main?: string | null
  /** Foto de perfil comprimida (data URL), retrato de agente (`agente:Jett`) o tarjeta de Valorant (`tarjeta:<uuid>`). */
  avatar?: string | null
  /** Premios de aim que lleva puestos (claves de data/premios.ts). Para saber si los tiene: `equipado` en lib/semanaAim.ts. */
  marco?: string | null; titulo?: string | null; insignia?: string | null
  /** Si el jugador activa el baño de luz sutil del color de su rango en la tarjeta y la vitrina. */
  brillo_rango?: boolean | null
  /** Color de sus bolas en Gridshot y Microshot, en #rrggbb. Sin él, el de serie: ver `colorBolas` en lib/colorBolas.ts. */
  color_bolas?: string | null
}
export interface Entrada {
  id: string; perfil_id: string; fecha: string; titulo: string; texto: string
  animo: number; publica: boolean; creado: string
}
export interface Fallo {
  id: string; perfil_id: string; fecha: string; categoria: Categoria; descripcion: string
  rutina: string; estado: 'En progreso' | 'Corregido'; vod_id: string | null; creado: string
  /** Cuándo se marcó como corregido. Los que se corrigieron antes de existir esta fecha no la traen. */
  corregido_en?: string | null
}
/** Un día en que se hizo la rutina de un fallo. Lleva su categoría para que cuente aunque se borre el fallo. */
export interface RutinaHecha {
  id: string; perfil_id: string; fallo_id: string | null; categoria: Categoria; fecha: string; creado: string
}
export interface Reaccion { id: string; objeto_tipo: ObjetoSocial; objeto_id: string; perfil_id: string; tipo: string }
export interface Comentario {
  id: string; objeto_tipo: ObjetoSocial; objeto_id: string; perfil_id: string
  texto: string; segundo: number | null; creado: string
}
export interface Puntuacion { id: string; mapa_id: string; perfil_id: string; nota: number; comentario: string }
export interface Hueco { agente: string | null; perfil_id: string | null }
export interface Composicion { id: string; mapa_id: string; nombre: string; huecos: Hueco[]; notas: string; creado: string }
export interface Tactica {
  id: string; mapa_id: string; lado: Lado; tipo: TipoTactica; titulo: string
  descripcion: string; claves: string; creado: string
  /** Estado de madurez en el stratbook. Sin él se considera «Activa». */
  estado?: EstadoTactica
  /** Código corto de 1-2 sílabas para el IGL (ej. "Código Rojo"). */
  codigo_igl?: string
  /** Resumen rápido de 1 línea por rol para lectura en 30 s antes de partida. */
  por_rol?: Partial<Record<Rol, string>>
  /** Para tipo «Reacción»: SI pasa `condicion` -> ENTONCES hacemos `descripcion`. */
  condicion?: string
}
export interface Dominada { id: string; tactica_id: string; perfil_id: string }
export interface Disponibilidad { id: string; perfil_id: string; semana: string; huecos: string[] }
export interface Evento {
  id: string; tipo: TipoEvento; titulo: string; fecha: string; hora: string; mapa_id: string | null; foco: string
}
export interface RSVP { id: string; evento_id: string; perfil_id: string; estado: Asistencia }
/** O un enlace (`url`), o un vídeo subido (`archivo` y `tamano`, con `url` vacía). */
export interface Vod {
  id: string; titulo: string; url: string; archivo?: string | null; tamano?: number | null; mapa_id: string | null; jugadores: string[]
  tipo_error: Categoria | null; notas: string; perfil_id: string | null; creado: string
}
export interface AarScrim {
  objetivo: string
  realidad: string
  cuello: string
  mantener: string
  cambiar: string
}
export type AmbitoPartida = 'equipo' | 'solo'

export interface ResumenPartida {
  rondas: number
  jugadores: JugadorImportable[]
  /** Destino elegido manualmente al importar (ej. stack con randoms en Equipo). Sin él se deduce automáticamente. */
  ambito?: AmbitoPartida | null
}
export interface Partida {
  id: string; fecha: string; rival: string; mapa_id: string | null; tipo: TipoPartida
  favor: number; contra: number; ot: boolean; notas: string; creado: string
  /** Identificador único de Riot/HenrikDev cuando se importa automáticamente (evita duplicados). */
  riot_match_id?: string | null
  /** Marcador completo (10 jugadores + ACS, HS%, ADR, FK) guardado al importar desde Valorant. */
  resumen?: ResumenPartida | null
  /** Etiquetas de causa raíz en rondas perdidas (Scrim/Torneo). */
  fallos_scrim?: FalloScrim[]
  /** Repaso estructurado post-scrim (After-Action Review). */
  aar?: AarScrim | null
}
export interface ManualEquipo {
  id: string
  jerarquia_voz: string
  protocolo_reset: string
  actualizado: string
}
export interface Stat {
  id: string; partida_id: string; perfil_id: string; agente: string | null; k: number; d: number; a: number
}
/** `sensibilidad` y `dpi` son un apunte de cuando se guardó la mirilla. Los del jugador están en su perfil. */
export interface Mirilla {
  id: string; perfil_id: string; nombre: string; codigo: string
  sensibilidad: number | null; dpi: number | null; notas: string; creado: string
}
/** De dónde sale la mirilla con la que se entrena: una guardada, una de la web o la de un profesional. */
export type RefMirilla = `mirilla:${string}` | `preset:${string}` | `pro:${string}`
/**
 * La mirilla con la que entrena cada jugador (una fila por perfil). Manda `ref`: si se edita la mirilla guardada,
 * el entrenamiento la sigue. `nombre` y `codigo` son la copia para cuando esa mirilla ya no exista.
 */
export interface MirillaActiva { id: string; perfil_id: string; ref: RefMirilla; nombre: string; codigo: string; elegida: string }
/** Una partida de 60 s del calentamiento de aim. Las de 30 s no se guardan. `precision` va de 0 a 100. */
export interface PuntuacionAim {
  id: string; perfil_id: string; modo: ModoAim; puntos: number; precision: number
  aciertos: number; fallos: number; sensibilidad: number; creado: string
}
/**
 * Una sesión de Trigger o Flicks. Se guardan los recuentos; la precisión y el % de HS se calculan (marcador.ts).
 * `ms_medio` y `ms_mejor` son la reacción en Trigger y lo que se tarda con cada bot en Flicks: no se mezclan.
 */
export interface SesionAim {
  id: string; perfil_id: string; modo: ModoBots; dificultad: Dificultad; movimiento: Movimiento
  velocidad: VelocidadStrafe | null; control: ControlAim
  /** En segundos. `completa` es que duró los 60 s: solo esas valen para el récord. */
  duracion: number; completa: boolean
  puntos: number; cabeza: number; cuerpo: number; fallos: number; anticipados: number; expirados: number; tardios: number
  ms_medio: number | null; ms_mejor: number | null
  /** Trigger: cuántos ms antes de tiempo, de media. */
  anticipo_medio: number | null
  /** Flicks: grados por segundo, de media. */
  giro_medio: number | null
  racha: number
  /** Bots que han salido en Trigger, o abatidos en Flicks. */
  bots: number
  oleadas: number | null
  mirilla: string
  /** Solo se guarda; las listas no lo traen para no gastar tráfico. */
  mirilla_codigo?: string
  sensibilidad: number | null
  /** Metas cumplidas (precisión, HS y tiempo), de 0 a 3, y si fue récord personal. Dan XP. */
  meritos: number; record: boolean
  creado: string
}
/**
 * Una sesión del entrenador 3D: todo lo jugado seguido en el mismo mapa, site y modo. `limpios` son los disparos sin
 * error por movimiento. Una ronda ganada es la zona limpia o, en un retake con la Spike, haberla desactivado.
 */
export interface Sesion3D {
  id: string; perfil_id: string; mapa: string; site: SiteKey; modo: TrainingMode; arma: ArmaId
  /** `false` si alguna ronda se jugó en Modo Chill. */
  combate: boolean; dificultad: Dificultad3D; movimiento: boolean; spike: boolean
  /** En segundos, sin contar las pausas. */
  duracion: number
  rondas: number; ganadas: number; bajas: number
  cabeza: number; cuerpo: number; fallos: number; limpios: number
  /** Lo que se tarda en ganar una ronda. */
  ms_medio: number | null; ms_mejor: number | null
  sensibilidad: number | null; meritos: number; creado: string
}
/** Lo que da XP de un día con Trigger, Flicks y el entrenador 3D: sus tres mejores sesiones. Solo se lee: sale de `sesiones_aim` y `sesiones_3d`. */
export interface DiaBots { id: string; perfil_id: string; dia: string; sesiones: number; meritos: number; records: number }
/** Cuántas partidas de 60 s jugó alguien ese día. Solo se lee: sale de `puntuaciones_aim`. */
export interface DiaAim { id: string; perfil_id: string; dia: string; partidas: number }
/** Un ejercicio medible dentro de una rutina personalizada del equipo. */
export interface EjercicioRutina {
  id: string; nombre: string; unidad: string; direccion: DireccionMetrica
  /** Marca orientativa que se considera buena (ej. 20 bots o 50 s). */
  objetivo?: number | null
  /** Si viene de una rutina del catálogo base (ej. `base-bots-dificil`), sincroniza con su tarjeta y ranking. */
  origen_id?: string | null
}
/** Plantilla de rutina compartida creada por el equipo (se suma al catálogo base). */
export interface RutinaEquipo {
  id: string; nombre: string; categoria: Categoria; pasos: string; minutos: number | null
  tiene_marca: boolean; unidad: string; direccion: DireccionMetrica
  ejercicios?: EjercicioRutina[]
  creado_por: string | null; creado: string
}
/** Registro de una sesión completada de rutina (de catálogo, de equipo o libre). */
export interface SesionRutina {
  id: string; perfil_id: string; rutina_id: string | null; nombre_rutina: string; fecha: string
  minutos: number | null; marca: number | null; unidad: string; direccion: DireccionMetrica
  /** Puntuaciones por ejercicio cuando la rutina tiene varios bloques (`{ [ejercicioId]: valor }`). */
  marcas?: Record<string, number>
  notas: string; creado: string
}
/** Objetivo cuantificable en Ranked y/o Scrim, propio o propuesto por un compañero. */
export interface Objetivo {
  id: string; perfil_id: string; propuesto_por: string | null; ambito: AmbitoObjetivo; modo: ModoObjetivo
  metrica: MetricaObjetivo; titulo: string; unidad: string; direccion: DireccionMetrica
  valor_meta: number; partidas_meta: number; rango_ref: Rango | null; estado: 'Activo' | 'Completado'
  notas: string; creado: string
}
/** Resultado de una partida registrado contra un objetivo concreto. */
export interface RegistroObjetivo {
  id: string; objetivo_id: string; perfil_id: string; fecha: string; ambito: 'Ranked' | 'Scrim'
  valor: number; nota: string; creado: string
}

/** Lo que lleva hecho alguien en una semana de aim. `semana` es su lunes. Solo se lee: sale de `puntuaciones_aim`. */
export interface AimSemana {
  id: string; semana: string; perfil_id: string; puntos: number; gridshot: number; microshot: number
  precision: number; partidas: number; dias: number; logrado: string
}
/** Resultado de una semana ya cerrada. */
export interface SemanaAim extends Omit<AimSemana, 'logrado'> { puesto: number }
/** Un premio ganado. Sin `reclamado` todavía no está en el inventario. */
export interface PremioAim { id: string; perfil_id: string; premio: string; semana: string; reclamado: string | null }

export interface DB {
  agentes: Agente[]
  mapas: Mapa[]
  perfiles: Perfil[]
  diario: Entrada[]
  fallos: Fallo[]
  reacciones: Reaccion[]
  comentarios: Comentario[]
  puntuaciones: Puntuacion[]
  composiciones: Composicion[]
  tacticas: Tactica[]
  dominadas: Dominada[]
  disponibilidad: Disponibilidad[]
  eventos: Evento[]
  asistencias: RSVP[]
  vods: Vod[]
  partidas: Partida[]
  partida_stats: Stat[]
  mirillas: Mirilla[]
  mirillas_activas: MirillaActiva[]
  puntuaciones_aim: PuntuacionAim[]
  dias_aim: DiaAim[]
  /** Las últimas de cada jugador en cada modo, y sus récords. */
  sesiones_aim: SesionAim[]
  /** Las últimas de cada jugador en cada mapa, site y modo. */
  sesiones_3d: Sesion3D[]
  dias_bots: DiaBots[]
  /** Solo la semana en marcha. */
  aim_semana: AimSemana[]
  semanas_aim: SemanaAim[]
  premios_aim: PremioAim[]
  rutinas_hechas: RutinaHecha[]
  rutinas_equipo: RutinaEquipo[]
  sesiones_rutina: SesionRutina[]
  objetivos: Objetivo[]
  registros_objetivo: RegistroObjetivo[]
  manual_equipo: ManualEquipo[]
}
export type Tabla = keyof DB
export type Fila<T extends Tabla> = DB[T][number]

export const TABLAS: Tabla[] = [
  'agentes', 'mapas', 'perfiles', 'diario', 'fallos', 'reacciones', 'comentarios', 'puntuaciones',
  'composiciones', 'tacticas', 'dominadas', 'disponibilidad', 'eventos', 'asistencias', 'vods',
  'partidas', 'partida_stats', 'mirillas', 'mirillas_activas', 'puntuaciones_aim', 'dias_aim', 'sesiones_aim', 'sesiones_3d', 'dias_bots', 'aim_semana', 'semanas_aim', 'premios_aim',
  'rutinas_hechas', 'rutinas_equipo', 'sesiones_rutina', 'objetivos', 'registros_objetivo', 'manual_equipo',
]

export type ModoImportacion = 'all' | 'competitive' | 'custom' | 'premier'

export interface JugadorImportable {
  riot_id: string
  agente: string
  mismo_equipo: boolean
  /** Perfil del equipo asignado manualmente (útil cuando el jugador entró con una smurf). */
  perfil_id?: string | null
  k: number
  d: number
  a: number
  hs_pct: number | null
  adr: number | null
  acs: number | null
  fk: number
  /** Primeras muertes de ronda (First Deaths). Opcional para partidas importadas antes de añadirlo. */
  fd?: number | null
  /** % de rondas con Kill, Assist, Survive o Traded (0–100). */
  kast?: number | null
  dpr: number
  apr: number
}

export interface PartidaImportable {
  riot_match_id: string
  fecha: string
  mapa: string
  tipo: TipoPartida
  favor: number
  contra: number
  ot: boolean
  rondas: number
  jugadores: JugadorImportable[]
}

export interface Resultado { ok: boolean; mensaje?: string }
export interface EstadoPin { tiene_pin: boolean; abierto: boolean }

/** Lo que cualquier origen de datos (Supabase o localStorage) tiene que saber hacer. */
export interface Backend {
  modo: 'supabase' | 'local'
  /** Tablas que esta versión de la web usa y que todavía no se han creado en la base de datos. */
  pendientes: ReadonlySet<Tabla>
  entrar(nombre: string, clave: string): Promise<Resultado>
  reanudar(): Promise<boolean>
  salir(): Promise<void>
  cargar<T extends Tabla>(tabla: T): Promise<DB[T]>
  insertar<T extends Tabla>(tabla: T, filas: Fila<T>[]): Promise<void>
  actualizar<T extends Tabla>(tabla: T, id: string, cambios: Partial<Fila<T>>): Promise<void>
  /** Inserta o actualiza según las columnas únicas indicadas. */
  guardar<T extends Tabla>(tabla: T, fila: Fila<T>, unicas: (keyof Fila<T> & string)[]): Promise<void>
  borrar(tabla: Tabla, id: string): Promise<void>
  /** Guarda el vídeo de un clip con ese nombre. `progreso` va de 0 a 1. */
  subirClip(nombre: string, video: Blob, progreso: (parte: number) => void): Promise<void>
  /** Dirección para reproducir un clip subido. `otra` pide una nueva si la anterior ha caducado. */
  verClip(nombre: string, otra?: boolean): Promise<string>
  borrarClip(nombre: string): Promise<void>
  pinEstado(perfilId: string): Promise<EstadoPin>
  pinUsar(perfilId: string, pin: string): Promise<Resultado>
  pinCambiar(perfilId: string, pin: string): Promise<Resultado>
  /** Cierra las semanas de aim que ya han acabado y reparte sus premios. Devuelve cuántas ha cerrado. */
  cerrarSemanasAim(): Promise<number>
  /** Pide el rango actual a una API externa. `null` si no hay ninguna conectada (ver docs/API_RANGOS.md). */
  refrescarRango: ((riotId: string) => Promise<RangoCompetitivo>) | null
  /** Pide las últimas partidas de un Riot ID para importarlas sin duplicar (ver docs/HENRIKDEV_SETUP.md). */
  importarPartidas: ((riotId: string, modo?: ModoImportacion) => Promise<PartidaImportable[]>) | null
  /** Avisa cuando otra persona cambia una tabla. `null` = refrescar todo. */
  suscribir(alCambiar: (tabla: Tabla | null) => void): () => void
}
