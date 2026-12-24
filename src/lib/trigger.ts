import { TIEMPOS_TRIGGER, TRIGGER } from '../data/entreno'
import type { Dificultad } from '../types'
import type { Punto } from './aim'
import { SUELO, puntoBot, zonaTocada, type Limites } from './galeria'
import { conError, conImpacto, MARCADOR_VACIO, PUNTOS_BOT, type Marcador } from './marcador'

/**
 * Trigger: reacción y precisión temporal. El bot no se mueve; lo que se mide es cuánto se tarda en disparar
 * desde que se activa. Lógica pura: el tiempo entra siempre como ms de juego, sin contar las pausas.
 *
 *   WAITING -> WARNING -> ACTIVE -> HIT      acierto dentro de la ventana
 *                               |-> MISS     disparo dentro de la ventana que no da al bot
 *                               '-> EXPIRED  nadie ha disparado a tiempo
 *   WAITING o WARNING -> EARLY               disparo antes de tiempo
 *
 * Desde HIT, MISS, EARLY y EXPIRED se pasa solo al siguiente bot. Cada bot admite un único disparo.
 */
export type EstadoTrigger = 'WAITING' | 'WARNING' | 'ACTIVE' | 'HIT' | 'MISS' | 'EARLY' | 'EXPIRED'

export interface PartidaTrigger {
  modo: 'Trigger'
  dificultad: Dificultad
  estado: EstadoTrigger
  /** Cuándo empezó este estado y cuándo toca pasar al siguiente. */
  desde: number
  hasta: number
  /** Lo que durará el aviso. */
  aviso: number
  pies: Punto
  /** Ya se ha disparado tarde a este bot. */
  tarde: boolean
  /** Bots que han llegado a contar. */
  bots: number
  marcador: Marcador
}

/** Lo que pasa en el campo, para pintarlo y que suene. `en` es el punto del mundo donde ha pasado. */
export interface EventoBots {
  tipo: 'cabeza' | 'cuerpo' | 'fallo' | 'anticipado' | 'tardio' | 'expirado'
  en: Punto
  /** Puntos que ha dado o quitado. */
  puntos: number
  /** Reacción, o cuánto se ha adelantado. */
  ms?: number
  /** Ese impacto lo ha abatido. */
  abatido?: boolean
}
export interface Momento {
  ms: number
  rayo: Punto
  limites: Limites
  azar: () => number
}
interface Paso { partida: PartidaTrigger; evento: EventoBots | null }

const entre = ([a, b]: readonly [number, number], azar: () => number) => a + (b - a) * azar()

function colocar(dificultad: Dificultad, { limites, azar }: Momento): Punto {
  const [cerca, lejos] = TRIGGER[dificultad].distancia
  const z = entre([Math.min(cerca, limites.lejos * 0.7), Math.min(lejos, limites.lejos)], azar)
  // Siempre a menos de 5° del centro: hay que colocar la mirilla antes, no salir corriendo a por él.
  const ladoMaximo = Math.min(0.085, limites.x * 0.5)
  return { x: entre([-ladoMaximo, ladoMaximo], azar) * z, y: SUELO, z }
}

/** El siguiente bot, ya en reposo. */
function conBotNuevo(p: PartidaTrigger, m: Momento): PartidaTrigger {
  return {
    ...p, estado: 'WAITING', desde: m.ms, hasta: m.ms + entre(TIEMPOS_TRIGGER.espera, m.azar),
    aviso: entre(TIEMPOS_TRIGGER.aviso, m.azar), pies: colocar(p.dificultad, m), tarde: false,
  }
}

export const nuevaTrigger = (dificultad: Dificultad, m: Momento): PartidaTrigger =>
  conBotNuevo({ modo: 'Trigger', dificultad, estado: 'WAITING', desde: 0, hasta: 0, aviso: 0, pies: { x: 0, y: SUELO, z: 9 }, tarde: false, bots: 0, marcador: MARCADOR_VACIO }, m)

const tras = (p: PartidaTrigger, estado: 'HIT' | 'MISS' | 'EARLY' | 'EXPIRED', ms: number, marcador: Marcador): PartidaTrigger =>
  ({ ...p, estado, desde: ms, hasta: ms + TIEMPOS_TRIGGER.tras[estado], bots: p.bots + 1, marcador })

const sobreElBot = (p: PartidaTrigger) => puntoBot(p.pies, 0, 1.7)
const restado = (antes: Marcador, despues: Marcador) => despues.puntos - antes.puntos

/**
 * Se llama justo antes de pintar cada fotograma, con el momento en que se pinta. Avanza como mucho un estado,
 * así que todos llegan a verse, y ACTIVE empieza a contar en el fotograma en el que aparece.
 */
