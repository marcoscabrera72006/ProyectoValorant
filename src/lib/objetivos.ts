import type {
  AmbitoObjetivo,
  DireccionMetrica,
  MetricaObjetivo,
  ModoObjetivo,
  Objetivo,
  Perfil,
  Rango,
  RegistroObjetivo,
  RolJugador,
} from '../types'
import { ligaDe } from './rangos'

export interface DefinicionMetrica {
  id: MetricaObjetivo
  nombre: string
  corto: string
  unidad: string
  direccion: DireccionMetrica
  fuente: string
  decimales: number
  paso: number
  ejemplo: string
}

export const METRICAS_OBJETIVO: readonly DefinicionMetrica[] = [
  { id: 'hs', nombre: 'Porcentaje de Headshot', corto: 'HS %', unidad: '%', direccion: 'mayor', fuente: 'Valorant · Resumen / Tracker', decimales: 1, paso: 2, ejemplo: '22' },
  { id: 'adr', nombre: 'Daño medio por ronda', corto: 'ADR', unidad: 'ADR', direccion: 'mayor', fuente: 'Valorant · Resumen / Tracker', decimales: 0, paso: 10, ejemplo: '145' },
  { id: 'acs', nombre: 'Puntuación media de combate', corto: 'ACS', unidad: 'ACS', direccion: 'mayor', fuente: 'Valorant · Marcador', decimales: 0, paso: 15, ejemplo: '220' },
  { id: 'kast', nombre: 'Rondas con impacto (KAST)', corto: 'KAST %', unidad: '%', direccion: 'mayor', fuente: 'Tracker.gg', decimales: 1, paso: 3, ejemplo: '72' },
  { id: 'apr', nombre: 'Asistencias por ronda', corto: 'Asist/ronda', unidad: 'asist/ronda', direccion: 'mayor', fuente: 'Valorant (A ÷ rondas) / Tracker', decimales: 2, paso: 0.05, ejemplo: '0.35' },
  { id: 'kd', nombre: 'Ratio Bajas / Muertes', corto: 'K/D', unidad: 'K/D', direccion: 'mayor', fuente: 'Valorant / Tracker', decimales: 2, paso: 0.1, ejemplo: '1.10' },
  { id: 'fk', nombre: 'Primeras bajas por partida', corto: 'First Kills', unidad: 'FK', direccion: 'mayor', fuente: 'Valorant · Rendimiento / Tracker', decimales: 1, paso: 1, ejemplo: '3' },
  { id: 'dpr', nombre: 'Muertes por ronda (morir menos)', corto: 'Muertes/ronda', unidad: 'muertes/ronda', direccion: 'menor', fuente: 'Valorant (D ÷ rondas) / Tracker', decimales: 2, paso: 0.05, ejemplo: '0.68' },
  { id: 'utilidad', nombre: 'Uso efectivo de utilidad', corto: 'Utilidad', unidad: '%', direccion: 'mayor', fuente: 'Valorant · Rendimiento / Tracker', decimales: 0, paso: 5, ejemplo: '75' },
  { id: 'muertes_utilidad', nombre: 'Rondas muriendo con utilidad', corto: 'Muertes c/ util', unidad: 'rondas', direccion: 'menor', fuente: 'Autochequeo / VOD', decimales: 0, paso: 1, ejemplo: '2' },
  { id: 'personalizada', nombre: 'Métrica personalizada', corto: 'Personalizada', unidad: '', direccion: 'mayor', fuente: 'Libre', decimales: 2, paso: 1, ejemplo: '5' },
]

export const MAPA_METRICAS: Record<MetricaObjetivo, DefinicionMetrica> = Object.fromEntries(
  METRICAS_OBJETIVO.map((m) => [m.id, m]),
) as Record<MetricaObjetivo, DefinicionMetrica>

export interface SugerenciaObjetivo {
  metrica: MetricaObjetivo
  titulo: string
  ambito: AmbitoObjetivo
  modo: ModoObjetivo
  valor_meta: number
  partidas_meta: number
  unidad: string
  direccion: DireccionMetrica
  motivo: string
}

export interface EvaluacionObjetivo {
  total: number
  cumplidas: number
  media: number | null
  porcentaje: number
  mediaCumple: boolean
  listoParaCompletar: boolean
  ultimos: { registro: RegistroObjetivo; cumple: boolean }[]
}

