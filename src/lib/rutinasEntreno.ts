import { RUTINAS_BASE, type PlantillaRutina } from '../data/rutinasEntreno'
import type { DireccionMetrica, EjercicioRutina, Perfil, RutinaEquipo, SesionRutina } from '../types'
import { lunesDe, sumaDias } from './util'

export interface ResumenSemanal {
  sesionesSemana: number
  minutosSemana: number
  rachaDias: number
}

export interface FilaConstancia {
  perfil: Perfil
  sesiones: number
  minutos: number
  ultimaFecha: string
}

export interface FilaMarca {
  perfil: Perfil
  valor: number
  fecha: string
  notas: string
}

export interface ComparativaEjercicio {
  id: string
  nombre: string
  unidad: string
  direccion: DireccionMetrica
  miMedia: number | null
  miMejor: number | null
  misRegistros: number
  mediaEquipo: number | null
  registrosEquipo: number
  /** Positivo si tu media mejora a la del equipo (respetando mayor/menor). */
  ventaja: number | null
}

export function combinarPlantillas(delEquipo: RutinaEquipo[]): PlantillaRutina[] {
  const equipo: PlantillaRutina[] = [...delEquipo]
    .sort((a, b) => b.creado.localeCompare(a.creado))
    .map((r) => ({ ...r, ejercicios: r.ejercicios ?? [], esEquipo: true }))
  return [...equipo, ...RUTINAS_BASE]
}

export function ejerciciosDePlantilla(p: PlantillaRutina): EjercicioRutina[] {
  if (p.ejercicios && p.ejercicios.length > 0) return p.ejercicios
  if (p.tiene_marca) {
    return [{ id: '__unico__', nombre: p.nombre, unidad: p.unidad, direccion: p.direccion }]
  }
  return []
}

export function esMejorMarca(nueva: number, actual: number, direccion: DireccionMetrica): boolean {
  return direccion === 'mayor' ? nueva > actual : nueva < actual
}

export function formatearMarca(valor: number, unidad: string): string {
  const texto = valor.toLocaleString('es-ES', { maximumFractionDigits: 1 })
  return unidad ? `${texto} ${unidad}` : texto
}

export function valorDeEjercicioEnSesion(sesion: SesionRutina, ejercicioId: string): number | null {
  if (ejercicioId === '__unico__') return sesion.marca
  const v = sesion.marcas?.[ejercicioId]
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/** Calcula sesiones de esta semana, minutos y racha de días consecutivos entrenando hasta hoy. */
export function resumenSemanalJugador(sesiones: SesionRutina[], perfilId: string, hoyIso: string): ResumenSemanal {
  const lunes = lunesDe(hoyIso)
  const mias = sesiones.filter((s) => s.perfil_id === perfilId)
  const semana = mias.filter((s) => s.fecha >= lunes && s.fecha <= hoyIso)

  const diasConEntreno = new Set(mias.map((s) => s.fecha))
  let rachaDias = 0
  let cursor = diasConEntreno.has(hoyIso) ? hoyIso : sumaDias(hoyIso, -1)
  while (diasConEntreno.has(cursor)) {
    rachaDias++
    cursor = sumaDias(cursor, -1)
  }

  return {
    sesionesSemana: semana.length,
    minutosSemana: semana.reduce((acc, s) => acc + (s.minutos ?? 0), 0),
    rachaDias,
  }
}

/** Ranking semanal de constancia del equipo (ordenado por sesiones y luego por minutos). */
export function rankingConstanciaSemanal(sesiones: SesionRutina[], perfiles: Perfil[], hoyIso: string): FilaConstancia[] {
  const lunes = lunesDe(hoyIso)
  const deSemana = sesiones.filter((s) => s.fecha >= lunes && s.fecha <= hoyIso)
  const porJugador = new Map<string, SesionRutina[]>()
  for (const s of deSemana) {
    const lista = porJugador.get(s.perfil_id)
    if (lista) lista.push(s)
    else porJugador.set(s.perfil_id, [s])
  }

  const filas: FilaConstancia[] = []
  for (const [perfilId, lista] of porJugador) {
    const perfil = perfiles.find((p) => p.id === perfilId)
    if (!perfil) continue
    const ultimaFecha = lista.reduce((max, s) => (s.fecha > max ? s.fecha : max), lista[0].fecha)
    filas.push({
      perfil,
      sesiones: lista.length,
      minutos: lista.reduce((acc, s) => acc + (s.minutos ?? 0), 0),
      ultimaFecha,
    })
  }
  return filas.sort((a, b) => b.sesiones - a.sesiones || b.minutos - a.minutos || a.perfil.nombre.localeCompare(b.perfil.nombre))
}

/** Mejor marca de cada jugador para una rutina y ejercicio concreto. */
export function rankingPorEjercicio(
  sesiones: SesionRutina[],
  perfiles: Perfil[],
  rutinaId: string,
  ejercicioId: string,
  direccion: DireccionMetrica,
): FilaMarca[] {
  const mejores = new Map<string, { valor: number; fecha: string; notas: string }>()
  for (const s of sesiones) {
    if (s.rutina_id !== rutinaId) continue
    const v = valorDeEjercicioEnSesion(s, ejercicioId)
    if (v === null) continue
    const actual = mejores.get(s.perfil_id)
    if (!actual || esMejorMarca(v, actual.valor, direccion)) {
      mejores.set(s.perfil_id, { valor: v, fecha: s.fecha, notas: s.notas })
    }
  }

  const filas: FilaMarca[] = []
  for (const [perfilId, reg] of mejores) {
    const perfil = perfiles.find((p) => p.id === perfilId)
    if (!perfil) continue
    filas.push({ perfil, ...reg })
  }

  return filas.sort((a, b) => (direccion === 'mayor' ? b.valor - a.valor : a.valor - b.valor))
}

/** Compara tu media y mejor marca frente a la media del equipo en cada ejercicio de una rutina. */
export function comparativaRutina(
  sesiones: SesionRutina[],
  plantilla: PlantillaRutina,
  miPerfilId: string,
): ComparativaEjercicio[] {
  const ejercicios = ejerciciosDePlantilla(plantilla)
  const deRutina = sesiones.filter((s) => s.rutina_id === plantilla.id)

  return ejercicios.map((ej) => {
    const valoresEquipo: number[] = []
    const misValores: number[] = []

    for (const s of deRutina) {
      const v = valorDeEjercicioEnSesion(s, ej.id)
      if (v === null) continue
      valoresEquipo.push(v)
      if (s.perfil_id === miPerfilId) misValores.push(v)
    }

    const mediaEquipo = valoresEquipo.length
      ? valoresEquipo.reduce((a, b) => a + b, 0) / valoresEquipo.length
      : null
    const miMedia = misValores.length
      ? misValores.reduce((a, b) => a + b, 0) / misValores.length
      : null
    const miMejor = misValores.length
      ? misValores.reduce((best, v) => (esMejorMarca(v, best, ej.direccion) ? v : best), misValores[0])
      : null

    let ventaja: number | null = null
    if (miMedia !== null && mediaEquipo !== null) {
      ventaja = ej.direccion === 'mayor' ? miMedia - mediaEquipo : mediaEquipo - miMedia
    }

    return {
      id: ej.id,
      nombre: ej.nombre,
      unidad: ej.unidad,
      direccion: ej.direccion,
      miMedia,
      miMejor,
      misRegistros: misValores.length,
      mediaEquipo,
      registrosEquipo: valoresEquipo.length,
      ventaja,
    }
  })
}
