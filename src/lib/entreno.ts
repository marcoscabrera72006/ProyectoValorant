import type { ControlAim, Dificultad, ModoAim, ModoBots, ModoEntreno, Movimiento, VelocidadStrafe } from '../types'
import { disparar, nuevaPartida, type Camara, type PartidaAim, type Punto } from './aim'
import type { Zona } from './bot'
import { ajustarFlicks, avanzarFlicks, dispararFlicks, nuevaFlicks, piesEn, reanudarFlicks, type PartidaFlicks } from './flicks'
import { zonaTocada } from './galeria'
import { avanzarTrigger, dispararTrigger, nuevaTrigger, reanudarTrigger, type EventoBots, type Momento, type PartidaTrigger } from './trigger'

/** Los cuatro modos detrás de las mismas funciones, para que el campo (partidaAim.ts) no tenga que distinguirlos. */
export type PartidaCampo = PartidaAim | PartidaTrigger | PartidaFlicks
export type PartidaBots = PartidaTrigger | PartidaFlicks

export const MODOS_BOTS: readonly ModoBots[] = ['Trigger', 'Flicks']
export const esModoBots = (m: ModoEntreno): m is ModoBots => m === 'Trigger' || m === 'Flicks'
export const conBots = (p: PartidaCampo): p is PartidaBots => 'marcador' in p

export interface ConfigCampo {
  modo: ModoEntreno
  dificultad: Dificultad
  movimiento: Movimiento
  velocidad: VelocidadStrafe
  /** `null` es sin límite. */
  segundos: number | null
  control: ControlAim
}
/** Lo que ha pasado, con lo necesario para dibujarlo: dónde estaba el bot y qué zona se ha tocado. */
export type Suceso = (EventoBots & { pies: Punto | null; zona: Zona | null }) | { tipo: 'bola'; celda: number } | { tipo: 'aire' }
interface Resultado { partida: PartidaCampo; suceso: Suceso | null }

export function crearPartida(c: ConfigCampo, m: Momento): PartidaCampo {
  if (c.modo === 'Trigger') return nuevaTrigger(c.dificultad, m)
  if (c.modo === 'Flicks') return nuevaFlicks(c, m)
  return nuevaPartida(c.modo as ModoAim, m.azar)
}

export function avanzar(p: PartidaCampo, m: Momento): Resultado {
  if (p.modo === 'Flicks') return { partida: avanzarFlicks(p, m), suceso: null }
  if (p.modo !== 'Trigger') return { partida: p, suceso: null }
  const { partida, evento } = avanzarTrigger(p, m)
  return { partida, suceso: evento && { ...evento, pies: p.pies, zona: null } }
}

/** `pintado` es el momento del último fotograma, que es lo que el jugador veía al disparar. */
export function resolverDisparo(p: PartidaCampo, m: Momento, camara: Camara, pintado: number): Resultado {
  if (p.modo === 'Trigger') {
    const { partida, evento } = dispararTrigger(p, m)
    const acierto = evento?.tipo === 'cabeza' || evento?.tipo === 'cuerpo'
    return { partida, suceso: evento && { ...evento, pies: p.pies, zona: acierto ? zonaTocada(p.pies, m.rayo) : null } }
  }
  if (p.modo === 'Flicks') {
    const { partida, evento } = dispararFlicks(p, m, pintado)
    const tocado = p.bots.map((b) => piesEn(b, pintado)).find((pies) => zonaTocada(pies, m.rayo)) ?? null
    return { partida, suceso: evento && { ...evento, pies: tocado, zona: tocado && zonaTocada(tocado, m.rayo) } }
  }
  const { partida, bola } = disparar(p, camara, m.ms, m.azar)
  return { partida, suceso: bola === null ? { tipo: 'aire' } : { tipo: 'bola', celda: bola } }
}

export function reanudar(p: PartidaCampo, m: Momento): PartidaCampo {
  return p.modo === 'Trigger' ? reanudarTrigger(p, m) : p.modo === 'Flicks' ? reanudarFlicks(p) : p
}
export const ajustarAlCampo = (p: PartidaCampo, m: Momento): PartidaCampo => (p.modo === 'Flicks' ? ajustarFlicks(p, m) : p)

/** ¿Ha hecho algo en la partida? Sin nada que contar no se guarda. */
export function haJugado(p: PartidaCampo): boolean {
  if (!conBots(p)) return p.aciertos + p.fallos > 0
  const { cabeza, cuerpo, fallos, anticipados } = p.marcador
  return cabeza + cuerpo + fallos + anticipados > 0
}