/** Nivel de 0 (Hierro/Bronce/Sin clasificar) a 4 (Radiante) para calibrar metas realistas. */
export function nivelRango(rango?: Rango | null): number {
  if (!rango) return 1
  const liga = ligaDe(rango)
  if (liga === 'Hierro' || liga === 'Bronce') return 0
  if (liga === 'Plata' || liga === 'Oro') return 1
  if (liga === 'Platino' || liga === 'Diamante') return 2
  if (liga === 'Ascendente' || liga === 'Inmortal') return 3
  return 4
}

export function etiquetaNivel(rango?: Rango | null): string {
  return rango ?? 'Sin clasificar (base Plata/Oro)'
}

export const UNIDAD_CASILLA = 'check'

export function esObjetivoCasilla(o: Pick<Objetivo, 'unidad'>): boolean {
  return o.unidad === UNIDAD_CASILLA
}

export function cumpleRegistro(valor: number, meta: number, direccion: DireccionMetrica): boolean {
  return direccion === 'mayor' ? valor >= meta : valor <= meta
}

export function formatearMetrica(valor: number, unidad: string, metrica?: MetricaObjetivo): string {
  if (unidad === UNIDAD_CASILLA) return valor >= 1 ? 'Sí' : 'No'
  const decimales = metrica ? MAPA_METRICAS[metrica].decimales : 2
  const n = valor.toLocaleString('es-ES', { maximumFractionDigits: decimales })
  if (!unidad) return n
  return unidad === '%' ? `${n} %` : `${n} ${unidad}`
}

export function textoMeta(valor: number, unidad: string, direccion: DireccionMetrica, metrica?: MetricaObjetivo): string {
  if (unidad === UNIDAD_CASILLA) return 'Sí / No'
  return `${direccion === 'mayor' ? '≥' : '≤'} ${formatearMetrica(valor, unidad, metrica)}`
}

/** Genera 4 objetivos realistas calibrados según el rango y el rol principal del jugador. */
export function sugerirObjetivosParaPerfil(perfil: Perfil): SugerenciaObjetivo[] {
  const n = nivelRango(perfil.rango)
  const hs = [15, 19, 23, 27, 30][n]
  const adrDuelista = [135, 150, 160, 170, 180][n]
  const adrGeneral = [115, 130, 140, 150, 160][n]
  const fkDuelista = [2, 3, 4, 4, 5][n]
  const kast = [66, 70, 73, 76, 79][n]
  const aprApoyo = [0.25, 0.32, 0.38, 0.44, 0.48][n]
  const dprSeguro = [0.78, 0.72, 0.67, 0.63, 0.6][n]
  const utilPct = [60, 70, 78, 84, 88][n]
  const muertesUtil = [4, 3, 2, 1, 1][n]

  const construir = (
    metrica: MetricaObjetivo,
    titulo: string,
    ambito: AmbitoObjetivo,
    modo: ModoObjetivo,
    valor_meta: number,
    partidas_meta: number,
    motivo: string,
  ): SugerenciaObjetivo => {
    const def = MAPA_METRICAS[metrica]
    return { metrica, titulo, ambito, modo, valor_meta, partidas_meta, unidad: def.unidad, direccion: def.direccion, motivo }
  }

  const porRol: Record<RolJugador, SugerenciaObjetivo[]> = {
    Duelista: [
      construir('hs', 'Consistencia de Headshot', 'Ranked', 'partidas', hs, 5, 'Mide la calma en el primer tiro sin abusar del spray.'),
      construir('adr', 'Daño constante como entry', 'Ambos', 'media', adrDuelista, 5, 'Asegura impacto real incluso en rondas donde no rematas la baja.'),
      construir('fk', 'Abrir rondas con First Kills', 'Scrim', 'partidas', fkDuelista, 4, 'Tu trabajo principal al entrar al site junto a la utilidad del equipo.'),
      construir('kast', 'Tradeabilidad e impacto (KAST)', 'Scrim', 'media', kast, 4, 'Evita morir solo sin posibilidad de trade para el compi.'),
    ],
    Iniciador: [
      construir('apr', 'Asistencias por ronda', 'Scrim', 'media', aprApoyo, 4, 'Mide si tus flashes, dardos o stuns están generando bajas del equipo.'),
      construir('kast', 'Impacto constante en rondas (KAST)', 'Ambos', 'media', kast, 5, 'Clave en iniciadores: sumar con info, trades y asistencias.'),
      construir('utilidad', 'Aprovechamiento de utilidad', 'Scrim', 'partidas', utilPct, 4, 'Gastar utilidad con intención en ejecuciones y retakes.'),
      construir('hs', 'Asegurar duelos de segunda línea', 'Ranked', 'partidas', Math.max(14, hs - 2), 5, 'Cerrar bien los trades cuando cae el duelista.'),
    ],
    Controlador: [
      construir('dpr', 'Supervivencia (menos muertes/ronda)', 'Scrim', 'media', dprSeguro, 4, 'Un smoker vivo hasta el final multiplica los humos de post-plant.'),
      construir('apr', 'Asistencias por ronda con humos/util', 'Ambos', 'media', Number((aprApoyo - 0.04).toFixed(2)), 5, 'Refleja buena coordinación con el equipo en entradas y retakes.'),
      construir('muertes_utilidad', 'No morir con habilidades en la mano', 'Scrim', 'partidas', muertesUtil, 4, 'Control directo para no regalar duelos antes de tirar el humo.'),
      construir('kast', 'Consistencia táctica (KAST)', 'Ranked', 'media', kast, 5, 'Mantener presencia en las rondas aunque no seas top fragger.'),
    ],
    Centinela: [
      construir('kast', 'Solidez en site y rondas (KAST)', 'Ambos', 'media', kast, 5, 'Un buen centinela aguanta vivo, tradea y frena ejecuciones.'),
      construir('dpr', 'Morir menos aguantando ángulos', 'Scrim', 'media', dprSeguro, 4, 'Jugar a sacar información y retrasar sin regalar la primera muerte.'),
      construir('adr', 'Daño sosteniendo el site', 'Ranked', 'media', adrGeneral, 5, 'Castigar entradas rivales con setups y buena colocación.'),
      construir('hs', 'Precisión en duelos de ancla', 'Ranked', 'partidas', hs, 5, 'Ganar el primer contacto cuando entran a tu site.'),
    ],
    Flex: [
      construir('kast', 'Impacto regular en cualquier rol (KAST)', 'Ambos', 'media', kast, 5, 'Un buen flex mantiene impacto alto cambie el agente que cambie.'),
      construir('hs', 'Consistencia de Headshot', 'Ranked', 'partidas', hs, 5, 'Base mecánica fiable independientemente del rol que toque cubrir.'),
      construir('adr', 'Daño constante por ronda', 'Ambos', 'media', adrGeneral, 5, 'Asegura presencia real en los intercambios del equipo.'),
      construir('apr', 'Asistencias y apoyo al equipo', 'Scrim', 'media', Number((aprApoyo - 0.04).toFixed(2)), 4, 'Refleja adaptación y utilidad coordinada con el quinteto.'),
    ],
  }

  return porRol[perfil.rol_principal]
}

