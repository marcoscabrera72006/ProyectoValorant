import { DIAS_CONSTANCIA, MINIMO_PODIO, PREMIOS, type ClavePremio, type TipoPremio } from '../data/premios'
import type { AimSemana, DB, Perfil, PremioAim, PuntuacionAim, SemanaAim } from '../types'
import { deISO, lunesDe, sumaDias, uid } from './util'

/**
 * Semana de aim: clasificación, cierre y premios. Los puntos son la mejor partida de la semana en Gridshot
 * más la mejor en Microshot. Con Supabase, las mismas cuentas las hace la base de datos (`aim_por_semana` y
 * `cerrar_semanas_aim()` en schema.sql): si cambias una regla, cámbiala en los dos sitios.
 */

// ---------------------------------------------------------------------------
// Fechas. La semana va de lunes a domingo en hora española, esté donde esté el ordenador.
// ---------------------------------------------------------------------------
const reloj = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'medium' })
/** 'AAAA-MM-DD HH:MM:SS' en España. */
const enMadrid = (d: Date) => reloj.format(d)
export const diaMadrid = (d: Date) => enMadrid(d).slice(0, 10)

/** El lunes de la semana en la que cae ese momento. */
export const semanaDe = (momento = new Date()) => lunesDe(diaMadrid(momento))

/** Cuándo se cierra: el lunes siguiente a las 00:00 de España, con el horario de verano o el de invierno. */
export function cierreDe(semana: string): Date {
  const dia = sumaDias(semana, 7)
  const enUTC = Date.parse(`${dia}T00:00:00Z`)
  return [2, 1].map((horas) => new Date(enUTC - horas * 3600e3)).find((d) => enMadrid(d) === `${dia} 00:00:00`)!
}

/** "del 21 al 27 de diciembre", o "del 28 de diciembre al 3 de enero". */
export function nombreSemana(semana: string): string {
  const [desde, hasta] = [deISO(semana), deISO(sumaDias(semana, 6))]
  const mes = (d: Date) => d.toLocaleDateString('es-ES', { month: 'long' })
  return `del ${desde.getDate()}${mes(desde) === mes(hasta) ? '' : ` de ${mes(desde)}`} al ${hasta.getDate()} de ${mes(hasta)}`
}

/** "5 d 14 h", "3 h 20 min", "8 min". */
export function cuentaAtras(hasta: Date, ahora: Date): string {
  const minutos = Math.max(1, Math.ceil((hasta.getTime() - ahora.getTime()) / 60e3))
  const [d, h, m] = [Math.floor(minutos / 1440), Math.floor((minutos % 1440) / 60), minutos % 60]
  if (d) return h ? `${d} d ${h} h` : `${d} d`
  if (h) return m ? `${h} h ${m} min` : `${h} h`
  return `${m} min`
}

// ---------------------------------------------------------------------------
// Clasificación
// ---------------------------------------------------------------------------
function agrupa<T>(xs: T[], clave: (x: T) => string): T[][] {
  const grupos = new Map<string, T[]>()
  for (const x of xs) grupos.set(clave(x), [...(grupos.get(clave(x)) ?? []), x])
  return [...grupos.values()]
}

/** Lo mismo que la vista `aim_por_semana` de Supabase. */
export function resultados(partidas: PuntuacionAim[]): AimSemana[] {
  return agrupa(partidas, (p) => `${p.perfil_id}_${semanaDe(new Date(p.creado))}`).map((suyas) => {
    const mejorDe = (modo: PuntuacionAim['modo']) => suyas.filter((p) => p.modo === modo)
      .sort((a, b) => b.puntos - a.puntos || b.precision - a.precision || Date.parse(a.creado) - Date.parse(b.creado))[0]
    const [gridshot, microshot] = [mejorDe('Gridshot'), mejorDe('Microshot')]
    const mejores = [gridshot, microshot].filter(Boolean)
    const suma = (valor: (p: PuntuacionAim) => number) => mejores.reduce((n, p) => n + valor(p), 0)
    const [aciertos, disparos] = [suma((p) => p.aciertos), suma((p) => p.aciertos + p.fallos)]
    const [{ perfil_id, creado }] = suyas
    const semana = semanaDe(new Date(creado))
    return {
      id: `${perfil_id}_${semana}`, semana, perfil_id,
      puntos: suma((p) => p.puntos), gridshot: gridshot?.puntos ?? 0, microshot: microshot?.puntos ?? 0,
      precision: disparos ? Math.round((1000 * aciertos) / disparos) / 10 : 0,
      partidas: suyas.length, dias: new Set(suyas.map((p) => diaMadrid(new Date(p.creado)))).size,
      logrado: new Date(Math.max(...mejores.map((p) => Date.parse(p.creado)))).toISOString(),
    }
  })
}

