import type { DB, JugadorImportable, Partida, Perfil } from '../types'
import { normalizarRiotId } from './importarPartidas'
import { media } from './util'

export interface AgentePickVlr {
  agente: string
  mapas: number
  pct: number
}

export interface FilaVlrJugador {
  perfil: Perfil
  agentesTop: AgentePickVlr[]
  mapas: number
  rondas: number
  rating: number
  acs: number | null
  kd: number
  kdDiff: number
  kast: number | null
  adr: number | null
  kpr: number
  apr: number
  fk: number | null
  fd: number | null
  fkFdRatio: number | null
  fkDiff: number | null
  hs: number | null
  kMax: number
  k: number
  d: number
  a: number
}

export interface StatsFilaMarcadorVlr {
  rating: number
  kdDiff: number
  fkDiff: number | null
}

/**
 * Calcula un Rating estilo VLR.gg (centrado en ~1.00) a partir de ACS, KPR, APR, DPR,
 * KAST% y diferencial de primeros duelos (FK - FD). Si falta ACS/KAST/FD (partidas manuales
 * o antiguas), degrada suavemente sin producir NaN.
 */
export function calcularRatingVlr(p: {
  acs: number | null
  kpr: number
  apr: number
  dpr: number
  kast: number | null
  fk?: number | null
  fd?: number | null
  rondas: number
}): number {
  const rondas = Math.max(1, p.rondas)
  const acsUsado = p.acs ?? Math.round(p.kpr * 260 + p.apr * 35)
  let r = 0.58 + 0.0019 * acsUsado + 0.34 * p.kpr + 0.14 * p.apr - 0.36 * p.dpr
  if (p.kast != null) {
    r += 0.0042 * (p.kast - 70)
  }
  if (p.fk != null && p.fd != null) {
    r += ((p.fk - p.fd) / rondas) * 0.65
  }
  return Math.round(Math.max(0.15, Math.min(2.5, r)) * 100) / 100
}

/** Métricas derivadas estilo VLR.gg para una fila individual del marcador 5v5. */
export function statsMarcadorVlr(j: JugadorImportable, rondas: number): StatsFilaMarcadorVlr {
  const r = Math.max(1, rondas)
  const rating = calcularRatingVlr({
    acs: j.acs,
    kpr: j.k / r,
    apr: j.a / r,
    dpr: j.d / r,
    kast: j.kast ?? null,
    fk: j.fk,
    fd: j.fd ?? null,
    rondas: r,
  })
  return {
    rating,
    kdDiff: j.k - j.d,
    fkDiff: j.fd != null ? j.fk - j.fd : null,
  }
}

/**
 * Construye la tabla agregada de rendimiento por jugador al estilo VLR.gg
 * (Agentes con %, Mapas, R, ACS, K:D, KAST, ADR, KPR, APR, FK:FD, HS%, KMAX, K, D, A).
 */
export function calcularTablaVlr(db: DB, partidas: Partida[]): FilaVlrJugador[] {
  const filas: FilaVlrJugador[] = []

  for (const perfil of db.perfiles) {
    const riotNorm = perfil.riot_id.trim() ? normalizarRiotId(perfil.riot_id) : ''
    let mapas = 0
    let rondas = 0
    let k = 0
    let d = 0
    let a = 0
    let kMax = 0
    let fkTotal = 0
    let fdTotal = 0
    let tieneFk = false
    let tieneFd = false

    const acsLista: number[] = []
    const hsLista: number[] = []
    const adrLista: number[] = []
    const kastLista: number[] = []
    const agentesCuenta = new Map<string, number>()

    for (const p of partidas) {
      const rondasP = Math.max(1, p.resumen?.rondas ?? p.favor + p.contra)
      const enResumen = p.resumen?.jugadores?.find(
        (x) =>
          x.mismo_equipo &&
          (x.perfil_id === perfil.id || (riotNorm && !x.perfil_id && normalizarRiotId(x.riot_id) === riotNorm)),
      )
      const statManual = db.partida_stats.find((s) => s.partida_id === p.id && s.perfil_id === perfil.id)

      if (!enResumen && !statManual) continue

      mapas++
      rondas += rondasP

      const kP = enResumen ? enResumen.k : statManual!.k
      const dP = enResumen ? enResumen.d : statManual!.d
      const aP = enResumen ? enResumen.a : statManual!.a
      const ag = enResumen?.agente || statManual?.agente || null

      k += kP
      d += dP
      a += aP
      if (kP > kMax) kMax = kP
      if (ag) agentesCuenta.set(ag, (agentesCuenta.get(ag) ?? 0) + 1)

      if (enResumen) {
        if (enResumen.acs != null) acsLista.push(enResumen.acs)
        if (enResumen.hs_pct != null) hsLista.push(enResumen.hs_pct)
        if (enResumen.adr != null) adrLista.push(enResumen.adr)
        if (enResumen.kast != null) kastLista.push(enResumen.kast)
        fkTotal += enResumen.fk
        tieneFk = true
        if (enResumen.fd != null) {
          fdTotal += enResumen.fd
          tieneFd = true
        }
      }
    }

    if (mapas === 0) continue

    const acs = media(acsLista)
    const hs = media(hsLista)
    const adr = media(adrLista)
    const kast = media(kastLista)
    const kpr = k / Math.max(1, rondas)
    const apr = a / Math.max(1, rondas)
    const dpr = d / Math.max(1, rondas)
    const fk = tieneFk ? fkTotal : null
    const fd = tieneFd ? fdTotal : null
    const fkFdRatio = fk != null && fd != null ? Math.round((fk / Math.max(1, fd)) * 100) / 100 : null
    const fkDiff = fk != null && fd != null ? fk - fd : null

    const rating = calcularRatingVlr({ acs, kpr, apr, dpr, kast, fk, fd, rondas })

    const agentesTop: AgentePickVlr[] = [...agentesCuenta.entries()]
      .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
      .slice(0, 3)
      .map(([agente, n]) => ({
        agente,
        mapas: n,
        pct: Math.round((n * 100) / mapas),
      }))

    filas.push({
      perfil,
      agentesTop,
      mapas,
      rondas,
      rating,
      acs,
      kd: k / Math.max(1, d),
      kdDiff: k - d,
      kast,
      adr,
      kpr,
      apr,
      fk,
      fd,
      fkFdRatio,
      fkDiff,
      hs,
      kMax,
      k,
      d,
      a,
    })
  }

  return filas.sort((x, y) => y.rating - x.rating || y.kd - x.kd)
}
