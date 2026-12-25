import type { DB, Partida, Perfil } from '../types'
import { balance, estadisticas } from './calculos'
import { clasificarPartida } from './importarPartidas'
import { diaMadrid } from './semanaAim'
import { falloRepetidoEnScrims } from './stratbook'
import { hoy, num, sumaDias } from './util'

export interface InformeSemanal {
  dias: number
  desde: string
  hasta: string
  partidasEquipo: Partida[]
  partidasSolo: Partida[]
  balanceEquipo: ReturnType<typeof balance>
  balanceGlobal: ReturnType<typeof balance>
  mejorMapa: { nombre: string; winrate: number; jugadas: number; ganadas: number } | null
  mvp: { perfil: Perfil; kd: number; acs: number | null; partidas: number } | null
  liderAim: { perfil: Perfil; puntos: number } | null
  masConstante: { perfil: Perfil; sesiones: number } | null
  objetivosSuperados: number
  focoScrim: { fallo: string; seguidos: number } | null
}

/** Calcula el resumen real del equipo para los últimos `dias` (7 o 30). */
export function generarInformeSemanal(db: DB, dias = 7): InformeSemanal {
  const hasta = hoy()
  const desde = sumaDias(hasta, -(dias - 1))

  const statsCount = new Map<string, number>()
  for (const s of db.partida_stats) {
    statsCount.set(s.partida_id, (statsCount.get(s.partida_id) ?? 0) + 1)
  }

  const enRango = db.partidas.filter((p) => p.fecha >= desde && p.fecha <= hasta)
  const partidasEquipo = enRango.filter((p) => clasificarPartida(p, statsCount.get(p.id) ?? 0) === 'equipo')
  const partidasSolo = enRango.filter((p) => clasificarPartida(p, statsCount.get(p.id) ?? 0) === 'solo')

  const baseStats = partidasEquipo.length ? partidasEquipo : enRango
  const est = estadisticas(db, baseStats)

  const mejorMapa = est.mapas[0]
    ? {
        nombre: est.mapas[0].mapa.nombre,
        winrate: est.mapas[0].winrate,
        jugadas: est.mapas[0].jugadas,
        ganadas: est.mapas[0].ganadas,
      }
    : null

  // MVP: prioriza ACS medio si existe, si no K/D (preferencia a quien jugó al menos 2 partidas si hay varios).
  const candidatos = est.jugadores.filter((j) => j.partidas >= 2)
  const poolMvp = candidatos.length ? candidatos : est.jugadores
  const mvpBruto = [...poolMvp].sort((a, b) => (b.acs ?? 0) - (a.acs ?? 0) || b.kd - a.kd)[0]
  const mvp = mvpBruto
    ? { perfil: mvpBruto.perfil, kd: mvpBruto.kd, acs: mvpBruto.acs, partidas: mvpBruto.partidas }
    : null

  // Líder de Aim de la semana en curso.
  const topAim = [...db.aim_semana].sort((a, b) => b.puntos - a.puntos || b.precision - a.precision)[0]
  const perfilAim = topAim ? db.perfiles.find((p) => p.id === topAim.perfil_id) : undefined
  const liderAim = topAim && perfilAim ? { perfil: perfilAim, puntos: topAim.puntos } : null

  // Constancia entrenando en el periodo (sesiones de rutinas + días distintos de aim/rutina).
  const actividad = new Map<string, number>()
  for (const s of db.sesiones_rutina) {
    if (s.fecha >= desde && s.fecha <= hasta) {
      actividad.set(s.perfil_id, (actividad.get(s.perfil_id) ?? 0) + 1)
    }
  }
  for (const d of db.dias_aim) {
    if (d.dia >= desde && d.dia <= hasta) {
      actividad.set(d.perfil_id, (actividad.get(d.perfil_id) ?? 0) + 1)
    }
  }
  for (const d of db.dias_bots ?? []) {
    if (d.dia >= desde && d.dia <= hasta) {
      actividad.set(d.perfil_id, (actividad.get(d.perfil_id) ?? 0) + 1)
    }
  }
  const topConst = [...actividad.entries()].sort((a, b) => b[1] - a[1])[0]
  const perfilConst = topConst ? db.perfiles.find((p) => p.id === topConst[0]) : undefined
  const masConstante = topConst && perfilConst ? { perfil: perfilConst, sesiones: topConst[1] } : null

  const objetivosSuperados = db.objetivos.filter((o) => {
    if (o.estado !== 'Completado') return false
    const dia = diaMadrid(new Date(o.creado))
    return dia >= desde && dia <= hasta
  }).length

  const focoScrim = falloRepetidoEnScrims(db.partidas)

  return {
    dias,
    desde,
    hasta,
    partidasEquipo,
    partidasSolo,
    balanceEquipo: balance(partidasEquipo),
    balanceGlobal: balance(enRango),
    mejorMapa,
    mvp,
    liderAim,
    masConstante,
    objetivosSuperados,
    focoScrim,
  }
}

