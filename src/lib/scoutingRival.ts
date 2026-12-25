import type { PartidaImportable } from '../types'
import { normaliza } from './util'

export interface MapaScouting {
  mapa: string
  jugadas: number
  ganadas: number
  winrate: number
}

export interface JugadorScouting {
  riotId: string
  nombre: string
  partidas: number
  acsMedio: number
  kdMedio: number
  hsMedio: number | null
  fkMedio: number
  agentes: string[]
}

export interface InformeRival {
  riotIdBuscado: string
  partidasAnalizadas: number
  winrateGlobal: number
  ganadas: number
  mapas: MapaScouting[]
  mapasSinJugarRotacion: string[]
  carry: JugadorScouting | null
  companerosFrecuentes: JugadorScouting[]
  agentesFrecuentes: { agente: string; veces: number }[]
  /** Clave normalizada del mapa -> recomendación táctica para el veto. */
  consejosMapa: Record<string, { tipo: 'ban' | 'pick' | 'ojo'; texto: string }>
}

/**
 * Extrae inteligencia pre-partido (Scouting Express) a partir de las últimas partidas
 * de un jugador rival traídas de HenrikDev: mapas fuertes/débiles, carry, stack y agentes clave.
 */
export function analizarRivalDesdePartidas(
  riotIdBuscado: string,
  partidas: PartidaImportable[],
  mapasRotacion: string[],
): InformeRival {
  const ganadasGlobal = partidas.filter((p) => p.favor > p.contra).length
  const winrateGlobal = partidas.length ? (100 * ganadasGlobal) / partidas.length : 0

  const porMapa = new Map<string, { nombre: string; jugadas: number; ganadas: number }>()
  const porJugador = new Map<
    string,
    {
      riotId: string
      partidas: number
      acs: number
      acsN: number
      k: number
      d: number
      hs: number
      hsN: number
      fk: number
      agentes: Map<string, number>
    }
  >()
  const porAgente = new Map<string, number>()

  for (const p of partidas) {
    const claveMapa = normaliza(p.mapa)
    const entryMapa = porMapa.get(claveMapa) ?? { nombre: p.mapa, jugadas: 0, ganadas: 0 }
    entryMapa.jugadas++
    if (p.favor > p.contra) entryMapa.ganadas++
    porMapa.set(claveMapa, entryMapa)

    const aliados = p.jugadores.filter((j) => j.mismo_equipo)
    for (const j of aliados) {
      if (j.agente) porAgente.set(j.agente, (porAgente.get(j.agente) ?? 0) + 1)
      const claveJ = j.riot_id.trim().toLowerCase()
      if (!claveJ) continue
      const acc = porJugador.get(claveJ) ?? {
        riotId: j.riot_id,
        partidas: 0,
        acs: 0,
        acsN: 0,
        k: 0,
        d: 0,
        hs: 0,
        hsN: 0,
        fk: 0,
        agentes: new Map(),
      }
      acc.partidas++
      if (typeof j.acs === 'number') {
        acc.acs += j.acs
        acc.acsN++
      }
      acc.k += j.k
      acc.d += j.d
      if (typeof j.hs_pct === 'number') {
        acc.hs += j.hs_pct
        acc.hsN++
      }
      acc.fk += j.fk
      if (j.agente) acc.agentes.set(j.agente, (acc.agentes.get(j.agente) ?? 0) + 1)
      porJugador.set(claveJ, acc)
    }
  }

  const mapas: MapaScouting[] = [...porMapa.values()]
    .map((m) => ({
      mapa: m.nombre,
      jugadas: m.jugadas,
      ganadas: m.ganadas,
      winrate: m.jugadas ? (100 * m.ganadas) / m.jugadas : 0,
    }))
    .sort((a, b) => b.jugadas - a.jugadas || b.winrate - a.winrate)

  const jugadosSet = new Set(mapas.map((m) => normaliza(m.mapa)))
  const mapasSinJugarRotacion = mapasRotacion.filter((m) => !jugadosSet.has(normaliza(m)))

  const jugadores: JugadorScouting[] = [...porJugador.values()]
    .map((j) => ({
      riotId: j.riotId,
      nombre: j.riotId.split('#')[0] || j.riotId,
      partidas: j.partidas,
      acsMedio: j.acsN ? Math.round(j.acs / j.acsN) : 0,
      kdMedio: j.k / Math.max(j.d, 1),
      hsMedio: j.hsN ? Math.round(j.hs / j.hsN) : null,
      fkMedio: j.partidas ? j.fk / j.partidas : 0,
      agentes: [...j.agentes.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([ag]) => ag),
    }))
    .sort((a, b) => b.partidas - a.partidas || b.acsMedio - a.acsMedio)

  const companerosFrecuentes = jugadores.filter((j) => j.partidas >= 2).slice(0, 5)
  const candidatosCarry = companerosFrecuentes.length > 0 ? companerosFrecuentes : jugadores
  const carry = [...candidatosCarry].sort((a, b) => b.acsMedio - a.acsMedio || b.kdMedio - a.kdMedio)[0] ?? null

  const agentesFrecuentes = [...porAgente.entries()]
    .map(([agente, veces]) => ({ agente, veces }))
    .sort((a, b) => b.veces - a.veces || a.agente.localeCompare(b.agente))
    .slice(0, 6)

  const consejosMapa: InformeRival['consejosMapa'] = {}
  for (const m of mapas) {
    const k = normaliza(m.mapa)
    if (m.jugadas >= 2 && m.winrate >= 65) {
      consejosMapa[k] = { tipo: 'ban', texto: `Rival fuerte: ${Math.round(m.winrate)}% (${m.ganadas}V/${m.jugadas - m.ganadas}D)` }
    } else if (m.jugadas >= 2 && m.winrate <= 40) {
      consejosMapa[k] = { tipo: 'pick', texto: `Rival flojo: ${Math.round(m.winrate)}% (${m.ganadas}V/${m.jugadas - m.ganadas}D)` }
    } else {
      consejosMapa[k] = { tipo: 'ojo', texto: `Rival: ${Math.round(m.winrate)}% en ${m.jugadas}` }
    }
  }
  for (const m of mapasSinJugarRotacion) {
    consejosMapa[normaliza(m)] = { tipo: 'pick', texto: 'Rival: 0 jugadas recientes' }
  }

  return {
    riotIdBuscado,
    partidasAnalizadas: partidas.length,
    winrateGlobal,
    ganadas: ganadasGlobal,
    mapas,
    mapasSinJugarRotacion,
    carry,
    companerosFrecuentes,
    agentesFrecuentes,
    consejosMapa,
  }
}
