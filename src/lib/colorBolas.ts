import { COLOR_BOLA_DE_SERIE } from '../data/bolas'
import type { Perfil } from '../types'

/** Lógica pura del color de las bolas de Gridshot y Microshot. Es de cada jugador y se guarda en `perfiles.color_bolas`. */

const esColor = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)
export const colorBolas = (perfil: Pick<Perfil, 'color_bolas'> | null): string =>
  (esColor(perfil?.color_bolas) ? perfil.color_bolas.toLowerCase() : COLOR_BOLA_DE_SERIE)

function luminancia(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const n = parseInt(color.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** Contraste entre dos colores #rrggbb como lo mide la WCAG: de 1 (iguales) a 21. */
export function contraste(a: string, b: string): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (clara + 0.05) / (oscura + 0.05)
}
/** ¿Costaría ver una bola de ese color delante de la pared? Se avisa, pero no se impide. */
export const seConfunde = (color: string, pared: string) => contraste(color, pared) < 2
