import type { DB, Duelo, MarcoPerfil, Perfil } from '../types'
import { cumpleRegistro } from './objetivos'
import { rankingConstanciaSemanal, resumenSemanalJugador } from './rutinasEntreno'
import { lunesDe, sumaDias } from './util'

export type TonoTitulo = 'oro' | 'rojo' | 'verde' | 'cian' | 'morado' | 'hueso'

export interface DefinicionTitulo {
  id: string
  texto: string
  tono: TonoTitulo
  semanal?: boolean
  requisito: string
}

export interface DefinicionMarco {
  id: MarcoPerfil
  nombre: string
  requisito: string
}

export interface DefinicionChapa {
  id: string
  nombre: string
  requisito: string
}

export interface CoronaSemanal {
  id: 'aim' | 'constancia' | 'objetivos' | 'mvp'
  nombre: string
  descripcion: string
  ganador: Perfil | null
  dato: string
}

export interface RetoCooperativo {
  titulo: string
  actual: number
  meta: number
  porcentaje: number
  completado: boolean
}

export interface Desbloqueos {
  titulos: ReadonlySet<string>
  marcos: ReadonlySet<MarcoPerfil>
  chapas: ReadonlySet<string>
  fondoDesbloqueado: boolean
  coronas: CoronaSemanal['id'][]
}

export const TITULOS_CATALOGO: readonly DefinicionTitulo[] = [
  { id: 'campeon-semana', texto: 'CAMPEÓN DE LA SEMANA', tono: 'oro', semanal: true, requisito: 'Lidera cualquiera de las 4 coronas esta semana' },
  { id: 'rey-aim', texto: 'REY DEL AIM', tono: 'rojo', semanal: true, requisito: 'Lidera el ranking semanal de Aim' },
  { id: 'currela', texto: 'EL CURRELA', tono: 'verde', semanal: true, requisito: 'Más sesiones de rutina esta semana' },
  { id: 'cirujano', texto: 'CIRUJANO', tono: 'cian', semanal: true, requisito: 'Mejor % de objetivos cumplidos esta semana' },
  { id: 'mvp-semana', texto: 'MVP SEMANAL', tono: 'oro', semanal: true, requisito: 'Mejor K/D en partidas esta semana' },
  { id: 'primer-paso', texto: 'EN CALENTAMIENTO', tono: 'hueso', requisito: 'Registra tu primera rutina u objetivo' },
  { id: 'racha-5', texto: 'IMPARABLE · RACHA', tono: 'verde', requisito: 'Entrena 3 o más días seguidos' },
  { id: 'subiendo-liston', texto: 'SUBIENDO EL LISTÓN', tono: 'rojo', requisito: 'Supera 2 o más objetivos' },
  { id: 'maestro-tactico', texto: 'MAESTRO TÁCTICO', tono: 'cian', requisito: 'Domina 3 o más tácticas del equipo' },
  { id: 'duelista-1v1', texto: 'REY DEL 1V1', tono: 'rojo', requisito: 'Gana al menos un duelo 1v1' },
  { id: 'nocturno', texto: 'NOCTURNO', tono: 'morado', requisito: 'Registra una sesión pasada la medianoche' },
  { id: 'veterano', texto: 'VETERANO ER MELO', tono: 'oro', requisito: 'Juega 5 o más partidas con el equipo' },
]

export const MARCOS_CATALOGO: readonly DefinicionMarco[] = [
  { id: 'ninguno', nombre: 'Sin marco', requisito: 'Disponible siempre' },
  { id: 'verde', nombre: 'Pulso Esmeralda', requisito: 'Registra 3+ sesiones o racha de 3 días' },
  { id: 'diamante', nombre: 'Táctico Cian', requisito: 'Domina 3+ tácticas del equipo' },
  { id: 'rojo', nombre: 'Carmesí Valorant', requisito: 'Supera un objetivo o gana un duelo 1v1' },
  { id: 'oro', nombre: 'Corona Dorada', requisito: 'Lidera una corona semanal activa' },
]

export const CHAPAS_CATALOGO: readonly DefinicionChapa[] = [
  { id: 'corona', nombre: 'Corona Semanal', requisito: 'Lidera cualquier corona de la semana' },
  { id: 'mira', nombre: 'Puntería Letal', requisito: 'Lidera el Aim o registra 10.000+ pts' },
  { id: 'llama', nombre: 'Sin Frenar', requisito: 'Racha de 3+ días o 3+ sesiones' },
  { id: 'diana', nombre: 'Cumplidor', requisito: 'Supera al menos 1 objetivo' },
  { id: 'tactica', nombre: 'Cerebro IGL', requisito: 'Domina 3+ tácticas del equipo' },
  { id: 'espadas', nombre: 'Duelista 1v1', requisito: 'Gana al menos 1 duelo 1v1' },
  { id: 'estrella', nombre: 'MVP de Equipo', requisito: 'Juega 3+ partidas con K/D ≥ 1,00' },
  { id: 'escudo', nombre: 'Escudero', requisito: 'Propón un objetivo a un compañero' },
]

