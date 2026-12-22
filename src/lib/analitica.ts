import type { DB, Evento, Mapa, Objetivo } from '../types'
import { proximos } from './calculos'
import { cumpleRegistro } from './objetivos'
import { lunesDe, sumaDias } from './util'

export interface CeldaCalor {
  fecha: string
  actividad: number
  nivel: 0 | 1 | 2 | 3
}

export interface EjeRendimiento {
  nombre: string
  valor: number // 0..100
  detalle: string
}

export interface CorrelacionCalentamiento {
  partidasCaliente: number
  winrateCaliente: number | null
  partidasFrio: number
  winrateFrio: number | null
  objetivosCalientePct: number | null
  objetivosFrioPct: number | null
}

export interface PreparacionScrim {
  evento: Evento
  mapa: Mapa | null
  tacticasTotales: number
  tacticasPendientes: number
  objetivosScrim: Objetivo[]
}

/** Mapa de calor de actividad diaria de las últimas `semanas` semanas (estilo GitHub). */
export function mapaCalorEntreno(db: DB, perfilId: string, hoyIso: string, semanas = 10): CeldaCalor[] {
  const cuenta = new Map<string, number>()
  const sumar = (fecha: string, peso: number) => cuenta.set(fecha, (cuenta.get(fecha) ?? 0) + peso)

  for (const s of db.sesiones_rutina) if (s.perfil_id === perfilId) sumar(s.fecha, Math.max(1, Math.round((s.minutos ?? 10) / 10)))
  for (const a of db.puntuaciones_aim) if (a.perfil_id === perfilId) sumar(a.creado.slice(0, 10), 1)
  for (const r of db.registros_objetivo) if (r.perfil_id === perfilId) sumar(r.fecha, 1)

  const lunesActual = lunesDe(hoyIso)
  const inicio = sumaDias(lunesActual, -(semanas - 1) * 7)
  const celdas: CeldaCalor[] = []
  for (let i = 0; i < semanas * 7; i++) {
    const fecha = sumaDias(inicio, i)
    const actividad = cuenta.get(fecha) ?? 0
    const nivel: 0 | 1 | 2 | 3 = actividad === 0 ? 0 : actividad === 1 ? 1 : actividad <= 3 ? 2 : 3
    celdas.push({ fecha, actividad, nivel })
  }
  return celdas
}

/** 4 ejes normalizados (0..100) para el radar personal del jugador. */
export function ejesRendimiento(db: DB, perfilId: string, hoyIso: string): EjeRendimiento[] {
  // 1. Aim (mejor marca en Aimlabs local o rutinas medibles)
  const mejorAim = db.puntuaciones_aim.filter((a) => a.perfil_id === perfilId).reduce((m, a) => Math.max(m, a.puntos), 0)
  const sesionesAim = db.sesiones_rutina.filter((s) => s.perfil_id === perfilId).length
  const valAim = Math.min(100, Math.round(mejorAim ? (mejorAim / 13000) * 100 : Math.min(70, sesionesAim * 15)))

  // 2. Objetivos (% de registros cumplidos + objetivos superados)
  const misRegs = db.registros_objetivo.filter((r) => r.perfil_id === perfilId)
  let okRegs = 0
  for (const r of misRegs) {
    const obj = db.objetivos.find((o) => o.id === r.objetivo_id)
    if (obj && cumpleRegistro(r.valor, obj.valor_meta, obj.direccion)) okRegs++
  }
  const valObj = misRegs.length ? Math.round((okRegs / misRegs.length) * 100) : 0

  // 3. Táctica (% de tácticas del equipo dominadas)
  const totalTacticas = db.tacticas.length
  const misTacticas = db.dominadas.filter((d) => d.perfil_id === perfilId).length
  const valTactica = totalTacticas ? Math.round((misTacticas / totalTacticas) * 100) : 0

  // 4. Constancia (días activos en los últimos 14 días, 7+ días = 100%)
  const hace14 = sumaDias(hoyIso, -13)
  const diasActivos = new Set<string>()
  for (const s of db.sesiones_rutina) if (s.perfil_id === perfilId && s.fecha >= hace14) diasActivos.add(s.fecha)
  for (const a of db.puntuaciones_aim) if (a.perfil_id === perfilId && a.creado.slice(0, 10) >= hace14) diasActivos.add(a.creado.slice(0, 10))
  const valConstancia = Math.min(100, Math.round((diasActivos.size / 7) * 100))

  return [
    { nombre: 'Aim', valor: valAim, detalle: mejorAim ? `${mejorAim.toLocaleString('es-ES')} pts` : `${sesionesAim} sesiones` },
    { nombre: 'Objetivos', valor: valObj, detalle: misRegs.length ? `${okRegs}/${misRegs.length} cumplidos` : 'Sin datos' },
    { nombre: 'Táctica', valor: valTactica, detalle: `${misTacticas}/${totalTacticas} dominadas` },
    { nombre: 'Constancia', valor: valConstancia, detalle: `${diasActivos.size} días / 2 sem` },
  ]
}

