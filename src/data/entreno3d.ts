import type { TrainingMode } from './maps3d/types'

/** Ajustes del entrenador 3D: armas, bots, dificultades y colores. Las reglas que los usan están en src/lib. */

export type ArmaId = 'Vandal' | 'Phantom'
export interface Arma {
  id: ArmaId
  tecla: '1' | '2'
  balasPorSegundo: number
  cargador: number
  /** Daño según la distancia al bot, en metros. Vale el primer tramo que llega. */
  dano: readonly { hasta: number; cabeza: number; cuerpo: number }[]
  /** Segundos sin disparar con los que la ráfaga vuelve a la primera bala. */
  reset: number
  recarga: number
}
export const ARMAS: Record<ArmaId, Arma> = {
  Vandal: { id: 'Vandal', tecla: '1', balasPorSegundo: 9.75, cargador: 25, dano: [{ hasta: Infinity, cabeza: 160, cuerpo: 40 }], reset: 0.4, recarga: 2.5 },
  Phantom: {
    id: 'Phantom', tecla: '2', balasPorSegundo: 11, cargador: 30, reset: 0.35, recarga: 2.5,
    dano: [{ hasta: 15, cabeza: 156, cuerpo: 39 }, { hasta: 30, cabeza: 140, cuerpo: 35 }, { hasta: Infinity, cabeza: 124, cuerpo: 31 }],
  },
}
export const ARMAS_IDS = Object.keys(ARMAS) as ArmaId[]

export const VIDA_BOT = 150
export const VIDA_JUGADOR = 150

/** En grados. Las dos primeras balas van al centro, de la 3 a la 6 suben y desde la 7 se quedan arriba y oscilan. */
export const RECOIL = { exactas: 2, subida: [0.55, 1.35, 2.25, 3.1], techo: 3.6, vaiven: 0.95 } as const
/** Cuánto se puede desviar una bala corriendo a tope, en grados. */
export const DISPERSION_CORRIENDO = 5
export const DEADZONE_VALORANT = 0.275
export const DEADZONE_MAXIMA = 0.35
/** Barras que caben en la gráfica de error. */
export const DISPAROS_GRAFICA = 20

export type Dificultad3D = 'Fácil' | 'Normal' | 'Difícil'
/** Segundos que tarda un bot en dispararte desde que te ve. */
export const REACCION_BOT: Record<Dificultad3D, number> = { 'Fácil': 0.8, Normal: 0.5, 'Difícil': 0.3 }
export const DIFICULTADES_3D = Object.keys(REACCION_BOT) as Dificultad3D[]
/** Después de la primera, una bala cada `cadencia` segundos mientras te vea. */
export const DISPARO_BOT = { cadencia: 0.32, dano: 40, acierto: 0.8 } as const

export const FOV_VERTICAL = 70.5

export const NOMBRE_MODO: Record<TrainingMode, string> = { entry: 'Entry', retake: 'Retake' }

/** Con qué se ganan los méritos de una sesión. Cada uno da XP, igual que en Trigger y Flicks (ver niveles.ts). */
export const MERITOS_3D = { hs: 50, limpios: 80, rondas: 3, ganadas: 60 } as const

/** Three.js no lee los colores de index.css. Estos son los que pidió Marcos para el blockout. */
export const COLORES_3D = {
  fondo: 0x0f1923, suelo: 0x18222c, pared: 0x2b3b4b, caja: 0x5a6b7a, acento: 0xff4655, borde: 0x4a6076,
  bot: 0xb9c4ce, botJuntas: 0x26323e, visor: 0xff4655, alerta: 0xf2b84b,
  guia: 0xf2b84b, hecho: 0x4fd1a5, trazador: 0xffe2b0, impacto: 0x0a1016,
} as const
