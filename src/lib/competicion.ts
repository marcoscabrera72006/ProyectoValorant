import { NIVELES } from '../data/niveles'
import type { DB, MarcoPerfil, Perfil } from '../types'
import { cumpleRegistro } from './objetivos'
import { progresoDe } from './progreso'
import { rankingConstanciaSemanal } from './rutinasEntreno'
import { lunesDe, sumaDias } from './util'

export type TonoTitulo = 'oro' | 'rojo' | 'verde' | 'cian' | 'morado' | 'hueso'

export interface DefinicionTitulo {
  id: string
  texto: string
  tono: TonoTitulo
  /** `true` = recompensa semanal temporal; `false`/undefined = permanente por Rango de Entreno. */
  semanal?: boolean
  /** Índice mínimo en `NIVELES` (0..7) cuando es permanente. */
  nivelMin?: number
  requisito: string
}

export interface DefinicionMarco {
  id: MarcoPerfil
  nombre: string
  semanal?: boolean
  nivelMin?: number
  requisito: string
}

export interface DefinicionChapa {
  id: string
  nombre: string
  semanal?: boolean
  nivelMin?: number
  requisito: string
}

export interface CoronaSemanal {
  id: 'aim' | 'constancia' | 'objetivos' | 'mvp'
  nombre: string
  descripcion: string
  ganador: Perfil | null
  dato: string
}

export interface Desbloqueos {
  nivelIndice: number
  nivelNombre: string
  titulos: ReadonlySet<string>
  marcos: ReadonlySet<MarcoPerfil>
  chapas: ReadonlySet<string>
  fondoDesbloqueado: boolean
  coronas: CoronaSemanal['id'][]
}

const nombreNivel = (i: number) => NIVELES[i]?.nombre ?? ''

/**
 * Títulos estilo Rocket League:
 * - Permanentes: se desbloquean automáticamente al subir de Rango de Entreno.
 * - Semanales: recompensas temporales por liderar una corona esta semana.
 */
export const TITULOS_CATALOGO: readonly DefinicionTitulo[] = [
  // Permanentes (por Rango de Entreno)
  { id: 'primer-paso', texto: 'CAMARÓN EN MARCHA', tono: 'hueso', nivelMin: 1, requisito: `Rango: ${nombreNivel(1)}` },
  { id: 'pescaito', texto: 'CRUJIENTE POR FUERA', tono: 'verde', nivelMin: 2, requisito: `Rango: ${nombreNivel(2)}` },
  { id: 'liquindoi', texto: 'AL LIQUINDÓI', tono: 'cian', nivelMin: 3, requisito: `Rango: ${nombreNivel(3)}` },
  { id: 'caleta', texto: 'FIJO EN LA CALETA', tono: 'cian', nivelMin: 4, requisito: `Rango: ${nombreNivel(4)}` },
  { id: 'chirigotero', texto: 'CHIRIGOTERO DEL FALLA', tono: 'morado', nivelMin: 5, requisito: `Rango: ${nombreNivel(5)}` },
  { id: 'levante', texto: 'LEVANTE FUERZA 8', tono: 'rojo', nivelMin: 6, requisito: `Rango: ${nombreNivel(6)}` },
  { id: 'er-melo', texto: 'ER MELO EN PERSONA', tono: 'oro', nivelMin: 7, requisito: `Rango: ${nombreNivel(7)}` },

  // Semanales (recompensas temporales separadas)
  { id: 'campeon-semana', texto: 'CAMPEÓN DE LA SEMANA', tono: 'oro', semanal: true, requisito: 'Lidera cualquier corona semanal' },
  { id: 'rey-aim', texto: 'REY DEL AIM', tono: 'rojo', semanal: true, requisito: 'Corona semanal: Rey del Aim' },
  { id: 'currela', texto: 'EL CURRELA', tono: 'verde', semanal: true, requisito: 'Corona semanal: El Currela' },
  { id: 'cirujano', texto: 'CIRUJANO', tono: 'cian', semanal: true, requisito: 'Corona semanal: Cirujano' },
  { id: 'mvp-semana', texto: 'MVP SEMANAL', tono: 'oro', semanal: true, requisito: 'Corona semanal: MVP de Partidas' },
]

