import type { DB, Partida } from '../types'
import { balance } from './calculos'
import { mapaPerfilesPorRiot, normalizarRiotId } from './importarPartidas'
import { num } from './util'

export interface RendimientoAgente {
  agente: string
  partidas: number
  ganadas: number
  winrate: number
  kd: number
}

export interface HallazgoCoach {
  tipo: 'positivo' | 'aviso' | 'neutro'
  titulo: string
  detalle: string
}

export interface BloqueFatiga {
  etiqueta: string
  jugadas: number
  ganadas: number
  winrate: number
}

export interface DetectorTilt {
  /** Bloques por número de partida dentro del mismo día (1ª–2ª, 3ª, 4ª+). */
  bloques: BloqueFatiga[]
  /** Winrate al jugar otra partida el mismo día justo después de ganar. */
  trasVictoria: ReturnType<typeof balance>
  /** Winrate al jugar otra partida el mismo día justo después de perder. */
  trasDerrota: ReturnType<typeof balance>
  /** `true` si hay al menos un día con 2+ partidas para que tenga sentido mostrarlo. */
  haySesionesMultiples: boolean
}

export interface SinergiaAgentes {
  agenteA: string
  agenteB: string
  partidas: number
  ganadas: number
  winrate: number
  mapaTop: string | null
}

export interface AbridorRondas {
  perfilId: string
  nombre: string
  partidas: number
  fkTotal: number
  fdTotal: number | null
  fkDiff: number | null
  fkPorPartida: number
  kd: number
}

export interface AnaliticaCoach {
  agentes: RendimientoAgente[]
  /** Parejas de agentes de nuestro bando con mayor muestra y winrate juntas. */
  sinergiasAgentes: SinergiaAgentes[]
  /** Ranking de jugadores del equipo que más primeras bajas (FK) abren por partida. */
  abridores: AbridorRondas[]
  /** Partidas apretadas (diferencia <= 3 rondas o prórroga). */
  apretadas: ReturnType<typeof balance>
  /** Partidas holgadas (diferencia >= 5 rondas). */
  holgadas: ReturnType<typeof balance>
  /** Comparativa de las últimas 5 vs las 5 anteriores. */
  tendencia: { recientes: number; anteriores: number; delta: number } | null
  tilt: DetectorTilt
  hallazgos: HallazgoCoach[]
}

/**
 * Extrae inteligencia táctica accionable de un conjunto de partidas:
 * rendimiento por agente, índice de cierre en partidos apretados, tendencia reciente
 * y hallazgos concretos en lenguaje directo.
 */
