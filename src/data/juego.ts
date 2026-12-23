import type { Asistencia, Categoria, EstadoTactica, FalloScrim, Rango, Rol, RolJugador, TipoEvento, TipoPartida, TipoTactica } from '../types'

export const ROLES: Rol[] = ['Duelista', 'Iniciador', 'Controlador', 'Centinela']
export const ROLES_JUGADOR: RolJugador[] = [...ROLES, 'Flex']
/** De menor a mayor: el orden sirve para comparar. */
export const RANGOS: Rango[] = [
  'Hierro 1', 'Hierro 2', 'Hierro 3', 'Bronce 1', 'Bronce 2', 'Bronce 3', 'Plata 1', 'Plata 2', 'Plata 3',
  'Oro 1', 'Oro 2', 'Oro 3', 'Platino 1', 'Platino 2', 'Platino 3', 'Diamante 1', 'Diamante 2', 'Diamante 3',
  'Ascendente 1', 'Ascendente 2', 'Ascendente 3', 'Inmortal 1', 'Inmortal 2', 'Inmortal 3', 'Radiante',
]
export const CATEGORIAS: Categoria[] = ['Mecánica/Aim', 'Mental/Concentración', 'Posicionamiento', 'Utilidad']
export const TIPOS_TACTICA: TipoTactica[] = ['Default', 'Execute', 'Pistol', 'Retake', 'Anti-Eco', 'Micro-combo', 'Reacción']
export const ESTADOS_TACTICA: EstadoTactica[] = ['Activa', 'En pruebas', 'Teoría', 'Archivada']
export const FALLOS_SCRIM: FalloScrim[] = ['Timing', 'Spacing', 'Comms', 'Utilidad', 'Mecánicas']
export const TIPOS_EVENTO: TipoEvento[] = ['Scrim', 'Premier', 'Entrenamiento', 'Ranked 5-stack', 'Repaso de VODs']
export const TIPOS_PARTIDA: TipoPartida[] = ['Scrim', 'Ranked', 'Torneo', 'Amistoso']
export const ASISTENCIAS: Asistencia[] = ['Voy', 'En duda', 'No puedo']
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const FRANJAS = [
  { id: 'Mañana', horas: '10 a 14 h' },
  { id: 'Tarde', horas: '16 a 20 h' },
  { id: 'Noche', horas: '20 a 00 h' },
  { id: 'Late', horas: '00 a 03 h' },
] as const
export const ANIMOS = [
  { valor: 1, emoji: '😤', texto: 'Tilteado' },
  { valor: 2, emoji: '😕', texto: 'Regular' },
  { valor: 3, emoji: '😐', texto: 'Normal' },
  { valor: 4, emoji: '🙂', texto: 'Contento' },
  { valor: 5, emoji: '🔥', texto: 'On fire' },
]

/** Los 30 agentes oficiales a diciembre de 2026 (parche 13.11). */
export const AGENTES: Record<Rol, string[]> = {
  Duelista: ['Hush', 'Iso', 'Jett', 'Neon', 'Phoenix', 'Raze', 'Reyna', 'Waylay', 'Yoru'],
  Iniciador: ['Breach', 'Fade', 'Gekko', 'KAY/O', 'Skye', 'Sova', 'Tejo'],
  Controlador: ['Astra', 'Brimstone', 'Clove', 'Harbor', 'Miks', 'Omen', 'Viper'],
  Centinela: ['Chamber', 'Cypher', 'Deadlock', 'Killjoy', 'Sage', 'Veto', 'Vyse'],
}

/** Los 13 mapas estándar y la rotación competitiva del parche 13.11. */
export const MAPAS: { nombre: string; en_rotacion: boolean; sitios: number; descripcion: string }[] = [
  { nombre: 'Abyss', en_rotacion: true, sitios: 2, descripcion: 'Sin muros exteriores: un mal salto y te caes al vacío.' },
  { nombre: 'Bind', en_rotacion: true, sitios: 2, descripcion: 'Sin medio y con dos teletransportadores de un solo sentido.' },
  { nombre: 'Corrode', en_rotacion: true, sitios: 2, descripcion: 'Fortaleza de sal con tres líneas y sin mecánicas raras.' },
  { nombre: 'Haven', en_rotacion: true, sitios: 3, descripcion: 'Tres sites: la defensa va estirada y las rotaciones mandan.' },
  { nombre: 'Lotus', en_rotacion: true, sitios: 3, descripcion: 'Tres sites, puertas giratorias y una pared que se rompe.' },
  { nombre: 'Summit', en_rotacion: true, sitios: 2, descripcion: 'Tres muros que caen al disparar su interruptor, en A, medio y B.' },
  { nombre: 'Sunset', en_rotacion: true, sitios: 2, descripcion: 'Tres líneas; el control de medio y Market decide B.' },
  { nombre: 'Ascent', en_rotacion: false, sitios: 2, descripcion: 'Medio abierto y puertas que se cierran en los dos sites.' },
  { nombre: 'Breeze', en_rotacion: false, sitios: 2, descripcion: 'Sites anchos y líneas de tiro muy largas.' },
  { nombre: 'Fracture', en_rotacion: false, sitios: 2, descripcion: 'El ataque entra por los dos lados y la defensa sale del centro.' },
  { nombre: 'Icebox', en_rotacion: false, sitios: 2, descripcion: 'Contenedores, cuerdas y mucha pelea en vertical.' },
  { nombre: 'Pearl', en_rotacion: false, sitios: 2, descripcion: 'Bajo el agua: medio estrecho y dos líneas largas.' },
  { nombre: 'Split', en_rotacion: false, sitios: 2, descripcion: 'Cuerdas, pasillos estrechos y pelea por los Rafters.' },
]