export const MARCOS_CATALOGO: readonly DefinicionMarco[] = [
  { id: 'ninguno', nombre: 'Sin marco', nivelMin: 0, requisito: 'Disponible desde el inicio' },
  { id: 'verde', nombre: 'Pulso Esmeralda', nivelMin: 2, requisito: `Rango: ${nombreNivel(2)}` },
  { id: 'diamante', nombre: 'Táctico Cian', nivelMin: 4, requisito: `Rango: ${nombreNivel(4)}` },
  { id: 'rojo', nombre: 'Carmesí Valorant', nivelMin: 6, requisito: `Rango: ${nombreNivel(6)}` },
  { id: 'oro', nombre: 'Corona Dorada', semanal: true, requisito: 'Recompensa semanal activa' },
]

export const CHAPAS_CATALOGO: readonly DefinicionChapa[] = [
  { id: 'llama', nombre: 'Sin Frenar', nivelMin: 1, requisito: `Rango: ${nombreNivel(1)}` },
  { id: 'mira', nombre: 'Puntería Letal', nivelMin: 2, requisito: `Rango: ${nombreNivel(2)}` },
  { id: 'diana', nombre: 'Cumplidor', nivelMin: 3, requisito: `Rango: ${nombreNivel(3)}` },
  { id: 'tactica', nombre: 'Cerebro IGL', nivelMin: 4, requisito: `Rango: ${nombreNivel(4)}` },
  { id: 'escudo', nombre: 'Escudero', nivelMin: 5, requisito: `Rango: ${nombreNivel(5)}` },
  { id: 'espadas', nombre: 'Duelista 1v1', nivelMin: 6, requisito: `Rango: ${nombreNivel(6)}` },
  { id: 'estrella', nombre: 'Leyenda Er Melo', nivelMin: 7, requisito: `Rango: ${nombreNivel(7)}` },
  { id: 'corona', nombre: 'Corona Semanal', semanal: true, requisito: 'Recompensa semanal activa' },
]

/** Calcula las 4 coronas semanales de forma automática (de lunes a domingo). */
export function campeonesDeSemana(db: DB, hoyIso: string): CoronaSemanal[] {
  const lunes = lunesDe(hoyIso)
  const perfilDe = (id: string) => db.perfiles.find((p) => p.id === id) ?? null

  const aimSemana = db.puntuaciones_aim.filter((a) => a.creado.slice(0, 10) >= lunes)
  const fuenteAim = aimSemana.length ? aimSemana : db.puntuaciones_aim
  const mejorAim = [...fuenteAim].sort((a, b) => b.puntos - a.puntos || b.precision - a.precision)[0]

  const mejorConstancia = rankingConstanciaSemanal(db.sesiones_rutina, db.perfiles, hoyIso)[0]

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

/**
 * Todo cosmético permanente se rige por el Rango de Entreno (`progresoDe`).
 * Las recompensas semanales van por separado según las coronas activas de esta semana.
 */
export function desbloqueosDePerfil(db: DB, perfil: Perfil, hoyIso: string): Desbloqueos {
  const prog = progresoDe(db, perfil.id)
  const coronasLista = campeonesDeSemana(db, hoyIso)
  const coronas = coronasLista.filter((c) => c.ganador?.id === perfil.id).map((c) => c.id)

  const titulos = new Set<string>()
  for (const t of TITULOS_CATALOGO) {
    if (!t.semanal && t.nivelMin !== undefined && prog.indice >= t.nivelMin) titulos.add(t.id)
  }
  if (coronas.length > 0) titulos.add('campeon-semana')
  if (coronas.includes('aim')) titulos.add('rey-aim')
  if (coronas.includes('constancia')) titulos.add('currela')
  if (coronas.includes('objetivos')) titulos.add('cirujano')
  if (coronas.includes('mvp')) titulos.add('mvp-semana')

  const marcos = new Set<MarcoPerfil>(['ninguno'])
  for (const m of MARCOS_CATALOGO) {
    if (!m.semanal && m.nivelMin !== undefined && prog.indice >= m.nivelMin) marcos.add(m.id)
  }
  if (coronas.length > 0) marcos.add('oro')

  const chapas = new Set<string>()
  for (const c of CHAPAS_CATALOGO) {
    if (!c.semanal && c.nivelMin !== undefined && prog.indice >= c.nivelMin) chapas.add(c.id)
  }
  if (coronas.length > 0) chapas.add('corona')

  return {
    nivelIndice: prog.indice,
    nivelNombre: prog.nivel.nombre,
    titulos,
    marcos,
    chapas,
    fondoDesbloqueado: prog.indice >= 1,
    coronas,
  }
}