export function avanzarTrigger(p: PartidaTrigger, m: Momento): Paso {
  if (m.ms < p.hasta) return { partida: p, evento: null }
  switch (p.estado) {
    case 'WAITING':
      return { partida: { ...p, estado: 'WARNING', desde: m.ms, hasta: m.ms + p.aviso }, evento: null }
    case 'WARNING':
      return { partida: { ...p, estado: 'ACTIVE', desde: m.ms, hasta: m.ms + TRIGGER[p.dificultad].ventana }, evento: null }
    case 'ACTIVE':
      return { partida: tras(p, 'EXPIRED', m.ms, conError(p.marcador, 'expirados', 0)), evento: { tipo: 'expirado', en: sobreElBot(p), puntos: 0 } }
    default:
      return { partida: conBotNuevo(p, m), evento: null }
  }
}

/** Cuanto antes, más puntos: 100 con 150 ms o menos, y 0 al final de la ventana. */
const porRapidez = (reaccion: number, ventana: number) => 100 * Math.max(0, Math.min(1, 1 - (reaccion - 150) / (ventana - 150)))

/** Resuelve un disparo hecho en `ms`, que es el momento del clic y no el de procesarlo. */
export function dispararTrigger(p: PartidaTrigger, m: Momento): Paso {
  const { estado, marcador } = p
  // Un clic de cuando todavía se veía el resultado del bot anterior.
  if (estado === 'WAITING' && m.ms < p.desde) return { partida: p, evento: null }
  const seAdelanta = estado === 'WAITING' || estado === 'WARNING' || (estado === 'ACTIVE' && m.ms < p.desde)
  if (seAdelanta) {
    const activo = estado === 'WAITING' ? p.hasta + p.aviso : estado === 'WARNING' ? p.hasta : p.desde
    const ms = Math.max(1, Math.round(activo - m.ms))
    const nuevo = conError(marcador, 'anticipados')
    return {
      partida: tras(p, 'EARLY', m.ms, { ...nuevo, anticipos: [...nuevo.anticipos, ms] }),
      evento: { tipo: 'anticipado', en: sobreElBot(p), puntos: restado(marcador, nuevo), ms },
    }
  }
  if (estado === 'ACTIVE' && m.ms >= p.hasta) {
    const nuevo = conError(marcador, 'expirados', 0)
    return {
      partida: { ...tras(p, 'EXPIRED', m.ms, { ...nuevo, tardios: nuevo.tardios + 1 }), tarde: true },
      evento: { tipo: 'tardio', en: sobreElBot(p), puntos: 0 },
    }
  }
  if (estado === 'ACTIVE') {
    const zona = zonaTocada(p.pies, m.rayo)
    if (!zona) {
      const nuevo = conError(marcador, 'fallos')
      return { partida: tras(p, 'MISS', m.ms, nuevo), evento: { tipo: 'fallo', en: enElFondo(m.rayo, p.pies.z), puntos: restado(marcador, nuevo) } }
    }
    const reaccion = m.ms - p.desde
    const tipo = zona === 'HEAD' ? 'cabeza' : 'cuerpo'
    const base = zona === 'HEAD' ? PUNTOS_BOT.cabeza : 100
    const { marcador: nuevo, ganados } = conImpacto(marcador, tipo, base + porRapidez(reaccion, TRIGGER[p.dificultad].ventana))
    const cuenta = reaccion >= TIEMPOS_TRIGGER.reaccionMinima
    return {
      partida: tras(p, 'HIT', m.ms, cuenta ? { ...nuevo, tiempos: [...nuevo.tiempos, reaccion] } : nuevo),
      evento: { tipo, en: puntoDelRayo(p.pies, m.rayo), puntos: ganados, ms: reaccion, abatido: true },
    }
  }
  if (estado === 'EXPIRED' && !p.tarde)
    return { partida: { ...p, tarde: true, marcador: { ...marcador, tardios: marcador.tardios + 1 } }, evento: { tipo: 'tardio', en: sobreElBot(p), puntos: 0 } }
  return { partida: p, evento: null }
}

/** Al volver de una pausa sale otro bot: el que estaba a medias no cuenta ni a favor ni en contra. */
export const reanudarTrigger = (p: PartidaTrigger, m: Momento): PartidaTrigger => conBotNuevo(p, m)

/** El punto donde el rayo toca el plano del bot. */
export function puntoDelRayo(pies: Punto, rayo: Punto): Punto {
  const t = (pies.x ** 2 + pies.z ** 2) / (rayo.x * pies.x + rayo.z * pies.z)
  return { x: rayo.x * t, y: rayo.y * t, z: rayo.z * t }
}
/** Un disparo al aire se marca a la distancia de los bots. */
export function enElFondo(rayo: Punto, distancia: number): Punto {
  const t = distancia / Math.hypot(rayo.x, rayo.y, rayo.z)
  return { x: rayo.x * t, y: rayo.y * t, z: rayo.z * t }
}
