export type Rol = 'Duelista' | 'Iniciador' | 'Controlador' | 'Centinela'
export type Categoria = 'Mecánica/Aim' | 'Mental/Concentración' | 'Posicionamiento' | 'Utilidad'
export type Lado = 'Ataque' | 'Defensa'
export type TipoTactica = 'Default' | 'Execute' | 'Pistol' | 'Retake' | 'Anti-Eco'
export type TipoEvento = 'Scrim' | 'Entrenamiento' | 'Ranked 5-stack' | 'Repaso de VODs'
export type Asistencia = 'Voy' | 'En duda' | 'No puedo'
export type TipoPartida = 'Scrim' | 'Ranked' | 'Torneo' | 'Amistoso'
export type ObjetoSocial = 'diario' | 'fallo' | 'vod'
export type ModoAim = 'Gridshot' | 'Microshot'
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
  id: string; nombre: string; riot_id: string; rol_principal: Rol; rol_secundario: Rol | null
  agentes: string[]; creado: string
  /** El agente que ha fijado para su vitrina. Sin él sale solo: ver `agentePrincipal` en lib/vitrina.ts. */
  agente_main?: string | null
  /** Premios de aim que lleva puestos (claves de data/premios.ts). Para saber si los tiene: `equipado` en lib/semanaAim.ts. */
  marco?: string | null; titulo?: string | null; insignia?: string | null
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
export interface Partida {
  id: string; fecha: string; rival: string; mapa_id: string | null; tipo: TipoPartida
  favor: number; contra: number; ot: boolean; notas: string; creado: string
}
export interface Stat {
  id: string; partida_id: string; perfil_id: string; agente: string | null; k: number; d: number; a: number
}
/** `sensibilidad` y `dpi` son un apunte de cuando se guardó la mirilla. Los del jugador están en su perfil. */
export interface Mirilla {
  id: string; perfil_id: string; nombre: string; codigo: string
  sensibilidad: number | null; dpi: number | null; notas: string; creado: string
}
/** Una partida de 60 s del calentamiento de aim. Las de 30 s no se guardan. `precision` va de 0 a 100. */
export interface PuntuacionAim {
  id: string; perfil_id: string; modo: ModoAim; puntos: number; precision: number
  aciertos: number; fallos: number; sensibilidad: number; creado: string
}
/** Cuántas partidas de 60 s jugó alguien ese día. Solo se lee: sale de `puntuaciones_aim`. */
export interface DiaAim { id: string; perfil_id: string; dia: string; partidas: number }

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
  puntuaciones_aim: PuntuacionAim[]
  dias_aim: DiaAim[]
  /** Solo la semana en marcha. */
  aim_semana: AimSemana[]
  semanas_aim: SemanaAim[]
  premios_aim: PremioAim[]
  rutinas_hechas: RutinaHecha[]
}
export type Tabla = keyof DB
export type Fila<T extends Tabla> = DB[T][number]

export const TABLAS: Tabla[] = [
  'agentes', 'mapas', 'perfiles', 'diario', 'fallos', 'reacciones', 'comentarios', 'puntuaciones',
  'composiciones', 'tacticas', 'dominadas', 'disponibilidad', 'eventos', 'asistencias', 'vods',
  'partidas', 'partida_stats', 'mirillas', 'puntuaciones_aim', 'dias_aim', 'aim_semana', 'semanas_aim', 'premios_aim', 'rutinas_hechas',
]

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
  /** Avisa cuando otra persona cambia una tabla. `null` = refrescar todo. */
  suscribir(alCambiar: (tabla: Tabla | null) => void): () => void
}