export function ganadorDuelo(d: Duelo): 'retador' | 'rival' | 'empate' | null {
  if (d.valor_retador === null || d.valor_rival === null) return null
  if (d.valor_retador === d.valor_rival) return 'empate'
  const ganaRetador = d.direccion === 'mayor' ? d.valor_retador > d.valor_rival : d.valor_retador < d.valor_rival
  return ganaRetador ? 'retador' : 'rival'
}

/** Calcula las 4 coronas semanales de forma automática (de lunes a domingo). */
export function campeonesDeSemana(db: DB, hoyIso: string): CoronaSemanal[] {
  const lunes = lunesDe(hoyIso)
  const perfilDe = (id: string) => db.perfiles.find((p) => p.id === id) ?? null

  // 1. Rey del Aim (puntuaciones de esta semana; si no hay aún, líder general)
  const aimSemana = db.puntuaciones_aim.filter((a) => a.creado.slice(0, 10) >= lunes)
  const fuenteAim = aimSemana.length ? aimSemana : db.puntuaciones_aim
  const mejorAim = [...fuenteAim].sort((a, b) => b.puntos - a.puntos || b.precision - a.precision)[0]

  // 2. El Currela (constancia en rutinas esta semana)
  const mejorConstancia = rankingConstanciaSemanal(db.sesiones_rutina, db.perfiles, hoyIso)[0]

  // 3. Cirujano (objetivos cumplidos esta semana)
  const regsSemana = db.registros_objetivo.filter((r) => r.fecha >= lunes && r.fecha <= hoyIso)
  const porJugadorObj = new Map<string, { ok: number; total: number }>()
  for (const r of regsSemana) {
    const obj = db.objetivos.find((o) => o.id === r.objetivo_id)
    if (!obj) continue
    const cumple = cumpleRegistro(r.valor, obj.valor_meta, obj.direccion)
    const cur = porJugadorObj.get(r.perfil_id) ?? { ok: 0, total: 0 }
    cur.total++
    if (cumple) cur.ok++
    porJugadorObj.set(r.perfil_id, cur)
  }
  const mejorObj = [...porJugadorObj.entries()]
    .map(([id, c]) => ({ id, ok: c.ok, total: c.total, pct: Math.round((c.ok / c.total) * 100) }))
    .sort((a, b) => b.pct - a.pct || b.ok - a.ok)[0]

  // 4. MVP de Partidas (K/D de esta semana; si no hubo esta semana, últimos 14 días)
  const hace14 = sumaDias(hoyIso, -14)
  const partidasRec = db.partidas.filter((p) => p.fecha >= lunes)
  const partidasFuente = partidasRec.length ? partidasRec : db.partidas.filter((p) => p.fecha >= hace14)
  const idsPartidas = new Set(partidasFuente.map((p) => p.id))
  const kdPorJugador = new Map<string, { k: number; d: number; n: number }>()
  for (const s of db.partida_stats) {
    if (!idsPartidas.has(s.partida_id)) continue
    const cur = kdPorJugador.get(s.perfil_id) ?? { k: 0, d: 0, n: 0 }
    cur.k += s.k
    cur.d += s.d
    cur.n++
    kdPorJugador.set(s.perfil_id, cur)
  }
  const mejorMvp = [...kdPorJugador.entries()]
    .map(([id, c]) => ({ id, kd: c.d ? c.k / c.d : c.k, n: c.n }))
    .sort((a, b) => b.kd - a.kd || b.n - a.n)[0]

  return [
    {
      id: 'aim',
      nombre: 'Rey del Aim',
      descripcion: aimSemana.length ? 'Mejor marca de Aim esta semana' : 'Mejor marca actual del equipo',
      ganador: mejorAim ? perfilDe(mejorAim.perfil_id) : null,
      dato: mejorAim ? `${mejorAim.puntos.toLocaleString('es-ES')} pts (${mejorAim.modo})` : 'Sin marcas',
    },
    {
      id: 'constancia',
      nombre: 'El Currela',
      descripcion: 'Más sesiones de rutina esta semana',
      ganador: mejorConstancia?.perfil ?? null,
      dato: mejorConstancia ? `${mejorConstancia.sesiones} ${mejorConstancia.sesiones === 1 ? 'sesión' : 'sesiones'} · ${mejorConstancia.minutos} min` : 'Sin sesiones',
    },
    {
      id: 'objetivos',
      nombre: 'Cirujano',
      descripcion: 'Mayor % de objetivos cumplidos',
      ganador: mejorObj ? perfilDe(mejorObj.id) : null,
      dato: mejorObj ? `${mejorObj.pct} % (${mejorObj.ok}/${mejorObj.total})` : 'Sin datos',
    },
    {
      id: 'mvp',
      nombre: 'MVP de Partidas',
      descripcion: partidasRec.length ? 'Mejor K/D esta semana' : 'Mejor K/D últimos 14 días',
      ganador: mejorMvp ? perfilDe(mejorMvp.id) : null,
      dato: mejorMvp ? `${mejorMvp.kd.toFixed(2).replace('.', ',')} K/D` : 'Sin partidas',
    },
  ]
}

