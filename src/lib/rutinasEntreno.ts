import { RUTINAS_BASE, type PlantillaRutina } from '../data/rutinasEntreno'
import type { DireccionMetrica, EjercicioRutina, Perfil, RutinaEquipo, SesionRutina } from '../types'
import { lunesDe, normaliza, sumaDias } from './util'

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
  objetivo: number | null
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
    return [{ id: '__unico__', nombre: p.nombre, unidad: p.unidad, direccion: p.direccion, origen_id: p.esEquipo ? null : p.id }]
  }
  return []
}

export function esMejorMarca(nueva: number, actual: number, direccion: DireccionMetrica): boolean {
  return direccion === 'mayor' ? nueva > actual : nueva < actual
}

export function cumpleObjetivoEjercicio(valor: number, objetivo: number, direccion: DireccionMetrica): boolean {
  return direccion === 'mayor' ? valor >= objetivo : valor <= objetivo
}

export function formatearMarca(valor: number, unidad: string): string {
  const texto = valor.toLocaleString('es-ES', { maximumFractionDigits: 1 })
  return unidad ? `${texto} ${unidad}` : texto
}

export function valorDeEjercicioEnSesion(sesion: SesionRutina, ejercicioId: string): number | null {
  if (ejercicioId === '__unico__') return sesion.marca
  const v = sesion.marcas?.[ejercicioId]
  if (typeof v === 'number' && Number.isFinite(v)) return v
  // Compatibilidad con sesiones antiguas de rutinas personalizadas de 1 ejercicio guardadas solo en `marca`.
  if (typeof sesion.marca === 'number' && Number.isFinite(sesion.marca) && (!sesion.marcas || Object.keys(sesion.marcas).length === 0)) {
    return sesion.marca
  }
  return null
}

/**
 * Devuelve todos los valores registrados en `sesiones` que corresponden a una rutina base
 * (tanto sesiones directas como ejercicios equivalentes dentro de rutinas personalizadas).
 */
function valoresSincronizadosBase(
  sesiones: SesionRutina[],
  rutinasEquipo: RutinaEquipo[],
  rutinaBaseId: string,
): { perfil_id: string; valor: number; fecha: string; notas: string }[] {
  const base = RUTINAS_BASE.find((r) => r.id === rutinaBaseId)
  const nombreNorm = base ? normaliza(base.nombre) : ''

  // Mapea cada rutina personalizada a los IDs de ejercicios que corresponden a `rutinaBaseId`.
  const ejerciciosPorRutina = new Map<string, string[]>()
  for (const r of rutinasEquipo) {
    const ids = (r.ejercicios ?? [])
      .filter((e) => e.origen_id === rutinaBaseId || (nombreNorm && normaliza(e.nombre) === nombreNorm))
      .map((e) => e.id)
    if (ids.length) ejerciciosPorRutina.set(r.id, ids)
  }

  const resultados: { perfil_id: string; valor: number; fecha: string; notas: string }[] = []
  for (const s of sesiones) {
    if (s.rutina_id === rutinaBaseId && s.marca !== null) {
      resultados.push({ perfil_id: s.perfil_id, valor: s.marca, fecha: s.fecha, notas: s.notas })
      continue
    }
    if (!s.rutina_id) continue
    const ejIds = ejerciciosPorRutina.get(s.rutina_id)
    if (!ejIds) continue
    for (const ejId of ejIds) {
      const v = valorDeEjercicioEnSesion(s, ejId)
      if (v !== null) {
        resultados.push({
          perfil_id: s.perfil_id,
          valor: v,
          fecha: s.fecha,
          notas: s.notas ? `${s.nombre_rutina} · ${s.notas}` : s.nombre_rutina,
        })
      }
    }
  }
  return resultados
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

/** Mejor marca de cada jugador para una rutina y ejercicio concreto (sincronizado con rutinas personalizadas). */
export function rankingPorEjercicio(
  sesiones: SesionRutina[],
  rutinasEquipo: RutinaEquipo[],
  perfiles: Perfil[],
  rutinaId: string,
  ejercicioId: string,
  direccion: DireccionMetrica,
): FilaMarca[] {
  const esBase = ejercicioId === '__unico__' && RUTINAS_BASE.some((r) => r.id === rutinaId)
  const fuente = esBase
    ? valoresSincronizadosBase(sesiones, rutinasEquipo, rutinaId)
    : sesiones
        .filter((s) => s.rutina_id === rutinaId)
        .map((s) => ({ perfil_id: s.perfil_id, valor: valorDeEjercicioEnSesion(s, ejercicioId), fecha: s.fecha, notas: s.notas }))
        .filter((x): x is { perfil_id: string; valor: number; fecha: string; notas: string } => x.valor !== null)

  const mejores = new Map<string, { valor: number; fecha: string; notas: string }>()
  for (const item of fuente) {
    const actual = mejores.get(item.perfil_id)
    if (!actual || esMejorMarca(item.valor, actual.valor, direccion)) {
      mejores.set(item.perfil_id, { valor: item.valor, fecha: item.fecha, notas: item.notas })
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
  rutinasEquipo: RutinaEquipo[],
  plantilla: PlantillaRutina,
  miPerfilId: string,
): ComparativaEjercicio[] {
  const ejercicios = ejerciciosDePlantilla(plantilla)
  const deRutina = sesiones.filter((s) => s.rutina_id === plantilla.id)

  return ejercicios.map((ej) => {
    const esBase = !plantilla.esEquipo && ej.id === '__unico__'
    const items = esBase
      ? valoresSincronizadosBase(sesiones, rutinasEquipo, plantilla.id)
      : deRutina
          .map((s) => ({ perfil_id: s.perfil_id, valor: valorDeEjercicioEnSesion(s, ej.id) }))
          .filter((x): x is { perfil_id: string; valor: number } => x.valor !== null)

    const valoresEquipo = items.map((x) => x.valor)
    const misValores = items.filter((x) => x.perfil_id === miPerfilId).map((x) => x.valor)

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
      objetivo: ej.objetivo ?? null,
      miMedia,
      miMejor,
      misRegistros: misValores.length,
      mediaEquipo,
      registrosEquipo: valoresEquipo.length,
      ventaja,
    }
  })
}

/** Sesiones de una rutina (opcionalmente de un jugador concreto) ordenadas de más antigua a más reciente. */
export function sesionesDeRutinaOrdenadas(
  sesiones: SesionRutina[],
  rutinaId: string,
  perfilId?: string,
): SesionRutina[] {
  return sesiones
    .filter((s) => s.rutina_id === rutinaId && (!perfilId || s.perfil_id === perfilId))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado.localeCompare(b.creado))
}
