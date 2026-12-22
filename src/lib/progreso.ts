import { CATEGORIAS } from '../data/juego'
import { CONSTANCIA, NIVELES, XP, type FuenteXP, type Nivel } from '../data/niveles'
import type { Categoria, DB, Evento, TipoEvento } from '../types'
import { haPasado } from './calculos'
import { aISO, deISO, hoy, lunesDe, sumaDias } from './util'

/**
 * Rango de entreno y gráficas. Todo se calcula con lo que ya está guardado: no hay ningún contador
 * de XP en la base de datos. El diario no cuenta, porque lo privado no lo ve el resto del equipo y
 * cada uno vería una XP distinta.
 */
const DE_EQUIPO: ReadonlySet<TipoEvento> = new Set<TipoEvento>(['Scrim', 'Entrenamiento', 'Repaso de VODs'])
const diaDe = (momento: string) => aISO(new Date(momento))
const suma = (ns: number[]) => ns.reduce((a, b) => a + b, 0)

function agrupa<T>(xs: T[], clave: (x: T) => string): T[][] {
  const grupos = new Map<string, T[]>()
  for (const x of xs) grupos.set(clave(x), [...(grupos.get(clave(x)) ?? []), x])
  return [...grupos.values()]
}

export interface Actividad {
  /** Días con al menos una rutina, una partida de aim o un entrenamiento de equipo. */
  dias: string[]
  /** Lo mismo, por categoría. Los entrenamientos de equipo no tienen, y el aim es mecánica. */
  diasDe: Record<Categoria, string[]>
  /** Fallos corregidos. */
  objetivos: { dia: string; categoria: Categoria }[]
  pendientes: Record<Categoria, number>
}

/** Eventos ya pasados con el "Voy" del jugador y el de al menos otro compañero. */
function entrenosDeEquipo(db: DB, perfilId: string, ahora: Date): Evento[] {
  return db.eventos.filter((e) => {
    if (!DE_EQUIPO.has(e.tipo) || !haPasado(e, ahora)) return false
    const van = db.asistencias.filter((a) => a.evento_id === e.id && a.estado === 'Voy')
    return van.length >= XP.minimoEquipo && van.some((a) => a.perfil_id === perfilId)
  })
}

const porCategoria = <T,>(valor: (c: Categoria) => T) => Object.fromEntries(CATEGORIAS.map((c) => [c, valor(c)])) as Record<Categoria, T>

export function actividadDe(db: DB, perfilId: string, ahora = new Date()): Actividad {
  const rutinas = db.rutinas_hechas.filter((r) => r.perfil_id === perfilId)
  const aim = db.dias_aim.filter((d) => d.perfil_id === perfilId).map((d) => d.dia)
  const fallos = db.fallos.filter((f) => f.perfil_id === perfilId)
  const unicos = (dias: string[]) => [...new Set(dias)].sort()
  return {
    dias: unicos([...rutinas.map((r) => r.fecha), ...aim, ...entrenosDeEquipo(db, perfilId, ahora).map((e) => e.fecha)]),
    diasDe: porCategoria((c) => unicos([...rutinas.filter((r) => r.categoria === c).map((r) => r.fecha), ...(c === 'Mecánica/Aim' ? aim : [])])),
    objetivos: fallos.filter((f) => f.estado === 'Corregido').map((f) => ({ dia: diaDe(f.corregido_en ?? f.creado), categoria: f.categoria })),
    pendientes: porCategoria((c) => fallos.filter((f) => f.categoria === c && f.estado === 'En progreso').length),
  }
}

// ---------------------------------------------------------------------------
// XP y rango de entreno
// ---------------------------------------------------------------------------
export interface Progreso {
  xp: number
  desglose: Record<FuenteXP, number>
  nivel: Nivel
  /** `null` en el último rango. */
  siguiente: Nivel | null
  falta: number
  /** De 0 a 1, lo recorrido entre este rango y el siguiente. */
  parte: number
}

