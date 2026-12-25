import type { Perfil, TierAgente } from '../types'

/**
 * Lógica pura del Agent Pool por niveles de dominio:
 *   - `dominado`: completamente dominado (pick de máxima confianza en Premier/scrim).
 *   - `solido`: nivel sólido para partido competitivo.
 *   - `aprendiendo`: en práctica o subiendo al pool.
 *
 * Retrocompatible: cualquier agente presente en `perfil.agentes` sin entrada en `agentes_tiers`
 * se interpreta como `dominado`.
 */

export interface DefinicionTier {
  id: TierAgente
  nombre: string
  plural: string
  corto: string
  descripcion: string
  texto: string
  borde: string
  bordeTope: string
  fondoActivo: string
}

export const TIERS_AGENTE: readonly DefinicionTier[] = [
  {
    id: 'dominado',
    nombre: 'Dominado',
    plural: 'Dominados',
    corto: 'Dom.',
    descripcion: 'Completamente dominados, listos para cualquier partido',
    texto: 'text-verde',
    borde: 'border-l-verde',
    bordeTope: 'border-verde',
    fondoActivo: 'bg-verde text-fondo font-semibold',
  },
  {
    id: 'solido',
    nombre: 'Sólido',
    plural: 'Sólidos',
    corto: 'Sól.',
    descripcion: 'Los juegas con solvencia y confianza en partido',
    texto: 'text-hueso',
    borde: 'border-l-hueso/75',
    bordeTope: 'border-hueso/70',
    fondoActivo: 'bg-hueso text-fondo font-semibold',
  },
  {
    id: 'aprendiendo',
    nombre: 'Aprendiendo',
    plural: 'Aprendiendo',
    corto: 'Apr.',
    descripcion: 'En práctica para incorporarlos al pool del equipo',
    texto: 'text-ambar',
    borde: 'border-l-ambar',
    bordeTope: 'border-ambar',
    fondoActivo: 'bg-ambar text-fondo font-semibold',
  },
] as const

export const MAPA_TIERS: Record<TierAgente, DefinicionTier> = Object.fromEntries(
  TIERS_AGENTE.map((t) => [t.id, t]),
) as Record<TierAgente, DefinicionTier>

const ORDEN_TIER: Record<TierAgente, number> = {
  dominado: 0,
  solido: 1,
  aprendiendo: 2,
}

const ES_TIER_VALIDO = (v: unknown): v is TierAgente =>
  v === 'dominado' || v === 'solido' || v === 'aprendiendo'

/** Devuelve el mapa limpio `agente -> tier` combinando `agentes` y `agentes_tiers`. */
export function tiersDePerfil(perfil: Pick<Perfil, 'agentes' | 'agentes_tiers'>): Record<string, TierAgente> {
  const salida: Record<string, TierAgente> = {}
  const guardados = perfil.agentes_tiers ?? {}
  for (const ag of perfil.agentes) {
    const t = guardados[ag]
    salida[ag] = ES_TIER_VALIDO(t) ? t : 'dominado'
  }
  for (const [ag, t] of Object.entries(guardados)) {
    if (ES_TIER_VALIDO(t) && !(ag in salida)) salida[ag] = t
  }
  return salida
}

/** Nivel de dominio de un jugador con un agente concreto (`null` si está fuera de su pool). */
export function tierDeAgente(
  perfil: Pick<Perfil, 'agentes' | 'agentes_tiers'>,
  agente: string | null | undefined,
): TierAgente | null {
  if (!agente) return null
  return tiersDePerfil(perfil)[agente] ?? null
}

/** Agrupa el pool de un jugador en los 3 tiers ordenados alfabéticamente dentro de cada uno. */
export function agentesPorTier(
  perfil: Pick<Perfil, 'agentes' | 'agentes_tiers'>,
): Record<TierAgente, string[]> {
  const mapa = tiersDePerfil(perfil)
  const grupos: Record<TierAgente, string[]> = { dominado: [], solido: [], aprendiendo: [] }
  for (const [ag, tier] of Object.entries(mapa)) {
    grupos[tier].push(ag)
  }
  for (const k of Object.keys(grupos) as TierAgente[]) {
    grupos[k].sort((a, b) => a.localeCompare(b))
  }
  return grupos
}

/** Lista ordenada de agentes (Dominados -> Sólidos -> Aprendiendo) con su tier. */
export function listaAgentesConTier(
  perfil: Pick<Perfil, 'agentes' | 'agentes_tiers'>,
): { agente: string; tier: TierAgente }[] {
  return Object.entries(tiersDePerfil(perfil))
    .map(([agente, tier]) => ({ agente, tier }))
    .sort((a, b) => ORDEN_TIER[a.tier] - ORDEN_TIER[b.tier] || a.agente.localeCompare(b.agente))
}

/** Convierte un mapa de tiers al par `{ agentes, agentes_tiers }` sincronizado para guardar en BD. */
export function serializarAgentPool(tiers: Record<string, TierAgente>): {
  agentes: string[]
  agentes_tiers: Record<string, TierAgente>
} {
  const limpio: Record<string, TierAgente> = {}
  const ordenados = Object.entries(tiers)
    .filter(([, t]) => ES_TIER_VALIDO(t))
    .sort(([a, ta], [b, tb]) => ORDEN_TIER[ta] - ORDEN_TIER[tb] || a.localeCompare(b))
  for (const [ag, t] of ordenados) limpio[ag] = t
  return { agentes: ordenados.map(([ag]) => ag), agentes_tiers: limpio }
}
