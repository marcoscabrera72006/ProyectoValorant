import { MERITOS_3D, type ArmaId } from '../data/entreno3d'
import type { SiteKey, TrainingMode } from '../data/maps3d/types'
import type { Sesion3D } from '../types'
import type { Ajustes3D } from './ajustes3d'
import type { DisparoHecho, Zona } from './armas3d'
import { hsDe, mediaDe, mejorDe, precisionDe } from './marcador'
import { daXP } from './sesionAim'
import { uid } from './util'

/** Sesiones del entrenador 3D: qué se cuenta, qué se guarda y qué da XP. Con Supabase, las recientes salen de `sesiones_3d_recientes` y la XP, de `dias_bots`. */

export interface ZonaElegida { mapa: string; site: SiteKey; modo: TrainingMode }
export type Motivo = 'limpia' | 'desactivada' | 'explota' | 'muerto'
export const GANADAS: ReadonlySet<Motivo> = new Set<Motivo>(['limpia', 'desactivada'])

/** Lo que va pasando desde que se entra en una zona hasta que se cambia a otra o se sale. */
export interface Cuenta3D {
  id: string; zona: ZonaElegida
  ms: number; rondas: number; bajas: number
  cabeza: number; cuerpo: number; fallos: number; limpios: number
  /** Lo que se ha tardado en cada ronda ganada. */
  tiempos: number[]
  disparosDe: Record<ArmaId, number>
  chill: boolean
}
export const cuentaNueva = (zona: ZonaElegida): Cuenta3D => ({
  id: uid(), zona, ms: 0, rondas: 0, bajas: 0, cabeza: 0, cuerpo: 0, fallos: 0, limpios: 0, tiempos: [], disparosDe: { Vandal: 0, Phantom: 0 }, chill: false,
})
export function apuntarDisparo(c: Cuenta3D, d: DisparoHecho, zona: Zona | null) {
  c[zona ?? 'fallos']++
  c.disparosDe[d.arma]++
  if (d.movimiento === 0) c.limpios++
}
export function apuntarRonda(c: Cuenta3D, motivo: Motivo, ms: number, combate: boolean) {
  c.rondas++
  if (GANADAS.has(motivo)) c.tiempos.push(ms)
  if (!combate) c.chill = true
}

export const disparosDe = (s: Pick<Sesion3D, 'cabeza' | 'cuerpo' | 'fallos'>) => s.cabeza + s.cuerpo + s.fallos
const pct = (parte: number, total: number) => (total ? Math.round((1000 * parte) / total) / 10 : null)
/** Disparos sin error por movimiento, en %. `null` si no ha disparado. */
export const limpiosDe = (s: Pick<Sesion3D, 'cabeza' | 'cuerpo' | 'fallos' | 'limpios'>) => pct(s.limpios, disparosDe(s))
export const ganadasDe = (s: Pick<Sesion3D, 'ganadas' | 'rondas'>) => pct(s.ganadas, s.rondas)

export type Merito3D = 'hs' | 'limpios' | 'rondas'
/** Las mismas condiciones que en Trigger y Flicks: sin un minuto y diez disparos no hay méritos. */
export function meritos3D(s: Pick<Sesion3D, 'cabeza' | 'cuerpo' | 'fallos' | 'limpios' | 'rondas' | 'ganadas' | 'combate' | 'duracion'>): Merito3D[] {
  if (!daXP(s)) return []
  return [
    ...((hsDe(s) ?? 0) >= MERITOS_3D.hs ? ['hs' as const] : []),
    ...((limpiosDe(s) ?? 0) >= MERITOS_3D.limpios ? ['limpios' as const] : []),
    // En Modo Chill no hay forma de perder, así que ganar no demuestra nada.
    ...(s.combate && s.rondas >= MERITOS_3D.rondas && ganadasDe(s)! >= MERITOS_3D.ganadas ? ['rondas' as const] : []),
  ]
}

const decimas = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10)

