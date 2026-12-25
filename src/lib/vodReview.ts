import { FALLOS_SCRIM } from '../data/juego'
import type { Comentario, FalloScrim } from '../types'
import { mmss } from './util'

export interface MarcaVod {
  comentario: Comentario
  causa: FalloScrim | null
  mencion: string | null
  cuerpo: string
}

const REGEX_CAUSA = /^\[(Timing|Spacing|Comms|Utilidad|Mecánicas)\]\s*/i
const REGEX_MENCION = /^@([^\s·]+)\s*·\s*/

/**
 * Extrae etiqueta de causa raíz (`[Timing]`, `[Spacing]`, etc.) y mención opcional (`@Nombre ·`)
 * de un comentario de VOD sin requerir columnas nuevas en la base de datos.
 */
export function parsearMarcaVod(comentario: Comentario): MarcaVod {
  let resto = comentario.texto.trim()
  let causa: FalloScrim | null = null
  let mencion: string | null = null

  const mCausa = resto.match(REGEX_CAUSA)
  if (mCausa) {
    const encontrada = FALLOS_SCRIM.find((f) => f.toLowerCase() === mCausa[1].toLowerCase()) ?? null
    if (encontrada) {
      causa = encontrada
      resto = resto.slice(mCausa[0].length)
    }
  }

  const mMencion = resto.match(REGEX_MENCION)
  if (mMencion) {
    mencion = mMencion[1]
    resto = resto.slice(mMencion[0].length)
  }

  return { comentario, causa, mencion, cuerpo: resto || comentario.texto }
}

/** Formatea una marca estructurada para guardarla en `comentarios.texto`. */
export function formatearMarcaVod(texto: string, causa: FalloScrim | null, mencion: string | null): string {
  const partes: string[] = []
  if (causa) partes.push(`[${causa}]`)
  if (mencion?.trim()) partes.push(`@${mencion.trim()} ·`)
  partes.push(texto.trim())
  return partes.join(' ')
}

/** Genera un resumen de todas las marcas de un VOD listo para pegar en Discord. */
export function exportarResumenVodDiscord(titulo: string, marcas: MarcaVod[]): string {
  const lineas = [`**VOD Review · ${titulo}**`]
  for (const m of marcas) {
    const t = m.comentario.segundo !== null ? `\`${mmss(m.comentario.segundo)}\` ` : ''
    const c = m.causa ? `**[${m.causa}]** ` : ''
    const j = m.mencion ? `@${m.mencion} — ` : ''
    lineas.push(`- ${t}${c}${j}${m.cuerpo}`)
  }
  return lineas.join('\n')
}
