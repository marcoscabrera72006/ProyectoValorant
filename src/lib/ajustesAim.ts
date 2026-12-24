import { DIFICULTADES, MOVIMIENTOS, VELOCIDADES } from '../data/entreno'
import type { ControlAim, Dificultad, ModoEntreno, Movimiento, VelocidadStrafe } from '../types'
import { DURACION_OFICIAL, MODOS_AIM, type DuracionAim } from './aim'
import { esModoBots, MODOS_BOTS, type ConfigCampo } from './entreno'
import { sePuedeCapturar } from './raton'

export interface AjustesAim {
  modo: ModoEntreno
  dificultad: Dificultad
  movimiento: Movimiento
  velocidad: VelocidadStrafe
  /** Trigger y Flicks pueden jugarse sin límite de tiempo. */
  sinLimite: boolean
  /** Gridshot y Microshot: 60 s para el ranking o 30 para calentar. */
  duracion: DuracionAim
  control: ControlAim
  sonido: boolean
}

export const MODOS_ENTRENO: readonly ModoEntreno[] = [...MODOS_BOTS, 'Gridshot', 'Microshot']
const CONTROLES: readonly ControlAim[] = ['Ratón', 'Puntero', 'Táctil']
const CLAVE = 'ermelo:aim'

/** Con qué se puede jugar aquí. Gridshot y Microshot, solo con el ratón capturado: sus marcas van a la semana de aim. */
export function controlesPosibles(modo: ModoEntreno): ControlAim[] {
  const hayRaton = sePuedeCapturar()
  if (!esModoBots(modo)) return hayRaton ? ['Ratón'] : []
  const tactil = matchMedia('(any-pointer: coarse)').matches
  return [...(hayRaton ? ['Ratón', 'Puntero'] as const : tactil ? [] : ['Puntero'] as const), ...(tactil ? ['Táctil'] as const : [])]
}

// La sensibilidad se guardaba aquí antes de estar en el perfil. Se conserva para poder ofrecerla.
type Guardado = Partial<Record<keyof AjustesAim | 'sensibilidad', unknown>>
function leerGuardado(): Guardado {
  try { return (JSON.parse(localStorage.getItem(CLAVE) ?? '{}') ?? {}) as Guardado } catch { return {} }
}
export function sensibilidadAntigua(): string {
  const { sensibilidad } = leerGuardado()
  return typeof sensibilidad === 'string' ? sensibilidad : ''
}

const uno = <T,>(opciones: readonly T[], valor: unknown, defecto: T): T => opciones.find((o) => o === valor) ?? defecto
/** Son de cada ordenador, no del perfil. La mirilla no: va con el jugador (ver mirillaActiva.ts). */
export function leerAjustes(): AjustesAim {
  const g = leerGuardado()
  return {
    modo: uno(MODOS_ENTRENO.filter((m) => esModoBots(m) || m in MODOS_AIM), g.modo, 'Trigger'),
    dificultad: uno(DIFICULTADES, g.dificultad, 'Media'),
    movimiento: uno(MOVIMIENTOS, g.movimiento, 'Estático'),
    velocidad: uno(Object.keys(VELOCIDADES) as VelocidadStrafe[], g.velocidad, 'Normal'),
    sinLimite: g.sinLimite === true,
    duracion: g.duracion === 30 ? 30 : DURACION_OFICIAL,
    control: uno(CONTROLES, g.control, 'Ratón'),
    sonido: g.sonido !== false,
  }
}
export function guardarAjustes(a: AjustesAim) {
  try { localStorage.setItem(CLAVE, JSON.stringify({ ...leerGuardado(), ...a })) } catch (e) { console.warn('No se han podido guardar los ajustes del aim:', e) }
}

/** Lo que se va a jugar con esos ajustes en este aparato. `null` si aquí no se puede. */
export function configDe(a: AjustesAim): ConfigCampo | null {
  const controles = controlesPosibles(a.modo)
  if (!controles.length) return null
  const bots = esModoBots(a.modo)
  return {
    modo: a.modo, dificultad: a.dificultad, velocidad: a.velocidad,
    movimiento: a.modo === 'Flicks' ? a.movimiento : 'Estático',
    segundos: !bots ? a.duracion : a.sinLimite ? null : DURACION_OFICIAL,
    control: controles.includes(a.control) ? a.control : controles[0],
  }
}
