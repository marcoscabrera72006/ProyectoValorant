import { ALTO_BOT, MEDIO_ANCHO_BOT, zonaEn, type Zona } from './bot'
import type { Camara, Punto } from './aim'

/**
 * La galería donde salen los bots, a escala humana y en metros. Como en aim.ts, el ojo del jugador es el origen:
 * el suelo queda 1,7 m por debajo. Sin DOM ni React.
 */
export const SUELO = -1.7
export const GALERIA = { ancho: 22, suelo: SUELO, techo: 8.3, fondo: 38, atras: -8 } as const
const RAD = Math.PI / 180

/** Lo que cabe en el campo mirando al frente, como distancia al centro a un metro del ojo. */
export interface Limites {
  x: number
  y: number
  /** Más lejos que esto, la cabeza de un bot sería demasiado pequeña en esta pantalla. */
  lejos: number
}
/** Lo mínimo que tiene que medir una cabeza en pantalla, en píxeles de la web. */
const CABEZA_MINIMA = 6
export const limitesDe = (ancho: number, alto: number, focal: number): Limites =>
  ({ x: ancho / 2 / focal, y: alto / 2 / focal, lejos: Math.max(6, (0.24 * focal) / CABEZA_MINIMA) })

/** Hacia dónde sale el disparo: por el centro o, con el puntero libre, por donde esté (en píxeles desde el centro). */
export function rayoDe(c: Camara, x = 0, y = 0, focal = 1): Punto {
  const [senoG, cosG] = [Math.sin(c.giro * RAD), Math.cos(c.giro * RAD)]
  const [senoI, cosI] = [Math.sin(c.inclinacion * RAD), Math.cos(c.inclinacion * RAD)]
  const [px, py] = [x / focal, -y / focal]
  const fondo = cosI - py * senoI
  return { x: px * cosG + fondo * senoG, y: py * cosI + senoI, z: fondo * cosG - px * senoG }
}

/** Ángulo entre dos direcciones, en grados. */
export function gradosEntre(a: Punto, b: Punto): number {
  const coseno = (a.x * b.x + a.y * b.y + a.z * b.z) / (Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z))
  return Math.acos(Math.max(-1, Math.min(1, coseno))) / RAD
}

/** Un punto del bot en el mundo. El bot siempre está de cara al jugador. */
export function puntoBot(pies: Punto, u: number, v: number): Punto {
  const distancia = Math.hypot(pies.x, pies.z)
  return { x: pies.x + (u * pies.z) / distancia, y: pies.y + v, z: pies.z - (u * pies.x) / distancia }
}

/** Dónde cruza el rayo el plano del bot, en las medidas de bot.ts. `null` si mira hacia otro lado. */
export function enBot(pies: Punto, rayo: Punto): { u: number; v: number } | null {
  const distancia = Math.hypot(pies.x, pies.z)
  const avance = (rayo.x * pies.x + rayo.z * pies.z) / distancia
  if (avance <= 0) return null
  const t = distancia / avance
  return { u: ((rayo.x * pies.z - rayo.z * pies.x) * t) / distancia, v: rayo.y * t - pies.y }
}

export function zonaTocada(pies: Punto, rayo: Punto): Zona | null {
  const en = enBot(pies, rayo)
  return en && zonaEn(en.u, en.v)
}

export interface Hueco { izquierda: number; derecha: number; abajo: number; arriba: number }
/** El sitio que ocupa un bot en la imagen, contando todo su recorrido y su plataforma. */
export function huecoDe(pies: Punto, amplitud: number): Hueco {
  const esquinas = [-amplitud, 0, amplitud].flatMap((dx) => [-1, 1].flatMap((lado) => [-0.2, ALTO_BOT].map((v) => {
    const p = puntoBot({ ...pies, x: pies.x + dx }, lado * (MEDIO_ANCHO_BOT + 0.1), v)
    return { x: p.x / p.z, y: p.y / p.z }
  })))
  const [xs, ys] = [esquinas.map((e) => e.x), esquinas.map((e) => e.y)]
  return { izquierda: Math.min(...xs), derecha: Math.max(...xs), abajo: Math.min(...ys), arriba: Math.max(...ys) }
}
/** Separación mínima entre dos bots en la imagen (algo más de un grado). */
const AIRE = 0.02
export const sePisan = (a: Hueco, b: Hueco) =>
  a.izquierda < b.derecha + AIRE && b.izquierda < a.derecha + AIRE && a.abajo < b.arriba + AIRE && b.abajo < a.arriba + AIRE
/** Entero dentro del campo, con un pequeño margen. */
export const cabe = (h: Hueco, l: Limites) =>
  Math.max(-h.izquierda, h.derecha) <= l.x * 0.96 && Math.max(-h.abajo, h.arriba) <= l.y * 0.96