/** Una entrada de unos segundos sin disparar no dice nada y ensuciaría las gráficas. */
const MS_SIN_DISPARAR = 10_000
/** La fila que se guarda, o `null` si no ha llegado a pasar nada. */
export function filaSesion3D(c: Cuenta3D, perfilId: string, a: Ajustes3D, sensibilidad: number | null): Sesion3D | null {
  if (!disparosDe(c) && (!c.rondas || c.ms < MS_SIN_DISPARAR)) return null
  const base = {
    id: c.id, perfil_id: perfilId, ...c.zona, arma: c.disparosDe.Phantom > c.disparosDe.Vandal ? 'Phantom' as const : 'Vandal' as const,
    combate: a.combate && !c.chill, dificultad: a.dificultad, movimiento: a.movimiento, spike: c.zona.modo === 'retake' && a.spike,
    duracion: Math.max(1, Math.floor(c.ms / 1000)), rondas: c.rondas, ganadas: c.tiempos.length, bajas: c.bajas,
    cabeza: c.cabeza, cuerpo: c.cuerpo, fallos: c.fallos, limpios: c.limpios,
    ms_medio: decimas(mediaDe(c.tiempos)), ms_mejor: decimas(mejorDe(c.tiempos)),
    sensibilidad, creado: new Date().toISOString(),
  }
  return { ...base, meritos: meritos3D(base).length }
}

export const mismaZona = (a: ZonaElegida, b: ZonaElegida) => a.mapa === b.mapa && a.site === b.site && a.modo === b.modo

/** Cuántas se leen: las últimas de cada zona y, en total, las últimas de cada jugador. Es lo mismo que la vista de Supabase. */
export const RECIENTES_ZONA = 12
export const RECIENTES_JUGADOR = 120
export function recientes3D(sesiones: Sesion3D[]): Sesion3D[] {
  const nuevas = [...sesiones].sort((a, b) => b.creado.localeCompare(a.creado))
  const cuantas = new Map<string, number>()
  const cuenta = (clave: string) => { const n = (cuantas.get(clave) ?? 0) + 1; cuantas.set(clave, n); return n }
  return nuevas.filter((s) => {
    const [zona, total] = [cuenta(`${s.perfil_id}/${s.mapa}/${s.site}/${s.modo}`), cuenta(s.perfil_id)]
    return zona <= RECIENTES_ZONA && total <= RECIENTES_JUGADOR
  })
}

/** Varias sesiones juntas: los porcentajes salen de todos los disparos y no de la media de las medias. */
export function resumen3D(sesiones: readonly Sesion3D[]) {
  const suma = (de: (s: Sesion3D) => number) => sesiones.reduce((n, s) => n + de(s), 0)
  const total = {
    cabeza: suma((s) => s.cabeza), cuerpo: suma((s) => s.cuerpo), fallos: suma((s) => s.fallos), limpios: suma((s) => s.limpios),
    rondas: suma((s) => s.rondas), ganadas: suma((s) => s.ganadas),
  }
  return {
    ...total, sesiones: sesiones.length, segundos: suma((s) => s.duracion),
    hs: hsDe(total), limpiosPct: limpiosDe(total), precision: precisionDe(total), ganadasPct: ganadasDe(total),
    mejor: mejorDe(sesiones.flatMap((s) => (s.ms_mejor === null ? [] : [s.ms_mejor]))),
  }
}

// ---------------------------------------------------------------------------
// Copia de seguridad: si se cierra la pestaña a media sesión, se guarda la próxima vez que se abra la página.
// ---------------------------------------------------------------------------
const CLAVE = 'ermelo:3d:sesiones'
export function apartadas(): Sesion3D[] {
  try { return (JSON.parse(localStorage.getItem(CLAVE) ?? '[]') ?? []) as Sesion3D[] } catch (e) { console.warn('No se han podido leer las sesiones 3D sin guardar:', e); return [] }
}
function escribir(s: Sesion3D[]) {
  try { localStorage.setItem(CLAVE, JSON.stringify(s.slice(-30))) } catch (e) { console.warn('No se ha podido apartar la sesión 3D:', e) }
}
export const apartar = (s: Sesion3D) => escribir([...apartadas().filter((o) => o.id !== s.id), s])
export const quitarApartada = (id: string) => escribir(apartadas().filter((o) => o.id !== id))