export function analizarPartidasCoach(db: DB, partidas: Partida[]): AnaliticaCoach {
  const ordenadas = [...partidas].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))
  const ids = new Set(ordenadas.map((p) => p.id))
  const porId = new Map(ordenadas.map((p) => [p.id, p]))

  // 1. Rendimiento por agente usado por miembros del equipo.
  const mapaAg = new Map<string, { partidas: Set<string>; ganadas: Set<string>; k: number; d: number }>()
  for (const s of db.partida_stats) {
    if (!ids.has(s.partida_id) || !s.agente) continue
    const p = porId.get(s.partida_id)
    if (!p) continue
    const entrada = mapaAg.get(s.agente) ?? { partidas: new Set(), ganadas: new Set(), k: 0, d: 0 }
    entrada.partidas.add(p.id)
    if (p.favor > p.contra) entrada.ganadas.add(p.id)
    entrada.k += s.k
    entrada.d += s.d
    mapaAg.set(s.agente, entrada)
  }

  const agentes: RendimientoAgente[] = [...mapaAg.entries()]
    .map(([agente, x]) => ({
      agente,
      partidas: x.partidas.size,
      ganadas: x.ganadas.size,
      winrate: x.partidas.size ? (100 * x.ganadas.size) / x.partidas.size : 0,
      kd: x.k / Math.max(x.d, 1),
    }))
    .sort((a, b) => b.partidas - a.partidas || b.winrate - a.winrate)

  // 1b. Sinergias reales de parejas de agentes (5v5 o stats del equipo) y abridores (FK).
  const mapaSinergias = new Map<
    string,
    { agenteA: string; agenteB: string; partidas: number; ganadas: number; mapas: Map<string, number> }
  >()
  const nombresMapa = new Map(db.mapas.map((m) => [m.id, m.nombre]))

  for (const p of ordenadas) {
    const agsResumen = p.resumen?.jugadores
      ?.filter((j) => j.mismo_equipo && j.agente)
      .map((j) => j.agente)
    const agsStats = db.partida_stats
      .filter((s) => s.partida_id === p.id && s.agente)
      .map((s) => s.agente!)
    const lista = [...new Set((agsResumen && agsResumen.length >= 2 ? agsResumen : agsStats))].sort((a, b) =>
      a.localeCompare(b),
    )
    if (lista.length < 2) continue
    const gano = p.favor > p.contra
    const nomMapa = p.mapa_id ? nombresMapa.get(p.mapa_id) ?? null : null
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        const clave = `${lista[i]}|${lista[j]}`
        const acc = mapaSinergias.get(clave) ?? {
          agenteA: lista[i],
          agenteB: lista[j],
          partidas: 0,
          ganadas: 0,
          mapas: new Map(),
        }
        acc.partidas++
        if (gano) acc.ganadas++
        if (nomMapa) acc.mapas.set(nomMapa, (acc.mapas.get(nomMapa) ?? 0) + 1)
        mapaSinergias.set(clave, acc)
      }
    }
  }

  const sinergiasAgentes: SinergiaAgentes[] = [...mapaSinergias.values()]
    .filter((s) => s.partidas >= 2)
    .map((s) => {
      const mapaTop = [...s.mapas.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
      return {
        agenteA: s.agenteA,
        agenteB: s.agenteB,
        partidas: s.partidas,
        ganadas: s.ganadas,
        winrate: (100 * s.ganadas) / s.partidas,
        mapaTop,
      }
    })
    .sort((a, b) => b.winrate - a.winrate || b.partidas - a.partidas)

  const mapaAbridores = new Map<
    string,
    { partidas: Set<string>; fk: number; fd: number; tieneFd: boolean; k: number; d: number }
  >()
  const porRiot = mapaPerfilesPorRiot(db.perfiles)
  const porPerfilId = new Map(db.perfiles.map((x) => [x.id, x]))
  for (const p of ordenadas) {
    if (!p.resumen?.jugadores?.length) continue
    for (const j of p.resumen.jugadores) {
      if (!j.mismo_equipo) continue
      const perfil = (j.perfil_id ? porPerfilId.get(j.perfil_id) : undefined) ?? porRiot.get(normalizarRiotId(j.riot_id))
      if (!perfil) continue
      const acc = mapaAbridores.get(perfil.id) ?? { partidas: new Set(), fk: 0, fd: 0, tieneFd: false, k: 0, d: 0 }
      acc.partidas.add(p.id)
      acc.fk += j.fk
      if (j.fd != null) {
        acc.fd += j.fd
        acc.tieneFd = true
      }
      acc.k += j.k
      acc.d += j.d
      mapaAbridores.set(perfil.id, acc)
    }
  }
  const abridores: AbridorRondas[] = [...mapaAbridores.entries()]
    .map(([perfilId, x]) => ({
      perfilId,
      nombre: porPerfilId.get(perfilId)?.nombre ?? 'Jugador',
      partidas: x.partidas.size,
      fkTotal: x.fk,
      fdTotal: x.tieneFd ? x.fd : null,
      fkDiff: x.tieneFd ? x.fk - x.fd : null,
      fkPorPartida: x.partidas.size ? x.fk / x.partidas.size : 0,
      kd: x.k / Math.max(x.d, 1),
    }))
    .filter((a) => a.partidas >= 1 && (a.fkTotal > 0 || (a.fdTotal ?? 0) > 0))
    .sort((a, b) => (b.fkDiff ?? b.fkTotal) - (a.fkDiff ?? a.fkTotal) || b.fkPorPartida - a.fkPorPartida)

  // 2. Índice de cierre: partidos ajustados (<= 3 rondas de diferencia o OT) vs holgados (>= 5).
  const apretadas = balance(ordenadas.filter((p) => p.ot || Math.abs(p.favor - p.contra) <= 3))
  const holgadas = balance(ordenadas.filter((p) => Math.abs(p.favor - p.contra) >= 5))

  // 3. Tendencia: últimos 5 vs 5 anteriores.
  let tendencia: AnaliticaCoach['tendencia'] = null
  if (ordenadas.length >= 6) {
    const ult = balance(ordenadas.slice(0, 5)).winrate
    const ant = balance(ordenadas.slice(5, 10)).winrate
    tendencia = { recientes: ult, anteriores: ant, delta: Math.round(ult - ant) }
  }

  // 3b. Detector de Tilt y Fatiga por sesión dentro del mismo día.
  const porDia = new Map<string, Partida[]>()
  for (const p of ordenadas) {
    const arr = porDia.get(p.fecha) ?? []
    arr.push(p)
    porDia.set(p.fecha, arr)
  }
  const frescas: Partida[] = []
  const tercera: Partida[] = []
  const largas: Partida[] = []
  const trasVic: Partida[] = []
  const trasDer: Partida[] = []
  let haySesionesMultiples = false

  for (const delDia of porDia.values()) {
    // Orden cronológico ascendente dentro del día (1ª -> 2ª -> 3ª -> 4ª+).
    const cron = [...delDia].sort((a, b) => a.creado.localeCompare(b.creado) || a.id.localeCompare(b.id))
    if (cron.length >= 2) haySesionesMultiples = true
    cron.forEach((p, idx) => {
      if (idx <= 1) frescas.push(p)
      else if (idx === 2) tercera.push(p)
      else largas.push(p)

      if (idx > 0) {
        const anterior = cron[idx - 1]
        if (anterior.favor > anterior.contra) trasVic.push(p)
        else if (anterior.favor < anterior.contra) trasDer.push(p)
      }
    })
  }

  const tilt: DetectorTilt = {
    bloques: [
      { etiqueta: '1ª–2ª del día', ...balance(frescas) },
      { etiqueta: '3ª del día', ...balance(tercera) },
      { etiqueta: '4ª+ del día', ...balance(largas) },
    ],
    trasVictoria: balance(trasVic),
    trasDerrota: balance(trasDer),
    haySesionesMultiples,
  }

  // 4. Hallazgos concretos (respaldados por datos reales).
  const hallazgos: HallazgoCoach[] = []

  if (tendencia) {
    if (tendencia.delta >= 15) {
      hallazgos.push({
        tipo: 'positivo',
        titulo: 'Subida clara de forma',
        detalle: `En las últimas 5 lleváis ${num(tendencia.recientes, 0)}% de winrate (+${tendencia.delta} pts respecto a las anteriores).`,
      })
    } else if (tendencia.delta <= -15) {
      hallazgos.push({
        tipo: 'aviso',
        titulo: 'Bache reciente de resultados',
        detalle: `Habéis bajado al ${num(tendencia.recientes, 0)}% en las últimas 5 (${tendencia.delta} pts). Buen momento para repasar un VOD.`,
      })
    }
  }

  if (apretadas.jugadas >= 3) {
    if (apretadas.winrate >= 60) {
      hallazgos.push({
        tipo: 'positivo',
        titulo: 'Buen cierre bajo presión',
        detalle: `Ganasteis ${apretadas.ganadas} de ${apretadas.jugadas} partidos apretados (≤ 3 rondas o OT: ${num(apretadas.winrate, 0)}%).`,
      })
    } else if (apretadas.winrate <= 40) {
      hallazgos.push({
        tipo: 'aviso',
        titulo: 'Cuesta cerrar partidos igualados',
        detalle: `Solo ${apretadas.ganadas}/${apretadas.jugadas} en finales apretados (${num(apretadas.winrate, 0)}%). Revisad gestión de economía y timeouts en rondas 10–12.`,
      })
    }
  }

  const agentesConMuestra = agentes.filter((a) => a.partidas >= 3)
  const mejorAg = [...agentesConMuestra].sort((a, b) => b.winrate - a.winrate || b.kd - a.kd)[0]
  if (mejorAg && mejorAg.winrate >= 60) {
    hallazgos.push({
      tipo: 'positivo',
      titulo: `Pick diferencial: ${mejorAg.agente}`,
      detalle: `${num(mejorAg.winrate, 0)}% de victorias en ${mejorAg.partidas} partidas (${num(mejorAg.kd, 2)} K/D medio).`,
    })
  }

  const peorAg = [...agentesConMuestra].sort((a, b) => a.winrate - b.winrate || a.kd - b.kd)[0]
  if (peorAg && peorAg !== mejorAg && peorAg.winrate <= 40) {
    hallazgos.push({
      tipo: 'aviso',
      titulo: `Revisar encaje de ${peorAg.agente}`,
      detalle: `${num(peorAg.winrate, 0)}% de victorias en ${peorAg.partidas} partidas (${num(peorAg.kd, 2)} K/D). Comprobad si encaja con vuestras compos.`,
    })
  }

  const bFrescas = tilt.bloques[0]
  const bLargas = tilt.bloques[2]
  if (bFrescas.jugadas >= 3 && bLargas.jugadas >= 2 && bFrescas.winrate - bLargas.winrate >= 20) {
    hallazgos.push({
      tipo: 'aviso',
      titulo: 'Fatiga en sesiones largas',
      detalle: `Rendís al ${num(bFrescas.winrate, 0)}% en las 2 primeras del día pero bajáis al ${num(bLargas.winrate, 0)}% a partir de la 4ª. Conviene parar tras 3 seguidas.`,
    })
  }

  if (tilt.trasDerrota.jugadas >= 3) {
    if (tilt.trasVictoria.jugadas >= 2 && tilt.trasVictoria.winrate - tilt.trasDerrota.winrate >= 20) {
      hallazgos.push({
        tipo: 'aviso',
        titulo: 'Posible tilt tras derrota',
        detalle: `Después de perder el mismo día ganáis el ${num(tilt.trasDerrota.winrate, 0)}% (${tilt.trasDerrota.ganadas}/${tilt.trasDerrota.jugadas}) frente al ${num(tilt.trasVictoria.winrate, 0)}% tras ganar. Haced pausa de 5 min antes de buscar otra.`,
      })
    } else if (tilt.trasDerrota.winrate >= 60) {
      hallazgos.push({
        tipo: 'positivo',
        titulo: 'Buen reset mental',
        detalle: `Tras perder una partida el mismo día respondéis ganando el ${num(tilt.trasDerrota.winrate, 0)}% (${tilt.trasDerrota.ganadas}/${tilt.trasDerrota.jugadas}) de la siguiente.`,
      })
    }
  }

  const mejorCombo = sinergiasAgentes.find((s) => s.partidas >= 3 && s.winrate >= 70)
  if (mejorCombo) {
    hallazgos.push({
      tipo: 'positivo',
      titulo: `Combo letal: ${mejorCombo.agenteA} + ${mejorCombo.agenteB}`,
      detalle: `${num(mejorCombo.winrate, 0)}% de victorias juntos (${mejorCombo.ganadas}V/${mejorCombo.partidas - mejorCombo.ganadas}D)${mejorCombo.mapaTop ? `, sobre todo en ${mejorCombo.mapaTop}` : ''}.`,
    })
  }

  return { agentes, sinergiasAgentes, abridores, apretadas, holgadas, tendencia, tilt, hallazgos }
}