/** Formatea el informe en Markdown limpio listo para pegar en un canal de Discord. */
export function informeADiscord(inf: InformeSemanal): string {
  const titulo = inf.dias === 7 ? 'INFORME SEMANAL · EL MELO (EM)' : `INFORME ÚLTIMOS ${inf.dias} DÍAS · EL MELO (EM)`
  const lineas = [`**${titulo}**`, '']

  if (inf.balanceEquipo.jugadas > 0) {
    const b = inf.balanceEquipo
    lineas.push(`🏆 **Equipo:** ${b.ganadas}V / ${b.jugadas - b.ganadas}D (${num(b.winrate, 0)}% WR en ${b.jugadas} part.)`)
  } else if (inf.balanceGlobal.jugadas > 0) {
    const b = inf.balanceGlobal
    lineas.push(`🎮 **Partidas:** ${b.ganadas}V / ${b.jugadas - b.ganadas}D (${num(b.winrate, 0)}% WR)`)
  } else {
    lineas.push('🎮 **Partidas:** sin partidas registradas en este periodo.')
  }

  if (inf.partidasSolo.length > 0) {
    const bs = balance(inf.partidasSolo)
    lineas.push(`👤 **Solo / Dúo / Trío:** ${bs.ganadas}V / ${bs.jugadas - bs.ganadas}D (${num(bs.winrate, 0)}% WR)`)
  }
  if (inf.mejorMapa) {
    lineas.push(`🗺️ **Mejor mapa:** ${inf.mejorMapa.nombre} — ${num(inf.mejorMapa.winrate, 0)}% (${inf.mejorMapa.ganadas}/${inf.mejorMapa.jugadas})`)
  }
  if (inf.mvp) {
    const extra = inf.mvp.acs !== null ? `${num(inf.mvp.acs, 0)} ACS · ` : ''
    lineas.push(`🔥 **MVP:** ${inf.mvp.perfil.nombre} (${extra}${num(inf.mvp.kd, 2)} K/D en ${inf.mvp.partidas} part.)`)
  }
  if (inf.liderAim) {
    lineas.push(`🎯 **Líder Aim semanal:** ${inf.liderAim.perfil.nombre} (${num(inf.liderAim.puntos, 0)} pts)`)
  }
  if (inf.masConstante) {
    lineas.push(`💪 **Más constante entrenando:** ${inf.masConstante.perfil.nombre} (${inf.masConstante.sesiones} bloques)`)
  }
  if (inf.objetivosSuperados > 0) {
    lineas.push(`✅ **Objetivos superados:** ${inf.objetivosSuperados}`)
  }
  if (inf.focoScrim) {
    lineas.push('', `⚠️ **Foco próxima semana:** trabajar **${inf.focoScrim.fallo}** (repetido en ${inf.focoScrim.seguidos} scrims seguidos).`)
  }

  return lineas.join('\n')
}