/** Evalúa el progreso completo de un objetivo tanto en modo «partidas» como en modo «media». */
export function evaluarObjetivo(objetivo: Objetivo, registros: RegistroObjetivo[]): EvaluacionObjetivo {
  const ordenados = [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado.localeCompare(b.creado))
  const evaluados = ordenados.map((registro) => ({
    registro,
    cumple: cumpleRegistro(registro.valor, objetivo.valor_meta, objetivo.direccion),
  }))

  const total = evaluados.length
  const cumplidas = evaluados.filter((e) => e.cumple).length
  const media = total ? evaluados.reduce((acc, e) => acc + e.registro.valor, 0) / total : null
  const mediaCumple = media !== null && cumpleRegistro(media, objetivo.valor_meta, objetivo.direccion)

  const listoParaCompletar =
    objetivo.modo === 'partidas'
      ? cumplidas >= objetivo.partidas_meta
      : total >= objetivo.partidas_meta && mediaCumple

  const porcentaje =
    objetivo.modo === 'partidas'
      ? Math.min(100, Math.round((cumplidas / Math.max(1, objetivo.partidas_meta)) * 100))
      : Math.min(100, Math.round((total / Math.max(1, objetivo.partidas_meta)) * 100))

  return {
    total,
    cumplidas,
    media,
    porcentaje,
    mediaCumple,
    listoParaCompletar,
    ultimos: evaluados.slice(-8),
  }
}

/** Propone un valor un escalón más exigente al pulsar «Subir el listón». */
export function siguienteEscalonValor(objetivo: Objetivo): number {
  const def = MAPA_METRICAS[objetivo.metrica]
  const paso = def?.paso ?? 1
  const bruto = objetivo.direccion === 'mayor' ? objetivo.valor_meta + paso : Math.max(0, objetivo.valor_meta - paso)
  return Number(bruto.toFixed(def?.decimales ?? 2))
}
