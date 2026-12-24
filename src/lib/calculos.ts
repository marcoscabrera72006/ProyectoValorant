import type { DB, Evento, Mapa, ModoAim, Partida, Perfil, PuntuacionAim } from '../types'
import { normalizarRiotId } from './importarPartidas'
import { media } from './util'

/** Un evento se da por pasado tres horas después de empezar. */
export const haPasado = (e: Evento, ahora = new Date()) =>
  new Date(`${e.fecha}T${e.hora}:00`).getTime() < ahora.getTime() - 3 * 3600e3

/** Eventos de hoy en adelante, sin los que ya han pasado. */
export function proximos(eventos: Evento[], ahora = new Date()): Evento[] {
  return eventos
    .filter((e) => !haPasado(e, ahora))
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

      // Métricas avanzadas extraídas del resumen completo cuando las partidas fueron importadas
      // (reconoce tanto la cuenta principal por Riot ID como cuentas smurf asignadas por `perfil_id`).
      const riotNorm = perfil.riot_id.trim() ? normalizarRiotId(perfil.riot_id) : ''
      const acsLista: number[] = []
      const hsLista: number[] = []
      const adrLista: number[] = []
      for (const p of partidas) {
        const j = p.resumen?.jugadores.find(
          (x) =>
            x.mismo_equipo &&
            (x.perfil_id === perfil.id || (riotNorm && !x.perfil_id && normalizarRiotId(x.riot_id) === riotNorm)),
        )
        if (!j) continue
        if (j.acs != null) acsLista.push(j.acs)
        if (j.hs_pct != null) hsLista.push(j.hs_pct)
        if (j.adr != null) adrLista.push(j.adr)
      }

      return {
        perfil,
        partidas: s.length,
        k,
        d,
        a,
        kd: k / Math.max(d, 1),
        acs: media(acsLista),
        hs: media(hsLista),
        adr: media(adrLista),
      }
    })
    .filter((j) => j.partidas > 0)
    .sort((a, b) => b.kd - a.kd)
  // Con un solo mapa jugado no tiene sentido hablar de mejor y peor.
  return { total: balance(partidas), mapas, mejor: mapas.length > 1 ? mapas[0] : null, peor: mapas.length > 1 ? mapas.at(-1)! : null, jugadores }
}

/** Desglose específico para Solo / Dúo / Trío: rendimiento por tamaño de grupo y mejores compañeros. */
export function estadisticasSoloDuoTrio(db: DB, partidasSolo: Partida[], perfilId: string | 'todos') {
  const statsPorPartida = new Map<string, string[]>()
  for (const s of db.partida_stats) {
    const arr = statsPorPartida.get(s.partida_id) ?? []
    arr.push(s.perfil_id)
    statsPorPartida.set(s.partida_id, arr)
  }

  const solo: Partida[] = []
  const duo: Partida[] = []
  const trio: Partida[] = []
  for (const p of partidasSolo) {
    const n = statsPorPartida.get(p.id)?.length ?? 0
    if (n === 1) solo.push(p)
    else if (n === 2) duo.push(p)
    else if (n === 3) trio.push(p)
  }

  const companeros: { perfil: Perfil; jugadas: number; ganadas: number; winrate: number }[] = []
  if (perfilId !== 'todos') {
    for (const otro of db.perfiles) {
      if (otro.id === perfilId) continue
      const juntas = partidasSolo.filter((p) => {
        const jugadores = statsPorPartida.get(p.id) ?? []
        return jugadores.includes(perfilId) && jugadores.includes(otro.id)
      })
      if (juntas.length > 0) companeros.push({ perfil: otro, ...balance(juntas) })
    }
    companeros.sort((a, b) => b.jugadas - a.jugadas || b.winrate - a.winrate)
  }

  return {
    grupos: [
      { nombre: 'SoloQ', ...balance(solo) },
      { nombre: 'Dúo', ...balance(duo) },
      { nombre: 'Trío', ...balance(trio) },
    ],
    companeros,
  }
}

/** Primero más puntos, luego más precisión y, si siguen empatados, quien lo hizo antes. */
const compararAim = (a: PuntuacionAim, b: PuntuacionAim) =>
  b.puntos - a.puntos || b.precision - a.precision || Date.parse(a.creado) - Date.parse(b.creado)

/** La mejor marca de cada jugador en ese modo, de mayor a menor. */
export function rankingAim(db: DB, modo: ModoAim): { perfil: Perfil; marca: PuntuacionAim }[] {
  const marcas = db.puntuaciones_aim.filter((p) => p.modo === modo)
  return db.perfiles
    .flatMap((perfil) => {
      const [marca] = marcas.filter((p) => p.perfil_id === perfil.id).sort(compararAim)
      return marca ? [{ perfil, marca }] : []
    })
    .sort((a, b) => compararAim(a.marca, b.marca))
}

/** Qué récord bate `nueva` frente a las marcas anteriores. Igualar una marca no es batirla. */
export function recordAim(anteriores: PuntuacionAim[], nueva: PuntuacionAim): 'equipo' | 'personal' | null {
  const supera = (ps: PuntuacionAim[]) => ps.every((p) => nueva.puntos > p.puntos)
  const delModo = anteriores.filter((p) => p.modo === nueva.modo)
  if (nueva.puntos <= 0) return null
  if (supera(delModo)) return 'equipo'
  return supera(delModo.filter((p) => p.perfil_id === nueva.perfil_id)) ? 'personal' : null
}
