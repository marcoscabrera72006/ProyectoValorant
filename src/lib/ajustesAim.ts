import type { ModoAim } from '../types'
import { DURACION_OFICIAL, MODOS_AIM, type DuracionAim } from './aim'

export const COLORES_MIRA = ['Verde', 'Blanca', 'Amarilla'] as const
export const TAMANOS_MIRA = ['Pequeña', 'Mediana', 'Grande'] as const
export type ColorMira = (typeof COLORES_MIRA)[number]
export type TamanoMira = (typeof TAMANOS_MIRA)[number]

export interface AjustesAim {
  modo: ModoAim
  duracion: DuracionAim
  color: ColorMira
  tamano: TamanoMira
  sonido: boolean
}

const CLAVE = 'ermelo:aim'
const INICIALES: AjustesAim = {
  modo: 'Gridshot', duracion: DURACION_OFICIAL, color: 'Verde', tamano: 'Mediana', sonido: true,
}

// La sensibilidad se guardaba aquí antes de estar en el perfil. Se conserva para poder ofrecerla.
type Guardado = Partial<AjustesAim> & { sensibilidad?: unknown }
function leerGuardado(): Guardado {
  try { return (JSON.parse(localStorage.getItem(CLAVE) ?? '{}') ?? {}) as Guardado } catch { return {} }
}
export function sensibilidadAntigua(): string {
  const { sensibilidad } = leerGuardado()
  return typeof sensibilidad === 'string' ? sensibilidad : ''
}

/** Son de cada ordenador, no del perfil. */
export function leerAjustes(): AjustesAim {
  const g = leerGuardado()
  return {
    modo: g.modo && g.modo in MODOS_AIM ? g.modo : INICIALES.modo,
    duracion: g.duracion === 30 ? 30 : DURACION_OFICIAL,
    color: COLORES_MIRA.find((c) => c === g.color) ?? INICIALES.color,
    tamano: TAMANOS_MIRA.find((t) => t === g.tamano) ?? INICIALES.tamano,
    sonido: g.sonido !== false,
  }
}
export const guardarAjustes = (a: AjustesAim) => localStorage.setItem(CLAVE, JSON.stringify({ ...leerGuardado(), ...a }))