export function progresoDe(db: DB, perfilId: string, ahora = new Date()): Progreso {
  const veces = (dias: string[], valor: number, tope: number) => suma(agrupa(dias, (d) => d).map((ds) => Math.min(ds.length, tope) * valor))
  const fallos = db.fallos.filter((f) => f.perfil_id === perfilId)
  const corregidos = fallos.filter((f) => f.estado === 'Corregido').map((f) => ({
    dia: diaDe(f.corregido_en ?? f.creado),
    xp: db.rutinas_hechas.filter((r) => r.fallo_id === f.id).length >= XP.diasTrabajado ? XP.corregidoTrabajado : XP.corregido,
  }))
  const semanas = agrupa(actividadDe(db, perfilId, ahora).dias, lunesDe)
  const desglose: Record<FuenteXP, number> = {
    rutinas: veces(db.rutinas_hechas.filter((r) => r.perfil_id === perfilId).map((r) => r.fecha), XP.rutina, XP.rutinasDia),
    // Si un día se corrigen más de la cuenta, valen los mejores.
    corregidos: suma(agrupa(corregidos, (c) => c.dia).flatMap((cs) => cs.map((c) => c.xp).sort((a, b) => b - a).slice(0, XP.corregidosDia))),
    equipo: veces(entrenosDeEquipo(db, perfilId, ahora).map((e) => e.fecha), XP.equipo, XP.equipoDia),
    aim: suma(db.dias_aim.filter((d) => d.perfil_id === perfilId).map((d) => Math.min(d.partidas, XP.aimDia) * XP.aim)),
    apuntados: veces(fallos.map((f) => diaDe(f.creado)), XP.apuntado, XP.apuntadosDia),
    constancia: suma(semanas.map((dias) => CONSTANCIA.find((p) => dias.length >= p.dias)?.xp ?? 0)),
  }
  const xp = suma(Object.values(desglose))
  const i = NIVELES.findLastIndex((n) => xp >= n.xp)
  const nivel = NIVELES[i]
  const siguiente = NIVELES[i + 1] ?? null
  return {
    xp, desglose, nivel, siguiente,
    falta: siguiente ? siguiente.xp - xp : 0,
    parte: siguiente ? (xp - nivel.xp) / (siguiente.xp - nivel.xp) : 1,
  }
}

/** "4 rutinas": la misma meta, contada en rutinas. */
export const enRutinas = (xp: number) => {
  const n = Math.ceil(xp / XP.rutina)
  return `${n} ${n === 1 ? 'rutina' : 'rutinas'}`
}

// ---------------------------------------------------------------------------
// Gráficas
// ---------------------------------------------------------------------------
export type Escala = 'semana' | 'mes'
/** De `desde` a `hasta`, los dos incluidos. */
export interface Periodo { desde: string; hasta: string }
export interface Cuenta { sesiones: number; objetivos: number }

const MAXIMO: Record<Escala, number> = { semana: 8, mes: 6 }
const MINIMO = 4

const inicio = (escala: Escala, dia: string) => (escala === 'semana' ? lunesDe(dia) : `${dia.slice(0, 8)}01`)
const avanza = (escala: Escala, desde: string, n: number) => {
  if (escala === 'semana') return sumaDias(desde, 7 * n)
  const d = deISO(desde)
  d.setMonth(d.getMonth() + n)
  return aISO(d)
}

/**
 * Las últimas 8 semanas o 6 meses. Si el equipo lleva menos, empieza en su primera semana y deja
 * hueco para las que vienen, en vez de enseñar semanas vacías de cuando aún no existía.
 */
export function periodos(escala: Escala, primerDia: string | undefined, hoyEs = hoy()): Periodo[] {
  const actual = inicio(escala, hoyEs)
  const tope = avanza(escala, actual, 1 - MAXIMO[escala])
  const arranque = primerDia && primerDia < hoyEs ? inicio(escala, primerDia) : actual
  const lista: Periodo[] = []
  for (let d = arranque > tope ? arranque : tope; d <= actual || lista.length < MINIMO; d = avanza(escala, d, 1))
    lista.push({ desde: d, hasta: sumaDias(avanza(escala, d, 1), -1) })
  return lista
}

export const primerDia = (as: Actividad[]): string | undefined =>
  as.flatMap((a) => [...a.dias, ...a.objetivos.map((o) => o.dia)]).sort()[0]

/** Sesiones y objetivos dentro del periodo, sumando a todos los jugadores que se pasen. */
export function cuenta(as: Actividad[], { desde, hasta }: Periodo, categoria?: Categoria): Cuenta {
  const dentro = (dia: string) => dia >= desde && dia <= hasta
  return {
    sesiones: suma(as.map((a) => (categoria ? a.diasDe[categoria] : a.dias).filter(dentro).length)),
    objetivos: suma(as.map((a) => a.objetivos.filter((o) => dentro(o.dia) && (!categoria || o.categoria === categoria)).length)),
  }
}