/** Compara winrate y objetivos cumplidos los días que calentó vs. los días en frío. */
export function correlacionCalentarVsRendir(db: DB, perfilId: string): CorrelacionCalentamiento {
  const diasCalentados = new Set<string>()
  for (const s of db.sesiones_rutina) if (s.perfil_id === perfilId) diasCalentados.add(s.fecha)
  for (const a of db.puntuaciones_aim) if (a.perfil_id === perfilId) diasCalentados.add(a.creado.slice(0, 10))

  const misPartidasIds = new Set(db.partida_stats.filter((s) => s.perfil_id === perfilId).map((s) => s.partida_id))
  let calGan = 0, calTot = 0, frioGan = 0, frioTot = 0
  for (const p of db.partidas) {
    if (!misPartidasIds.has(p.id)) continue
    const gano = p.favor > p.contra
    if (diasCalentados.has(p.fecha)) { calTot++; if (gano) calGan++ }
    else { frioTot++; if (gano) frioGan++ }
  }

  let objCalOk = 0, objCalTot = 0, objFrioOk = 0, objFrioTot = 0
  for (const r of db.registros_objetivo) {
    if (r.perfil_id !== perfilId) continue
    const obj = db.objetivos.find((o) => o.id === r.objetivo_id)
    if (!obj) continue
    const ok = cumpleRegistro(r.valor, obj.valor_meta, obj.direccion)
    if (diasCalentados.has(r.fecha)) { objCalTot++; if (ok) objCalOk++ }
    else { objFrioTot++; if (ok) objFrioOk++ }
  }

  return {
    partidasCaliente: calTot,
    winrateCaliente: calTot ? Math.round((calGan / calTot) * 100) : null,
    partidasFrio: frioTot,
    winrateFrio: frioTot ? Math.round((frioGan / frioTot) * 100) : null,
    objetivosCalientePct: objCalTot ? Math.round((objCalOk / objCalTot) * 100) : null,
    objetivosFrioPct: objFrioTot ? Math.round((objFrioOk / objFrioTot) * 100) : null,
  }
}

/** Detecta el próximo Scrim del calendario y resume tácticas pendientes + objetivos de Scrim. */
export function preparadorProximoScrim(db: DB, perfilId: string): PreparacionScrim | null {
  const proximoScrim = proximos(db.eventos).find((e) => e.tipo === 'Scrim')
  if (!proximoScrim) return null

  const mapa = proximoScrim.mapa_id ? db.mapas.find((m) => m.id === proximoScrim.mapa_id) ?? null : null
  const tacticasMapa = mapa ? db.tacticas.filter((t) => t.mapa_id === mapa.id) : []
  const dominadasIds = new Set(db.dominadas.filter((d) => d.perfil_id === perfilId).map((d) => d.tactica_id))
  const tacticasPendientes = tacticasMapa.filter((t) => !dominadasIds.has(t.id)).length
  const objetivosScrim = db.objetivos.filter(
    (o) => o.perfil_id === perfilId && o.estado === 'Activo' && (o.ambito === 'Scrim' || o.ambito === 'Ambos'),
  )

  return {
    evento: proximoScrim,
    mapa,
    tacticasTotales: tacticasMapa.length,
    tacticasPendientes,
    objetivosScrim,
  }
}
