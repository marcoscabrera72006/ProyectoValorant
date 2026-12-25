import type { AjustesRaton, Mirilla } from '../types'

/** Lógica pura de DPI y sensibilidad. El valor bueno es siempre el del perfil: ver AjustesRaton en types.ts. */

export const DPI_HABITUALES = [400, 800, 1600, 3200] as const

export type CampoRaton = keyof AjustesRaton
export type TextosRaton = Record<CampoRaton, string>

// Los mismos límites que en supabase/schema.sql. Fuera de ellos es que falta o sobra un número.
const LIMITES: Record<CampoRaton, { minimo: number; maximo: number; entero: boolean }> = {
  dpi: { minimo: 50, maximo: 100_000, entero: true },
  sensibilidad: { minimo: 0.01, maximo: 10, entero: false },
}
const ERRORES: Record<CampoRaton, string> = {
  dpi: 'El DPI es un número entero, por ejemplo 800 o 1600.',
  sensibilidad: 'La sensibilidad va de 0,01 a 10, por ejemplo 0,35.',
}

/** Vale con coma o con punto. `null` es vacío, y `undefined`, que lo escrito no sirve. */
export function leerCampo(campo: CampoRaton, texto: string): number | null | undefined {
  const limpio = texto.trim().replace(',', '.')
  if (!limpio) return null
  const n = /^\d*\.?\d+$/.test(limpio) ? Number(limpio) : NaN
  const { minimo, maximo, entero } = LIMITES[campo]
  return n >= minimo && n <= maximo && (!entero || Number.isInteger(n)) ? n : undefined
}
export const errorCampo = (campo: CampoRaton, texto: string) => (leerCampo(campo, texto) === undefined ? ERRORES[campo] : '')
export const comoTexto = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','))

export const edpi = ({ dpi, sensibilidad }: AjustesRaton) => (dpi && sensibilidad ? dpi * sensibilidad : null)
/** Centímetros de alfombrilla para dar una vuelta entera, con los 0,07° por paso de Valorant. */
export const cm360 = (total: number) => (360 / (total * 0.07)) * 2.54
export const numSens = (n: number, decimales = 4) => n.toLocaleString('es-ES', { maximumFractionDigits: decimales })

/** "0,35 a 800 DPI", o solo la parte que se sepa. */
export const resumenRaton = ({ dpi, sensibilidad }: AjustesRaton) =>
  [sensibilidad && numSens(sensibilidad), dpi && `${dpi} DPI`].filter(Boolean).join(' a ')

/** Lo que trae `otros` y no coincide con lo del perfil. */
export function difiere(perfil: AjustesRaton, otros: AjustesRaton): boolean {
  return (['dpi', 'sensibilidad'] as const).some((c) => otros[c] != null && otros[c] !== perfil[c])
}

export interface Sugerencia { valores: AjustesRaton; de: string }
/**
 * Valores que el jugador ya tenía apuntados en otros sitios y que no son los de su perfil. Solo se
 * ofrecen: una mirilla puede llevar la sensibilidad del profesional del que se copió.
 */
export function sugerencias(perfil: AjustesRaton, mirillas: Mirilla[], delCalentamiento: string): Sugerencia[] {
  const antigua = perfil.sensibilidad ? null : leerCampo('sensibilidad', delCalentamiento)
  const todas: Sugerencia[] = [
    ...mirillas.map((m) => ({
      valores: {
        ...(m.dpi && !errorCampo('dpi', String(m.dpi)) && { dpi: m.dpi }),
        ...(m.sensibilidad && !errorCampo('sensibilidad', String(m.sensibilidad)) && { sensibilidad: m.sensibilidad }),
      },
      de: `de «${m.nombre}»`,
    })),
    ...(antigua ? [{ valores: { sensibilidad: antigua }, de: 'la que usabas en el calentamiento' }] : []),
  ]
  return todas.filter(({ valores }, i) => difiere(perfil, valores)
    && todas.findIndex((s) => resumenRaton(s.valores) === resumenRaton(valores)) === i)
}
