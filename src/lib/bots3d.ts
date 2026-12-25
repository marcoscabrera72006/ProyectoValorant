import { DISPARO_BOT, VIDA_BOT } from '../data/entreno3d'
import type { BlockGeometry, BotBehavior, BotSpawn, Vec3 } from '../data/maps3d/types'
import type { Zona } from './armas3d'
import { girarY, lineaLimpia, rayoCaja, rayoEsfera } from './mundo3d'

/**
 * Los bots del entrenador 3D: forma, movimiento, lo que ven y lo que aguantan. Sin Three.js ni React.
 * `PARTES` se dibuja y también se comprueba al disparar: lo que se ve es lo que cuenta.
 */

export interface Parte { zona: Zona; forma: 'esfera' | 'caja'; centro: Vec3; /** En la esfera, el diámetro. */ tamano: Vec3 }
/** En metros, con los pies en el suelo y mirando hacia +z. La cabeza queda a la altura de la mirilla. */
export const PARTES: readonly Parte[] = [
  { zona: 'cabeza', forma: 'esfera', centro: [0, 1.5, 0], tamano: [0.34, 0.34, 0.34] },
  { zona: 'cuerpo', forma: 'caja', centro: [0, 1.07, 0], tamano: [0.46, 0.52, 0.28] },
  { zona: 'cuerpo', forma: 'caja', centro: [0, 0.75, 0], tamano: [0.34, 0.16, 0.24] },
  { zona: 'cuerpo', forma: 'caja', centro: [-0.31, 1.06, 0.04], tamano: [0.13, 0.5, 0.18] },
  { zona: 'cuerpo', forma: 'caja', centro: [0.31, 1.06, 0.04], tamano: [0.13, 0.5, 0.18] },
  { zona: 'cuerpo', forma: 'caja', centro: [-0.12, 0.35, 0], tamano: [0.16, 0.7, 0.2] },
  { zona: 'cuerpo', forma: 'caja', centro: [0.12, 0.35, 0], tamano: [0.16, 0.7, 0.2] },
]
export const OJOS_BOT = 1.5
/** Con cuánto giro por segundo se vuelve hacia ti cuando te ve. */
const GIRO_BOT = 9

export interface Bot {
  id: string
  spawn: BotSpawn
  vida: number
  posicion: Vec3
  giro: number
  /** Cuánto se ha apartado de su sitio, en metros. */
  desplazado: number
  /** Jiggle: qué está haciendo y cuánto lleva. */
  tramo: 'oculto' | 'sale' | 'fuera' | 'vuelve'
  reloj: number
  /** Strafe: hacia qué lado va. */
  lado: 1 | -1
  /** Combate: segundos seguidos viéndote, o `null` si no te ve. */
  viendo: number | null
  /** Segundos desde su última bala. */
  tras: number
  disparos: number
}

export function crearBots(spawns: readonly BotSpawn[], azar: () => number): Bot[] {
  return spawns.map((spawn) => ({
    id: spawn.id, spawn, vida: VIDA_BOT, posicion: [...spawn.position] as Vec3, giro: spawn.facingAngle ?? 0, desplazado: 0, tramo: 'oculto',
    // Cada uno empieza en un momento distinto: si no, asomarían todos a la vez.
    reloj: spawn.behavior?.type === 'jiggle' ? azar() * spawn.behavior.hideDuration : 0,
    lado: azar() < 0.5 ? 1 : -1, viendo: null, tras: 0, disparos: 0,
  }))
}
export const vivos = (bots: readonly Bot[]) => bots.filter((b) => b.vida > 0)

function mover(b: Bot, comportamiento: BotBehavior, dt: number, azar: () => number) {
  const [x, y, z] = b.spawn.position
  if (comportamiento.type === 'strafe') {
    b.desplazado += b.lado * comportamiento.speed * dt
    if (Math.abs(b.desplazado) >= comportamiento.range) {
      b.desplazado = Math.sign(b.desplazado) * comportamiento.range
      b.lado = b.lado === 1 ? -1 : 1
    }
    b.posicion = comportamiento.axis === 'x' ? [x + b.desplazado, y, z] : [x, y, z + b.desplazado]
  }
  if (comportamiento.type === 'jiggle') {
    const [ox, oz] = comportamiento.peekOffset
    const largo = Math.hypot(ox, oz)
    b.reloj += dt
    if (b.tramo === 'oculto' && b.reloj >= comportamiento.hideDuration) { b.tramo = 'sale'; b.reloj = 0 }
    else if (b.tramo === 'fuera' && b.reloj >= comportamiento.peekDuration) { b.tramo = 'vuelve'; b.reloj = 0 }
    if (b.tramo === 'sale' || b.tramo === 'vuelve') {
      b.desplazado = Math.max(0, Math.min(largo, b.desplazado + (b.tramo === 'sale' ? 1 : -1) * comportamiento.speed * dt))
      if (b.tramo === 'sale' && b.desplazado === largo) { b.tramo = 'fuera'; b.reloj = 0 }
      // El siguiente no llega siempre al mismo tiempo: se aprende el ángulo, no el ritmo.
      if (b.tramo === 'vuelve' && b.desplazado === 0) { b.tramo = 'oculto'; b.reloj = -0.5 * comportamiento.hideDuration * azar() }
    }
    const parte = largo ? b.desplazado / largo : 0
    b.posicion = [x + ox * parte, y, z + oz * parte]
  }
}