/** Más puntos; si empatan, más precisión; si siguen igual, quien lo hizo antes. */
export function clasificar(filas: AimSemana[]): SemanaAim[] {
  return [...filas]
    .sort((a, b) => b.puntos - a.puntos || b.precision - a.precision || Date.parse(a.logrado) - Date.parse(b.logrado) || a.perfil_id.localeCompare(b.perfil_id))
    .map(({ logrado: _, ...fila }, i) => ({ ...fila, puesto: i + 1 }))
}

export function clasificacion(db: DB, semana: string): SemanaAim[] {
  const cerrada = db.semanas_aim.filter((f) => f.semana === semana)
  return cerrada.length ? cerrada.sort((a, b) => a.puesto - b.puesto) : clasificar(db.aim_semana.filter((f) => f.semana === semana))
}

/** Los lunes de las semanas cerradas en las que jugó alguien, de la más nueva a la más antigua. */
export const semanasCerradas = (db: DB): string[] => [...new Set(db.semanas_aim.map((f) => f.semana))].sort().reverse()

/**
 * Puestos que ha subido (o bajado, en negativo) desde la última semana en la que jugó alguien. Si entonces no
 * jugó, dice si es su primera vez. `null` si no hay ninguna semana anterior con la que comparar.
 */
export function tendencia(db: DB, fila: SemanaAim): number | 'nuevo' | 'vuelve' | null {
  const anterior = semanasCerradas(db).find((s) => s < fila.semana)
  if (!anterior) return null
  const suyas = db.semanas_aim.filter((f) => f.perfil_id === fila.perfil_id && f.semana < fila.semana)
  const antes = suyas.find((f) => f.semana === anterior)
  return antes ? antes.puesto - fila.puesto : suyas.length ? 'vuelve' : 'nuevo'
}

// ---------------------------------------------------------------------------
// Premios
// ---------------------------------------------------------------------------
export const premiosDePuesto = (puesto: number): ClavePremio[] =>
  puesto === 1 ? ['marco-campeon', 'titulo-campeon'] : puesto <= 3 ? ['marco-podio', 'titulo-podio'] : []

export function premiosDe(fila: SemanaAim, jugadores: number): ClavePremio[] {
  return [
    ...(jugadores >= MINIMO_PODIO && fila.puntos > 0 ? premiosDePuesto(fila.puesto) : []),
    ...(fila.dias >= DIAS_CONSTANCIA ? ['insignia-constancia' as const] : []),
  ]
}

/** Lo mismo que `cerrar_semanas_aim()` de Supabase: resultados y premios de las semanas acabadas sin cerrar. */
export function cierrePendiente(partidas: PuntuacionAim[], cerradas: SemanaAim[], ahora = new Date()): { semanas: SemanaAim[]; premios: PremioAim[] } {
  const actual = semanaDe(ahora)
  const hechas = new Set(cerradas.map((f) => f.semana))
  const grupos = agrupa(resultados(partidas).filter((f) => f.semana < actual && !hechas.has(f.semana)), (f) => f.semana)
    .map(clasificar)
  return {
    semanas: grupos.flat().map((f) => ({ ...f, id: uid() })),
    premios: grupos.flatMap((filas) => filas.flatMap((f) =>
      premiosDe(f, filas.length).map((premio) => ({ id: uid(), perfil_id: f.perfil_id, premio, semana: f.semana, reclamado: null })))),
  }
}

/** Una versión antigua de la web puede encontrarse un premio que todavía no conoce: no se enseña. */
const conocido = (p: PremioAim): p is PremioAim & { premio: ClavePremio } => p.premio in PREMIOS
const premiosAim = (db: DB, perfilId: string) => db.premios_aim.filter(conocido).filter((p) => p.perfil_id === perfilId)

/** Premios ganados y sin reclamar, por semanas, de la más nueva a la más antigua. */
export const porReclamar = (db: DB, perfilId: string) =>
  agrupa(premiosAim(db, perfilId).filter((p) => !p.reclamado).sort((a, b) => b.semana.localeCompare(a.semana)), (p) => p.semana)
    .map((premios) => ({ semana: premios[0].semana, premios }))

export interface EnInventario { clave: ClavePremio; semanas: string[] }
/** Premios ya reclamados, en el orden del catálogo. Los repetidos se juntan. */
export function inventario(db: DB, perfilId: string): EnInventario[] {
  const suyos = premiosAim(db, perfilId).filter((p) => p.reclamado)
  return (Object.keys(PREMIOS) as ClavePremio[]).flatMap((clave) => {
    const semanas = suyos.filter((p) => p.premio === clave).map((p) => p.semana).sort().reverse()
    return semanas.length ? [{ clave, semanas }] : []
  })
}

/** Lo que lleva puesto en la vitrina. Solo cuenta si lo tiene en su inventario. */
export function equipado(db: DB, perfil: Perfil): Partial<Record<TipoPremio, ClavePremio>> {
  const suyos = inventario(db, perfil.id)
  const puesto = (tipo: TipoPremio) => suyos.find(({ clave }) => clave === perfil[tipo] && PREMIOS[clave].tipo === tipo)?.clave
  return { marco: puesto('marco'), titulo: puesto('titulo'), insignia: puesto('insignia') }
}
