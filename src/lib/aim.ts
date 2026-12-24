import type { ModoAim } from '../types'

/**
 * Lógica pura del calentamiento de aim: cámara, puntería y puntuación. Sin DOM ni React.
 * Ejes: x a la derecha, y hacia arriba, z hacia delante. El jugador está siempre en el origen.
 */

/** Lo que gira la cámara de Valorant por cada cuenta del ratón con sensibilidad 1. */
const GRADOS_POR_CUENTA = 0.07
/** Campo de visión horizontal de Valorant. */
const FOV_HORIZONTAL = 103
const INCLINACION_MAXIMA = 89
const DISTANCIA = 10
const RAD = Math.PI / 180

export interface Punto { x: number; y: number; z: number }
/** En grados. `giro` crece hacia la derecha e `inclinacion` hacia arriba. */
export interface Camara { giro: number; inclinacion: number }
export const AL_FRENTE: Camara = { giro: 0, inclinacion: 0 }

/** `grados = movimiento * sensibilidad * 0.07`, igual en los dos ejes. */
export function girar(c: Camara, movimientoX: number, movimientoY: number, sensibilidad: number): Camara {
  const grados = sensibilidad * GRADOS_POR_CUENTA
  const inclinacion = c.inclinacion - movimientoY * grados
  return {
    giro: c.giro + movimientoX * grados,
    inclinacion: Math.max(-INCLINACION_MAXIMA, Math.min(INCLINACION_MAXIMA, inclinacion)),
  }
}

/** Distancia focal en píxeles para que todo el ancho de la pantalla abarque 103°. */
export const focal = (ancho: number) => ancho / 2 / Math.tan((FOV_HORIZONTAL / 2) * RAD)

/** Pasa un punto del mundo a lo que ve la cámara: la mira apunta siempre a (0, 0, z). */
export function aCamara({ x, y, z }: Punto, c: Camara): Punto {
  const [senoG, cosG] = [Math.sin(c.giro * RAD), Math.cos(c.giro * RAD)]
  const [senoI, cosI] = [Math.sin(c.inclinacion * RAD), Math.cos(c.inclinacion * RAD)]
  const fondo = x * senoG + z * cosG
  return { x: x * cosG - z * senoG, y: y * cosI - fondo * senoI, z: y * senoI + fondo * cosI }
}

/** ¿El centro de la mira toca una bola con ese centro y ese radio? */
export function apuntaA(centro: Punto, radio: number, c: Camara): boolean {
  const p = aCamara(centro, c)
  return p.z > 0 && Math.hypot(p.x, p.y) <= radio
}

export interface Elipse { x: number; y: number; radioX: number; radioY: number; angulo: number }
/**
 * Silueta exacta de una bola en pantalla, en píxeles desde el centro. En perspectiva es una elipse,
 * y con esta fórmula lo que se dibuja coincide siempre con lo que cuenta como acierto.
 */
export function silueta(centro: Punto, radio: number, c: Camara, f: number): Elipse | null {
  const p = aCamara(centro, c)
  const lado = Math.hypot(p.x, p.y)
  const distancia = Math.hypot(lado, p.z)
  const [seno, coseno] = [lado / distancia, p.z / distancia]
  const senoRadio = radio / distancia
  const k = coseno ** 2 - senoRadio ** 2
  if (p.z <= radio || k <= 0) return null
  const angulo = Math.atan2(-p.y, p.x)
  const desvio = (f * seno * coseno) / k
  return {
    x: desvio * Math.cos(angulo), y: desvio * Math.sin(angulo), angulo,
    radioX: (f * senoRadio * Math.sqrt(1 - senoRadio ** 2)) / k,
    radioY: (f * senoRadio) / Math.sqrt(k),
  }
}

