import { RANGOS } from '../data/juego'
import type { Liga, Perfil, Rango, RangoCompetitivo } from '../types'

const nivel = (r: Rango) => RANGOS.indexOf(r)

export const ligaDe = (r: Rango) => r.split(' ')[0] as Liga
/** 1, 2 o 3. En Radiante, 0. */
export const divisionDe = (r: Rango) => Number(r.split(' ')[1] ?? 0)

/** Hasta Ascendente se sube de rango al llegar a 100 RR. Desde Inmortal se acumulan sin ese tope. */
export const topeRR = (r: Rango) => (nivel(r) < nivel('Inmortal 1') ? 100 : 9999)

export const rangosDesde = (r: Rango | '') => (r ? RANGOS.slice(nivel(r)) : RANGOS)

/** El pico nunca queda por debajo del rango actual: si alguien lo supera, ese es su nuevo pico. */
export const ajustaPico = (pico: Rango | '', actual: Rango | '') =>
  pico && actual && nivel(pico) < nivel(actual) ? actual : pico

export interface EstiloLiga {
  cssVar: string
  texto: string
  nombre: Liga
}

const ESTILO_LIGA: Record<Liga, EstiloLiga> = {
  Hierro: { cssVar: 'var(--color-rango-hierro)', texto: 'text-rango-hierro', nombre: 'Hierro' },
  Bronce: { cssVar: 'var(--color-rango-bronce)', texto: 'text-rango-bronce', nombre: 'Bronce' },
  Plata: { cssVar: 'var(--color-rango-plata)', texto: 'text-rango-plata', nombre: 'Plata' },
  Oro: { cssVar: 'var(--color-rango-oro)', texto: 'text-rango-oro', nombre: 'Oro' },
  Platino: { cssVar: 'var(--color-rango-platino)', texto: 'text-rango-platino', nombre: 'Platino' },
  Diamante: { cssVar: 'var(--color-rango-diamante)', texto: 'text-rango-diamante', nombre: 'Diamante' },
  Ascendente: { cssVar: 'var(--color-rango-ascendente)', texto: 'text-rango-ascendente', nombre: 'Ascendente' },
  Inmortal: { cssVar: 'var(--color-rango-inmortal)', texto: 'text-rango-inmortal', nombre: 'Inmortal' },
  Radiante: { cssVar: 'var(--color-rango-radiante)', texto: 'text-rango-radiante', nombre: 'Radiante' },
}

/** Color oficial del rango actual (o pico si está sin clasificar) para el baño de luz de la tarjeta. */
export function auraDePerfil(perfil: Pick<Perfil, 'rango' | 'rango_pico'>): EstiloLiga | null {
  const ref = perfil.rango ?? perfil.rango_pico
  return ref ? ESTILO_LIGA[ligaDe(ref)] : null
}

/**
 * Combina el rango devuelto por el tracker (HenrikDev) con el perfil actual:
 * actualiza rango y RR, y mantiene el pico más alto sin degradarlo si ya tenía uno mayor.
 */
export function combinarRangoTracker(
  perfil: Pick<Perfil, 'rango' | 'rr' | 'rango_pico'>,
  nuevo: RangoCompetitivo,
): RangoCompetitivo {
  const rango = nuevo.rango ?? null
  const rr = rango && nuevo.rr != null ? Math.min(topeRR(rango), Math.max(0, Math.round(nuevo.rr))) : null
  const picoCandidato = nuevo.rango_pico ?? perfil.rango_pico ?? ''
  const picoBase = perfil.rango_pico && picoCandidato
    ? (nivel(perfil.rango_pico) > nivel(picoCandidato) ? perfil.rango_pico : picoCandidato)
    : (picoCandidato || perfil.rango_pico || '')
  const rango_pico = ajustaPico(picoBase, rango ?? '') || null
  return { rango, rr, rango_pico }
}

/**
 * Compara dos perfiles de mayor a menor rango competitivo:
 * primero por rango actual, luego por RR, después por rango pico y por último por nombre.
 * Quien esté «Sin clasificar» queda al final.
 */
export function compararPorRango(
  a: Pick<Perfil, 'nombre' | 'rango' | 'rr' | 'rango_pico'>,
  b: Pick<Perfil, 'nombre' | 'rango' | 'rr' | 'rango_pico'>,
): number {
  const na = a.rango ? nivel(a.rango) : -1
  const nb = b.rango ? nivel(b.rango) : -1
  if (nb !== na) return nb - na
  const rra = a.rango && a.rr != null ? a.rr : -1
  const rrb = b.rango && b.rr != null ? b.rr : -1
  if (rrb !== rra) return rrb - rra
  const pa = a.rango_pico ? nivel(a.rango_pico) : -1
  const pb = b.rango_pico ? nivel(b.rango_pico) : -1
  if (pb !== pa) return pb - pa
  return a.nombre.localeCompare(b.nombre)
}
