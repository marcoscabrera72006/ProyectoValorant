import type { DB, Mapa } from '../types'
import { balance } from './calculos'
import { clasificarPartida } from './importarPartidas'
import { pilaresMapa } from './stratbook'
import { media } from './util'

export type CategoriaVeto = 'pick' | 'neutro' | 'ban' | 'sin_datos'

export interface ResumenMapa {
  mapa: Mapa
  nota: number | null
  votos: number
  jugadas: number
  ganadas: number
  winrate: number | null
  pilaresCubiertos: number
  compos: number
  tacticas: number
  /** Agentes de la primera composición guardada para vista rápida. */
  agentesCompo: string[]
  /** Índice orientativo de 0 a 100 para ordenar prioridades en el veto. */
  indice: number | null
  categoria: CategoriaVeto
}

/**
 * Combina winrate de equipo, nota subjetiva y preparación táctica (pilares)
 * para ayudar al equipo en el Pick & Ban de Premier o scrims.
 */
export function resumenMapaCompetitivo(db: DB, mapa: Mapa): ResumenMapa {
  const votosMapa = db.puntuaciones.filter((p) => p.mapa_id === mapa.id)
  const nota = media(votosMapa.map((v) => v.nota))

  const statsCount = new Map<string, number>()
  for (const s of db.partida_stats) {
    statsCount.set(s.partida_id, (statsCount.get(s.partida_id) ?? 0) + 1)
  }

  const partidasEquipo = db.partidas.filter(
    (p) => p.mapa_id === mapa.id && clasificarPartida(p, statsCount.get(p.id) ?? 0) === 'equipo',
  )
  const bal = balance(partidasEquipo)
  const winrate = bal.jugadas > 0 ? bal.winrate : null

  const tacsMapa = db.tacticas.filter((t) => t.mapa_id === mapa.id)
  const pilaresCubiertos = pilaresMapa(tacsMapa).filter((p) => p.cubierto).length

  const composMapa = db.composiciones
    .filter((c) => c.mapa_id === mapa.id)
    .sort((a, b) => a.creado.localeCompare(b.creado))
  const agentesCompo = (composMapa[0]?.huecos ?? [])
    .map((h) => h.agente)
    .filter((a): a is string => Boolean(a))
    .slice(0, 5)

  let indice: number | null = null
  const pctPilares = (pilaresCubiertos / 4) * 100
  const pctNota = nota !== null ? nota * 10 : null

  if (winrate !== null && pctNota !== null) {
    indice = Math.round(winrate * 0.55 + pctNota * 0.3 + pctPilares * 0.15)
  } else if (winrate !== null) {
    indice = Math.round(winrate * 0.8 + pctPilares * 0.2)
  } else if (pctNota !== null) {
    indice = Math.round(pctNota * 0.75 + pctPilares * 0.25)
  } else if (pilaresCubiertos > 0) {
    indice = Math.round(pctPilares * 0.5)
  }

  const categoria: CategoriaVeto =
    indice === null ? 'sin_datos' : indice >= 65 ? 'pick' : indice >= 45 ? 'neutro' : 'ban'

  return {
    mapa,
    nota,
    votos: votosMapa.length,
    jugadas: bal.jugadas,
    ganadas: bal.ganadas,
    winrate,
    pilaresCubiertos,
    compos: composMapa.length,
    tacticas: tacsMapa.length,
    agentesCompo,
    indice,
    categoria,
  }
}

export function rankingVetoRotacion(db: DB): ResumenMapa[] {
  return db.mapas
    .filter((m) => m.en_rotacion)
    .map((m) => resumenMapaCompetitivo(db, m))
    .sort((a, b) => (b.indice ?? -1) - (a.indice ?? -1) || a.mapa.nombre.localeCompare(b.mapa.nombre))
}