export const ojosDe = (b: Bot): Vec3 => [b.posicion[0], b.posicion[1] + OJOS_BOT, b.posicion[2]]

export interface Mundo {
  /** `null` en Modo Chill: los bots ni miran ni disparan. */
  reaccion: number | null
  /** Sin él, todos se quedan quietos en su sitio, y los que hacen jiggle, asomados. */
  movimiento: boolean
  jugador: Vec3
  solidos: BlockGeometry[]
  azar: () => number
}
export type SucesoBot = { tipo: 'alerta'; bot: Bot } | { tipo: 'disparo'; bot: Bot; acierta: boolean }

/** Un fotograma de todos los bots. Los cambia y devuelve lo que ha pasado. */
export function avanzarBots(bots: readonly Bot[], dt: number, m: Mundo): SucesoBot[] {
  const sucesos: SucesoBot[] = []
  for (const b of bots) {
    if (b.vida <= 0) continue
    if (m.movimiento) { if (b.spawn.behavior) mover(b, b.spawn.behavior, dt, m.azar) } else b.posicion = sitioQuieto(b.spawn)
    if (m.reaccion === null) continue
    if (!lineaLimpia(ojosDe(b), m.jugador, m.solidos)) { b.viendo = null; b.giro = girarHacia(b.giro, b.spawn.facingAngle ?? 0, GIRO_BOT * 0.4 * dt); continue }
    b.giro = girarHacia(b.giro, Math.atan2(m.jugador[0] - b.posicion[0], m.jugador[2] - b.posicion[2]), GIRO_BOT * dt)
    if (b.viendo === null) {
      Object.assign(b, { viendo: 0, tras: 0, disparos: 0 })
      sucesos.push({ tipo: 'alerta', bot: b })
      continue
    }
    b.viendo += dt
    b.tras += dt
    if (b.viendo >= m.reaccion && (b.disparos === 0 || b.tras >= DISPARO_BOT.cadencia)) {
      b.tras = 0
      b.disparos++
      sucesos.push({ tipo: 'disparo', bot: b, acierta: m.azar() < DISPARO_BOT.acierto })
    }
  }
  return sucesos
}

/** Con el movimiento apagado, el que hace jiggle se queda donde se le puede disparar: detrás de su caja no se entrenaría nada. */
export function sitioQuieto(s: BotSpawn): Vec3 {
  const [x, y, z] = s.position
  return s.behavior?.type === 'jiggle' ? [x + s.behavior.peekOffset[0], y, z + s.behavior.peekOffset[1]] : [x, y, z]
}

export function girarHacia(de: number, a: number, paso: number): number {
  const falta = Math.atan2(Math.sin(a - de), Math.cos(a - de))
  return Math.abs(falta) <= paso ? a : de + Math.sign(falta) * paso
}

export interface ImpactoBot { bot: Bot; zona: Zona; distancia: number }
/** El primer bot vivo al que da el rayo, antes de `maximo` metros. */
export function rayoBots(origen: Vec3, direccion: Vec3, bots: readonly Bot[], maximo: number): ImpactoBot | null {
  let mejor: ImpactoBot | null = null
  for (const bot of bots) {
    if (bot.vida <= 0) continue
    const [cos, sin] = [Math.cos(bot.giro), Math.sin(bot.giro)]
    for (const p of PARTES) {
      const local = girarY(p.centro, cos, sin)
      const centro: Vec3 = [bot.posicion[0] + local[0], bot.posicion[1] + local[1], bot.posicion[2] + local[2]]
      const distancia = p.forma === 'esfera' ? rayoEsfera(origen, direccion, centro, p.tamano[0] / 2) : rayoCaja(origen, direccion, centro, p.tamano, bot.giro)?.distancia ?? null
      if (distancia !== null && distancia < (mejor?.distancia ?? maximo)) mejor = { bot, zona: p.zona, distancia }
    }
  }
  return mejor
}
