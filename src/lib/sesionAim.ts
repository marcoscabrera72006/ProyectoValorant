import { FLICKS, MERITOS, TRIGGER } from '../data/entreno'
import { XP } from '../data/niveles'
import type { DB, DiaBots, Perfil, SesionAim } from '../types'
import type { FinCampo } from './partidaAim'
import type { PartidaBots } from './entreno'
import { disparosValidos, hsDe, mediaDe, mejorDe, precisionDe } from './marcador'
import type { EleccionMirilla } from './mirillaActiva'
import { diaMadrid } from './semanaAim'

/**
 * Sesiones de Trigger y Flicks: lo que se guarda, los récords y la XP. Con Supabase, los días los cuenta la vista
 * `dias_bots` y las recientes salen de `sesiones_aim_recientes`: si cambias una regla, cámbiala en los dos sitios.
 */

/** Dos sesiones solo se comparan si son del mismo modo, dificultad y movimiento. */
type Comparable = Pick<SesionAim, 'modo' | 'dificultad' | 'movimiento'>
export const comparables = (a: Comparable, b: Comparable) => a.modo === b.modo && a.dificultad === b.dificultad && a.movimiento === b.movimiento

const compararSesiones = (a: SesionAim, b: SesionAim) => b.puntos - a.puntos || Date.parse(a.creado) - Date.parse(b.creado)

export type MeritoAim = 'precision' | 'hs' | 'tiempo'
/** Metas cumplidas. Sin un mínimo de disparos no hay ninguna: con dos tiros buenos no se demuestra nada. */
export function meritosDe(s: Pick<SesionAim, 'modo' | 'dificultad' | 'cabeza' | 'cuerpo' | 'fallos' | 'ms_medio' | 'duracion'>): MeritoAim[] {
  if (!daXP(s)) return []
  const meta = s.modo === 'Trigger' ? TRIGGER[s.dificultad].meta : FLICKS[s.dificultad].meta
  return [
    ...(precisionDe(s)! >= MERITOS.precision[s.modo] ? ['precision' as const] : []),
    ...((hsDe(s) ?? 0) >= MERITOS.hs ? ['hs' as const] : []),
    ...(s.ms_medio !== null && s.ms_medio <= meta ? ['tiempo' as const] : []),
  ]
}
/** Para sumar XP hay que haber entrenado de verdad: un minuto y unos cuantos disparos. */
export const daXP = (s: Pick<SesionAim, 'cabeza' | 'cuerpo' | 'fallos' | 'duracion'>) =>
  s.duracion >= MERITOS.segundos && disparosValidos(s) >= MERITOS.disparos

/** El mejor resultado anterior de ese jugador en lo mismo. Solo cuentan las sesiones completas. */
export function mejorSesion(sesiones: SesionAim[], perfilId: string, c: Comparable): SesionAim | null {
  return sesiones.filter((s) => s.perfil_id === perfilId && s.completa && comparables(s, c)).sort(compararSesiones)[0] ?? null
}

const decimas = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10)

/** La fila que se guarda. Todo sale del marcador de la partida. */
export function filaSesion(fin: FinCampo & { partida: PartidaBots }, perfilId: string, mirilla: EleccionMirilla, anteriores: SesionAim[]): SesionAim {
  const { config: c, partida: p } = fin
  const { puntos, cabeza, cuerpo, fallos, anticipados, expirados, tardios, rachaMaxima, tiempos, anticipos, giros } = p.marcador
  const base: SesionAim = {
    id: fin.id, perfil_id: perfilId, modo: p.modo, dificultad: p.dificultad, movimiento: c.movimiento,
    velocidad: c.movimiento === 'Strafe' ? c.velocidad : null, control: c.control,
    duracion: Math.max(1, Math.floor(fin.ms / 1000)), completa: fin.completa,
    puntos, cabeza, cuerpo, fallos, anticipados, expirados, tardios, racha: rachaMaxima,
    ms_medio: decimas(mediaDe(tiempos)), ms_mejor: decimas(mejorDe(tiempos)),
    anticipo_medio: decimas(mediaDe(anticipos)), giro_medio: decimas(mediaDe(giros)),
    bots: p.modo === 'Trigger' ? p.bots : p.abatidos, oleadas: p.modo === 'Flicks' ? p.oleada : null,
    mirilla: mirilla.nombre, mirilla_codigo: mirilla.codigo, sensibilidad: fin.sensibilidad,
    meritos: 0, record: false, creado: new Date().toISOString(),
  }
  const anterior = mejorSesion(anteriores, perfilId, base)
  // Hace falta una marca que batir: la primera de cada tipo no da XP de récord, o bastaría con ir cambiando de dificultad.
  return { ...base, meritos: meritosDe(base).length, record: base.completa && daXP(base) && !!anterior && puntos > anterior.puntos }
}