interface ReglasModo { columnas: number; filas: number; separacion: number; radio: number; bolas: number; texto: string }
export const MODOS_AIM: Record<ModoAim, ReglasModo> = {
  Gridshot: {
    columnas: 5, filas: 5, separacion: 1.5, radio: 0.55, bolas: 3,
    texto: 'Tres cabezas de bot grandes a la vez en una cuadrícula. Al dar a una, sale otra en un hueco libre. Para coger velocidad.',
  },
  Microshot: {
    columnas: 5, filas: 5, separacion: 0.55, radio: 0.16, bolas: 3,
    texto: 'Cabezas pequeñas y juntas en el centro. Movimientos cortos para afinar los microajustes.',
  },
}

export const DURACION_OFICIAL = 60
export type DuracionAim = typeof DURACION_OFICIAL | 30

export function centroCelda(modo: ModoAim, celda: number): Punto {
  const { columnas, filas, separacion } = MODOS_AIM[modo]
  return {
    x: ((celda % columnas) - (columnas - 1) / 2) * separacion,
    y: ((filas - 1) / 2 - Math.floor(celda / columnas)) * separacion,
    z: DISTANCIA,
  }
}

function celdaLibre(modo: ModoAim, ocupadas: number[], azar: () => number): number {
  const { columnas, filas } = MODOS_AIM[modo]
  const libres = Array.from({ length: columnas * filas }, (_, i) => i).filter((i) => !ocupadas.includes(i))
  return libres[Math.floor(azar() * libres.length)]
}

export interface PartidaAim {
  modo: ModoAim
  /** Celda de cada bola que hay en pantalla. */
  celdas: number[]
  puntos: number
  aciertos: number
  fallos: number
  racha: number
  /** Momento del primer y del último disparo, en ms de juego (sin contar las pausas). */
  primero: number | null
  ultimo: number | null
}

export function nuevaPartida(modo: ModoAim, azar = Math.random): PartidaAim {
  const celdas: number[] = []
  while (celdas.length < MODOS_AIM[modo].bolas) celdas.push(celdaLibre(modo, celdas, azar))
  return { modo, celdas, puntos: 0, aciertos: 0, fallos: 0, racha: 0, primero: null, ultimo: null }
}

export const PUNTOS = { acierto: 100, porRacha: 5, rachaMaxima: 10, fallo: 50 }

/** Resuelve un disparo. `bola` es la celda acertada, o null si ha sido fallo. */
export function disparar(p: PartidaAim, camara: Camara, ms: number, azar = Math.random): { partida: PartidaAim; bola: number | null } {
  const tiempos = { primero: p.primero ?? ms, ultimo: ms }
  const bola = p.celdas.find((c) => apuntaA(centroCelda(p.modo, c), MODOS_AIM[p.modo].radio, camara)) ?? null
  if (bola === null)
    return { bola, partida: { ...p, ...tiempos, fallos: p.fallos + 1, racha: 0, puntos: Math.max(0, p.puntos - PUNTOS.fallo) } }
  // La celda recién acertada sigue contando como ocupada: la bola nueva siempre sale en otro sitio.
  const nueva = celdaLibre(p.modo, p.celdas, azar)
  return {
    bola,
    partida: {
      ...p, ...tiempos, aciertos: p.aciertos + 1, racha: p.racha + 1,
      puntos: p.puntos + PUNTOS.acierto + PUNTOS.porRacha * Math.min(p.racha, PUNTOS.rachaMaxima),
      celdas: p.celdas.map((c) => (c === bola ? nueva : c)),
    },
  }
}

/** En %, con un decimal. Antes del primer disparo es 100. */
export function precision({ aciertos, fallos }: Pick<PartidaAim, 'aciertos' | 'fallos'>): number {
  const disparos = aciertos + fallos
  return disparos ? Math.round((1000 * aciertos) / disparos) / 10 : 100
}

/** Media de ms entre un disparo y el siguiente. Hacen falta dos. */
export function msEntreDisparos(p: PartidaAim): number | null {
  const disparos = p.aciertos + p.fallos
  return disparos > 1 ? Math.round((p.ultimo! - p.primero!) / (disparos - 1)) : null
}