export function retoCooperativoSemanal(db: DB, hoyIso: string): RetoCooperativo {
  const lunes = lunesDe(hoyIso)
  const sesionesSemana = db.sesiones_rutina.filter((s) => s.fecha >= lunes && s.fecha <= hoyIso).length
  const meta = Math.max(10, Math.min(25, db.perfiles.length * 3))
  return {
    titulo: `Meta conjunta de la semana: ${meta} sesiones entre todo el equipo`,
    actual: sesionesSemana,
    meta,
    porcentaje: Math.min(100, Math.round((sesionesSemana / meta) * 100)),
    completado: sesionesSemana >= meta,
  }
}

/** Calcula qué títulos, marcos, chapas y fondo tiene desbloqueados un jugador. */
export function desbloqueosDePerfil(db: DB, perfil: Perfil, hoyIso: string): Desbloqueos {
  const coronasLista = campeonesDeSemana(db, hoyIso)
  const coronas = coronasLista.filter((c) => c.ganador?.id === perfil.id).map((c) => c.id)

  const misSesiones = db.sesiones_rutina.filter((s) => s.perfil_id === perfil.id)
  const resumen = resumenSemanalJugador(db.sesiones_rutina, perfil.id, hoyIso)
  const misObjSuperados = db.objetivos.filter((o) => o.perfil_id === perfil.id && o.estado === 'Completado').length
  const misObjTotales = db.objetivos.filter((o) => o.perfil_id === perfil.id).length
  const propusoOtro = db.objetivos.some((o) => o.propuesto_por === perfil.id && o.perfil_id !== perfil.id)
  const misTacticas = db.dominadas.filter((d) => d.perfil_id === perfil.id).length
  const misStats = db.partida_stats.filter((s) => s.perfil_id === perfil.id)
  const kTotal = misStats.reduce((a, s) => a + s.k, 0)
  const dTotal = misStats.reduce((a, s) => a + s.d, 0)
  const kdGlobal = dTotal ? kTotal / dTotal : kTotal
  const mejorAim = db.puntuaciones_aim.filter((a) => a.perfil_id === perfil.id).reduce((m, a) => Math.max(m, a.puntos), 0)

  const duelosGanados = db.duelos.filter((d) => {
    if (d.estado !== 'Cerrado') return false
    const g = ganadorDuelo(d)
    return (g === 'retador' && d.retador_id === perfil.id) || (g === 'rival' && d.rival_id === perfil.id)
  }).length

  const tieneNocturno = misSesiones.some((s) => {
    const h = new Date(s.creado).getHours()
    return h >= 0 && h < 5
  })

  const titulos = new Set<string>()
  if (coronas.length > 0) titulos.add('campeon-semana')
  if (coronas.includes('aim')) titulos.add('rey-aim')
  if (coronas.includes('constancia')) titulos.add('currela')
  if (coronas.includes('objetivos')) titulos.add('cirujano')
  if (coronas.includes('mvp')) titulos.add('mvp-semana')
  if (misSesiones.length > 0 || misObjTotales > 0) titulos.add('primer-paso')
  if (resumen.rachaDias >= 3) titulos.add('racha-5')
  if (misObjSuperados >= 2) titulos.add('subiendo-liston')
  if (misTacticas >= 3) titulos.add('maestro-tactico')
  if (duelosGanados >= 1) titulos.add('duelista-1v1')
  if (tieneNocturno) titulos.add('nocturno')
  if (misStats.length >= 5) titulos.add('veterano')

  const marcos = new Set<MarcoPerfil>(['ninguno'])
  if (misSesiones.length >= 3 || resumen.rachaDias >= 3) marcos.add('verde')
  if (misTacticas >= 3) marcos.add('diamante')
  if (misObjSuperados >= 1 || duelosGanados >= 1) marcos.add('rojo')
  if (coronas.length > 0) marcos.add('oro')

  const chapas = new Set<string>()
  if (coronas.length > 0) chapas.add('corona')
  if (coronas.includes('aim') || mejorAim >= 10000) chapas.add('mira')
  if (resumen.rachaDias >= 3 || misSesiones.length >= 3) chapas.add('llama')
  if (misObjSuperados >= 1) chapas.add('diana')
  if (misTacticas >= 3) chapas.add('tactica')
  if (duelosGanados >= 1) chapas.add('espadas')
  if (misStats.length >= 3 && kdGlobal >= 1) chapas.add('estrella')
  if (propusoOtro) chapas.add('escudo')

  const fondoDesbloqueado = misSesiones.length >= 1 || misObjTotales >= 1 || misStats.length >= 1

  return { titulos, marcos, chapas, fondoDesbloqueado, coronas }
}
