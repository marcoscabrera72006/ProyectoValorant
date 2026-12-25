import { ARMAS_IDS, DEADZONE_MAXIMA, DEADZONE_VALORANT, DIFICULTADES_3D, type ArmaId, type Dificultad3D } from '../data/entreno3d'
import type { SiteKey, TrainingMode } from '../data/maps3d/types'

/** Ajustes del entrenador 3D. Son de cada ordenador; la sensibilidad y la mirilla no están aquí, porque van con el perfil. */
export interface Ajustes3D {
  mapa: string
  site: SiteKey
  modo: TrainingMode
  arma: ArmaId
  /** Los bots disparan. Sin él, es el Modo Chill. */
  combate: boolean
  dificultad: Dificultad3D
  /** Jiggle y strafe. Sin él, todos estáticos. */
  movimiento: boolean
  spike: boolean
  guia: boolean
  graficaError: boolean
  /** De 0 a 0,35. */
  deadzone: number
  /** Multiplica la sensibilidad: de 0,5 a 2. */
  calibracion: number
  sonido: boolean
}
export const CALIBRACION = { minima: 0.5, maxima: 2, serie: 1 } as const

const CLAVE = 'ermelo:3d'
const uno = <T,>(opciones: readonly T[], valor: unknown, defecto: T): T => opciones.find((o) => o === valor) ?? defecto
const entre = (valor: unknown, minimo: number, maximo: number, defecto: number) => (typeof valor === 'number' && valor >= minimo && valor <= maximo ? valor : defecto)

export function leerAjustes3D(): Ajustes3D {
  let g: Partial<Record<keyof Ajustes3D, unknown>> = {}
  try { g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') ?? {} } catch (e) { console.warn('Los ajustes del entrenador 3D estaban rotos y se empieza de cero:', e) }
  return {
    mapa: typeof g.mapa === 'string' ? g.mapa : '',
    site: uno(['A', 'B', 'C'] as const, g.site, 'A'),
    modo: uno(['entry', 'retake'] as const, g.modo, 'entry'),
    arma: uno(ARMAS_IDS, g.arma, 'Vandal'),
    combate: g.combate === true,
    dificultad: uno(DIFICULTADES_3D, g.dificultad, 'Normal'),
    movimiento: g.movimiento !== false,
    spike: g.spike !== false,
    guia: g.guia !== false,
    graficaError: g.graficaError !== false,
    deadzone: entre(g.deadzone, 0, DEADZONE_MAXIMA, DEADZONE_VALORANT),
    calibracion: entre(g.calibracion, CALIBRACION.minima, CALIBRACION.maxima, CALIBRACION.serie),
    sonido: g.sonido !== false,
  }
}
export function guardarAjustes3D(a: Ajustes3D) {
  try { localStorage.setItem(CLAVE, JSON.stringify(a)) } catch (e) { console.warn('No se han podido guardar los ajustes del entrenador 3D:', e) }
}
