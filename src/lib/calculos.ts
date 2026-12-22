import type { DB, Evento, Mapa, Partida } from '../types'
import { media } from './util'

/** Eventos de hoy en adelante. Los de hoy se quitan tres horas después de empezar. */
export function proximos(eventos: Evento[], ahora = new Date()): Evento[] {
  const limite = ahora.getTime() - 3 * 3600e3
  return eventos
    .filter((e) => new Date(`${e.fecha}T${e.hora}:00`).getTime() >= limite)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
}

export function mediasMapas(db: DB): { mapa: Mapa; media: number; votos: number }[] {
  return db.mapas
    .map((mapa) => {
      const notas = db.puntuaciones.filter((p) => p.mapa_id === mapa.id).map((p) => p.nota)
      return { mapa, media: media(notas) ?? 0, votos: notas.length }
    })
    .filter((m) => m.votos > 0)
    .sort((a, b) => b.media - a.media || b.votos - a.votos)
}

export interface Balance { jugadas: number; ganadas: number; winrate: number }
/** Los empates cuentan como jugadas, no como ganadas. */
export function balance(ps: Partida[]): Balance {
  const ganadas = ps.filter((p) => p.favor > p.contra).length
  return { jugadas: ps.length, ganadas, winrate: ps.length ? (100 * ganadas) / ps.length : 0 }
}

export function estadisticas(db: DB, partidas: Partida[]) {
  const mapas = db.mapas
    .map((mapa) => ({ mapa, ...balance(partidas.filter((p) => p.mapa_id === mapa.id)) }))
    .filter((m) => m.jugadas > 0)
    .sort((a, b) => b.winrate - a.winrate || b.jugadas - a.jugadas)
  const ids = new Set(partidas.map((p) => p.id))
  const jugadores = db.perfiles
    .map((perfil) => {
      const s = db.partida_stats.filter((x) => x.perfil_id === perfil.id && ids.has(x.partida_id))
      const suma = (c: 'k' | 'd' | 'a') => s.reduce((n, x) => n + x[c], 0)
      const [k, d, a] = [suma('k'), suma('d'), suma('a')]
      return { perfil, partidas: s.length, k, d, a, kd: k / Math.max(d, 1) }
    })
    .filter((j) => j.partidas > 0)
    .sort((a, b) => b.kd - a.kd)
  // Con un solo mapa jugado no tiene sentido hablar de mejor y peor.
  return { total: balance(partidas), mapas, mejor: mapas.length > 1 ? mapas[0] : null, peor: mapas.length > 1 ? mapas.at(-1)! : null, jugadores }
}

