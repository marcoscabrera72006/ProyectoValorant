import type {
  DB,
  JugadorImportable,
  ModoImportacion,
  Objetivo,
  PartidaImportable,
  Perfil,
} from '../types'
import { hoy, normaliza, sumaDias } from './util'

/** Normaliza un Riot ID ("Nombre #TAG" -> "nombre#tag") para emparejar perfiles sin fallos de mayúsculas o espacios. */
export function normalizarRiotId(riotId: string): string {
  const idx = riotId.lastIndexOf('#')
  if (idx <= 0) return normaliza(riotId)
  return `${normaliza(riotId.slice(0, idx))}#${normaliza(riotId.slice(idx + 1))}`
}

export interface EmparejamientoJugador {
  perfil: Perfil
  datos: JugadorImportable
}

/** Cruza los jugadores de una partida importada con los perfiles del equipo según su `riot_id`. */
export function emparejarEquipoEnPartida(
  partida: PartidaImportable,
  perfiles: Perfil[],
): EmparejamientoJugador[] {
  const porRiot = new Map<string, Perfil>()
  for (const p of perfiles) {
    if (!p.riot_id.trim()) continue
    porRiot.set(normalizarRiotId(p.riot_id), p)
  }

  const encontrados: EmparejamientoJugador[] = []
  const vistos = new Set<string>()
  for (const j of partida.jugadores) {
    if (!j.mismo_equipo) continue
    const perfil = porRiot.get(normalizarRiotId(j.riot_id))
    if (!perfil || vistos.has(perfil.id)) continue
    vistos.add(perfil.id)
    encontrados.push({ perfil, datos: j })
  }
  return encontrados
}

/** Comprueba si una partida importable ya está guardada en la base de datos (por `riot_match_id`). */
export function yaEstaImportada(db: DB, riotMatchId: string): boolean {
  return db.partidas.some((p) => p.riot_match_id === riotMatchId)
}

/** Busca el ID del mapa en `db.mapas` a partir del nombre devuelto por Valorant. */
export function buscarMapaId(db: DB, nombreMapa: string): string | null {
  const objetivo = normaliza(nombreMapa)
  return db.mapas.find((m) => normaliza(m.nombre) === objetivo)?.id ?? null
}

/** Extrae el valor numérico de un objetivo activo a partir de los stats de una partida importada. */
export function valorObjetivoDesdePartida(objetivo: Objetivo, j: JugadorImportable): number | null {
  switch (objetivo.metrica) {
    case 'hs':
      return j.hs_pct
    case 'adr':
      return j.adr
    case 'acs':
      return j.acs
    case 'apr':
      return j.apr
    case 'kd':
      return j.d > 0 ? Math.round((j.k / j.d) * 100) / 100 : j.k
    case 'fk':
      return j.fk
    case 'dpr':
      return j.dpr
    default:
      return null
  }
}

/** Calcula qué objetivos activos de los jugadores del equipo se pueden rellenar automáticamente desde esta partida. */
export function objetivosRellenablesDePartida(
  db: DB,
  partida: PartidaImportable,
  emparejados: EmparejamientoJugador[],
): { objetivo: Objetivo; perfil: Perfil; valor: number; ambito: 'Ranked' | 'Scrim' }[] {
  const ambitoPartida: 'Ranked' | 'Scrim' | null =
    partida.tipo === 'Ranked' ? 'Ranked' : partida.tipo === 'Scrim' || partida.tipo === 'Torneo' ? 'Scrim' : null
  if (!ambitoPartida) return []

  const salidas: { objetivo: Objetivo; perfil: Perfil; valor: number; ambito: 'Ranked' | 'Scrim' }[] = []
  for (const { perfil, datos } of emparejados) {
    const activos = db.objetivos.filter(
      (o) =>
        o.perfil_id === perfil.id &&
        o.estado === 'Activo' &&
        (o.ambito === 'Ambos' || o.ambito === ambitoPartida),
    )
    for (const objetivo of activos) {
      const valor = valorObjetivoDesdePartida(objetivo, datos)
      if (valor !== null) salidas.push({ objetivo, perfil, valor, ambito: ambitoPartida })
    }
  }
  return salidas
}

/**
 * Partidas simuladas para probar el flujo completo de importación en modo local (sin Supabase).
 * Usa los Riot IDs reales de los perfiles existentes en el modo local.
 */
export function partidasDemoImportables(perfiles: Perfil[], modo: ModoImportacion = 'all'): PartidaImportable[] {
  const conRiot = perfiles.filter((p) => p.riot_id.trim())
  const eq = conRiot.slice(0, 5)
  if (!eq.length) return []

  const hacerJugador = (
    p: Perfil,
    idx: number,
    agenteDefecto: string,
    k: number,
    d: number,
    a: number,
    hs_pct: number,
    adr: number,
    acs: number,
    fk: number,
    rondas: number,
  ): JugadorImportable => ({
    riot_id: p.riot_id,
    agente: p.agentes[0] ?? agenteDefecto,
    mismo_equipo: true,
    k: Math.max(4, k - idx),
    d: Math.max(5, d),
    a,
    hs_pct,
    adr,
    acs,
    fk,
    dpr: Math.round((d / rondas) * 100) / 100,
    apr: Math.round((a / rondas) * 100) / 100,
  })

  const h = hoy()
  const todas: PartidaImportable[] = [
    {
      riot_match_id: `demo-ranked-${h}-haven`,
      fecha: h,
      mapa: 'Haven',
      tipo: 'Ranked',
      favor: 13,
      contra: 9,
      ot: false,
      rondas: 22,
      jugadores: eq.map((p, i) => hacerJugador(p, i, ['Neon', 'Omen', 'Sova', 'Cypher', 'Phoenix'][i] ?? 'Jett', 22, 13, 7, 27.4, 168, 254, i === 0 ? 4 : 1, 22)),
    },
    {
      riot_match_id: `demo-scrim-${h}-lotus`,
      fecha: h,
      mapa: 'Lotus',
      tipo: 'Scrim',
      favor: 14,
      contra: 12,
      ot: true,
      rondas: 26,
      jugadores: eq.map((p, i) => hacerJugador(p, i, ['Raze', 'Viper', 'Fade', 'Omen', 'Vyse'][i] ?? 'Raze', 24, 17, 10, 24.8, 159, 241, i === 0 ? 3 : 2, 26)),
    },
    {
      riot_match_id: `demo-ranked-${sumaDias(h, -1)}-sunset`,
      fecha: sumaDias(h, -1),
      mapa: 'Sunset',
      tipo: 'Ranked',
      favor: 10,
      contra: 13,
      ot: false,
      rondas: 23,
      jugadores: eq.map((p, i) => hacerJugador(p, i, ['Neon', 'Omen', 'Sova', 'Chamber', 'Sage'][i] ?? 'Sova', 17, 16, 6, 21.5, 138, 205, 1, 23)),
    },
  ]

  if (modo === 'competitive') return todas.filter((p) => p.tipo === 'Ranked')
  if (modo === 'custom') return todas.filter((p) => p.tipo === 'Scrim')
  if (modo === 'premier') return todas.filter((p) => p.tipo === 'Torneo')
  return todas
}
