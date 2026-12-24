import type { Dificultad, Movimiento, VelocidadStrafe } from '../types'

/** Ajustes de Trigger y Flicks. Cambiar algo de aquí hace que las marcas nuevas no se puedan comparar con las viejas. */

export const DIFICULTADES: readonly Dificultad[] = ['Fácil', 'Media', 'Difícil', 'Extrema']
export const MOVIMIENTOS: readonly Movimiento[] = ['Estático', 'Strafe']
export const VELOCIDADES: Record<VelocidadStrafe, { metros: number; factor: number }> = {
  Lenta: { metros: 1.5, factor: 1.1 }, Normal: { metros: 2.8, factor: 1.2 }, 'Rápida': { metros: 4.5, factor: 1.35 },
}

/** Tiempos de Trigger, en ms. El aviso dura al azar: si fuera siempre igual, se dispararía de memoria. */
export const TIEMPOS_TRIGGER = {
  espera: [800, 2500], aviso: [350, 900],
  /** Cuánto se queda el resultado en pantalla antes del siguiente bot. */
  tras: { HIT: 500, MISS: 650, EARLY: 900, EXPIRED: 750 },
  /** Nadie reacciona más rápido: un acierto por debajo da puntos, pero no cuenta como reacción. */
  reaccionMinima: 100,
} as const
interface ReglasTrigger { ventana: number; distancia: readonly [number, number]; /** Reacción media con la que se gana el mérito. */ meta: number }
export const TRIGGER: Record<Dificultad, ReglasTrigger> = {
  'Fácil': { ventana: 1400, distancia: [6, 9], meta: 380 },
  Media: { ventana: 1200, distancia: [9, 13], meta: 320 },
  'Difícil': { ventana: 1000, distancia: [12, 17], meta: 280 },
  Extrema: { ventana: 800, distancia: [16, 23], meta: 250 },
}

interface ReglasFlicks {
  distancia: readonly [number, number]
  /** Grados a cada lado del centro en los que salen los bots. */
  apertura: number
  bots: number
  /** Impactos en el cuerpo para abatirlo. En la cabeza basta uno. */
  golpes: number
  ritmo: number
  /** ms por bot con los que se gana el mérito. */
  meta: number
}
export const FLICKS: Record<Dificultad, ReglasFlicks> = {
  'Fácil': { distancia: [6, 10], apertura: 16, bots: 3, golpes: 1, ritmo: 0.7, meta: 1100 },
  Media: { distancia: [9, 15], apertura: 24, bots: 3, golpes: 2, ritmo: 1, meta: 1000 },
  'Difícil': { distancia: [13, 21], apertura: 32, bots: 3, golpes: 3, ritmo: 1.25, meta: 950 },
  Extrema: { distancia: [17, 28], apertura: 38, bots: 4, golpes: 4, ritmo: 1.5, meta: 950 },
}

/** Con qué se ganan los méritos de una sesión: cada uno da XP (ver niveles.ts). La meta de tiempo está en cada dificultad. */
export const MERITOS = { precision: { Trigger: 90, Flicks: 75 }, hs: 50, disparos: 10, segundos: 60 } as const

export const TEXTO_BOTS = {
  Trigger: 'Mide tu reacción. El bot está quieto detrás de un escudo: apunta, espera a que se active y dispara. Si te adelantas, pierdes la racha.',
  Flicks: 'Mide tu desplazamiento y tu puntería. Salen varios bots en sitios distintos: ve de uno a otro lo más rápido que puedas. A la cabeza, caen de un tiro.',
} as const