export function rankingSesiones(db: DB, c: Comparable): { perfil: Perfil; sesion: SesionAim }[] {
  return db.perfiles
    .flatMap((perfil) => { const sesion = mejorSesion(db.sesiones_aim, perfil.id, c); return sesion ? [{ perfil, sesion }] : [] })
    .sort((a, b) => compararSesiones(a.sesion, b.sesion))
}

/** Cuántas se leen por jugador y modo, además de los récords. Es lo mismo que la vista de Supabase. */
export const RECIENTES = 20
export function sesionesRecientes(sesiones: SesionAim[]): SesionAim[] {
  const nuevas = [...sesiones].sort((a, b) => b.creado.localeCompare(a.creado))
  return nuevas.filter((s) => {
    const suyas = nuevas.filter((o) => o.perfil_id === s.perfil_id && o.modo === s.modo)
    return suyas.indexOf(s) < RECIENTES || mejorSesion(suyas, s.perfil_id, s)?.id === s.id
  })
}

/** Las últimas de un modo, de la más antigua a la más reciente. Deja fuera los récords viejos, que también se leen. */
export const ultimasSesiones = (sesiones: SesionAim[], modo: SesionAim['modo']) =>
  sesiones.filter((s) => s.modo === modo).sort((a, b) => a.creado.localeCompare(b.creado)).slice(-RECIENTES)

/** Precisión y HS salen de todos los disparos juntos; el tiempo es la media de las sesiones. */
export function promediosDe(sesiones: SesionAim[]) {
  const suma = (de: (s: SesionAim) => number) => sesiones.reduce((n, s) => n + de(s), 0)
  const total = { cabeza: suma((s) => s.cabeza), cuerpo: suma((s) => s.cuerpo), fallos: suma((s) => s.fallos) }
  return {
    sesiones: sesiones.length, precision: precisionDe(total), hs: hsDe(total),
    ms: mediaDe(sesiones.flatMap((s) => (s.ms_medio === null ? [] : [s.ms_medio]))),
    racha: Math.max(0, ...sesiones.map((s) => s.racha)),
  }
}

/** Lo que hace falta para la XP. Las del entrenador 3D no llevan récord. */
type SesionXP = Pick<SesionAim, 'perfil_id' | 'creado' | 'duracion' | 'cabeza' | 'cuerpo' | 'fallos' | 'meritos'> & { record?: boolean }
const valor = (s: SesionXP) => s.meritos * XP.meritoAim + (s.record ? XP.recordAim : 0)
/** Las tres mejores sesiones de cada día, sumadas, sean de Trigger, de Flicks o del entrenador 3D. Es lo mismo que la vista `dias_bots` de Supabase. */
export function diasBots(sesiones: readonly SesionXP[]): DiaBots[] {
  const dias = new Map<string, SesionXP[]>()
  for (const s of sesiones.filter(daXP)) {
    const id = `${s.perfil_id}_${diaMadrid(new Date(s.creado))}`
    dias.set(id, [...(dias.get(id) ?? []), s])
  }
  return [...dias].map(([id, suyas]) => {
    const mejores = suyas.sort((a, b) => valor(b) - valor(a)).slice(0, XP.aimDia)
    return {
      id, perfil_id: suyas[0].perfil_id, dia: id.slice(-10), sesiones: mejores.length,
      meritos: mejores.reduce((n, s) => n + s.meritos, 0), records: mejores.filter((s) => s.record).length,
    }
  })
}

/** XP de aim de un día, con el tope compartido: primero las sesiones con bots, que valen más, y luego las partidas de siempre. */
export function xpAimDia(partidas: number, bots: Pick<DiaBots, 'sesiones' | 'meritos' | 'records'> | undefined): number {
  const conBots = bots?.sesiones ?? 0
  return Math.min(XP.aimDia, conBots + partidas) * XP.aim + (bots ? bots.meritos * XP.meritoAim + bots.records * XP.recordAim : 0)
}
