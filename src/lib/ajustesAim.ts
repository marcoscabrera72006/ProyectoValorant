import type { ModoAim } from '../types'
import { DURACION_OFICIAL, MODOS_AIM, type DuracionAim } from './aim'

export const COLORES_MIRA = ['Verde', 'Blanca', 'Amarilla'] as const
export const TAMANOS_MIRA = ['Pequeña', 'Mediana', 'Grande'] as const
export type ColorMira = (typeof COLORES_MIRA)[number]
export type TamanoMira = (typeof TAMANOS_MIRA)[number]

export interface AjustesAim {
  modo: ModoAim
  duracion: DuracionAim
  /** Tal y como se escribe, para poder borrar el campo mientras se edita. */
  sensibilidad: string
  color: ColorMira
  tamano: TamanoMira
  sonido: boolean
}

const CLAVE = 'ermelo:aim'
const INICIALES: AjustesAim = {
  modo: 'Gridshot', duracion: DURACION_OFICIAL, sensibilidad: '0.35', color: 'Verde', tamano: 'Mediana', sonido: true,
}

/** Fuera de estos límites es que falta o sobra un número. */
export const SENSIBILIDAD = { minima: 0.01, maxima: 10 }
export function sensibilidadValida(texto: string): number | null {
  const n = Number(texto.replace(',', '.'))
  return n >= SENSIBILIDAD.minima && n <= SENSIBILIDAD.maxima ? n : null
}

/** Son de cada ordenador, no del perfil: el ratón cambia de un sitio a otro. */
export function leerAjustes(): AjustesAim {
  let g: Partial<AjustesAim>
  try { g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<AjustesAim> } catch { return INICIALES }
  return {
    modo: g.modo && g.modo in MODOS_AIM ? g.modo : INICIALES.modo,
    duracion: g.duracion === 30 ? 30 : DURACION_OFICIAL,
    sensibilidad: typeof g.sensibilidad === 'string' ? g.sensibilidad : INICIALES.sensibilidad,
    color: COLORES_MIRA.find((c) => c === g.color) ?? INICIALES.color,
    tamano: TAMANOS_MIRA.find((t) => t === g.tamano) ?? INICIALES.tamano,
    sonido: g.sonido !== false,
  }
}
export const guardarAjustes = (a: AjustesAim) => localStorage.setItem(CLAVE, JSON.stringify(a))
