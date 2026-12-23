import type { Evento, TipoEvento } from '../types'
import { aISO, deISO, hoy, lunesDe, sumaDias } from './util'

export interface CeldaDia {
  iso: string
  dia: number
  esMesActual: boolean
  esHoy: boolean
}

export const ESTILO_TIPO_EVENTO: Record<
  TipoEvento,
  { borde: string; fondo: string; punto: string; texto: string }
> = {
  Scrim: { borde: 'border-rojo', fondo: 'bg-rojo/15 hover:bg-rojo/25', punto: 'bg-rojo', texto: 'text-hueso' },
  Premier: { borde: 'border-premier', fondo: 'bg-premier/15 hover:bg-premier/25', punto: 'bg-premier', texto: 'text-hueso' },
  Entrenamiento: { borde: 'border-verde', fondo: 'bg-verde/15 hover:bg-verde/25', punto: 'bg-verde', texto: 'text-hueso' },
  'Ranked 5-stack': { borde: 'border-ambar', fondo: 'bg-ambar/15 hover:bg-ambar/25', punto: 'bg-ambar', texto: 'text-hueso' },
  'Repaso de VODs': { borde: 'border-hueso/60', fondo: 'bg-alza hover:bg-linea', punto: 'bg-hueso', texto: 'text-hueso' },
}

export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const

/** Devuelve las 35 o 42 celdas de un mes (empezando en lunes). */
export function celdasMes(anio: number, mes: number, hoyIso = hoy()): CeldaDia[] {
  const primero = aISO(new Date(anio, mes, 1))
  const ultimo = new Date(anio, mes + 1, 0)
  const ultimoIso = aISO(ultimo)

  const inicio = lunesDe(primero)
  const finSemanaUltimo = sumaDias(lunesDe(ultimoIso), 6)

  const celdas: CeldaDia[] = []
  for (let cursor = inicio; cursor <= finSemanaUltimo; cursor = sumaDias(cursor, 1)) {
    const d = deISO(cursor)
    celdas.push({
      iso: cursor,
      dia: d.getDate(),
      esMesActual: d.getMonth() === mes && d.getFullYear() === anio,
      esHoy: cursor === hoyIso,
    })
  }
  return celdas
}

/** Devuelve los 7 días (lunes a domingo) de una semana concreta. */
export function celdasSemana(lunesIso: string, hoyIso = hoy()): CeldaDia[] {
  return Array.from({ length: 7 }, (_, i) => {
    const iso = sumaDias(lunesIso, i)
    return {
      iso,
      dia: deISO(iso).getDate(),
      esMesActual: true,
      esHoy: iso === hoyIso,
    }
  })
}

/** "Diciembre 2026" */
export function nombreMes(anio: number, mes: number): string {
  const texto = new Date(anio, mes, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** "21 dic – 27 dic" */
export function rangoSemana(lunesIso: string): string {
  const fmt = (iso: string) => deISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
  return `${fmt(lunesIso)} – ${fmt(sumaDias(lunesIso, 6))}`
}

/** Agrupa eventos por fecha ISO ordenados por hora. */
export function eventosPorDia(eventos: Evento[]): Map<string, Evento[]> {
  const mapa = new Map<string, Evento[]>()
  const ordenados = [...eventos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora))
  for (const e of ordenados) {
    const lista = mapa.get(e.fecha)
    if (lista) lista.push(e)
    else mapa.set(e.fecha, [e])
  }
  return mapa
}
