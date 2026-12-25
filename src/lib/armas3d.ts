import { ARMAS, DISPERSION_CORRIENDO, RECOIL, type Arma, type ArmaId } from '../data/entreno3d'

/** Reglas de las armas del entrenador 3D: ritmo, cargador, daño, recoil y error por movimiento. */

export type Zona = 'cabeza' | 'cuerpo'

export function danoDe(arma: Arma, zona: Zona, distancia: number): number {
  return arma.dano.find((t) => distancia < t.hasta)![zona]
}

/** Cero por debajo de la zona muerta y de ahí a 1 corriendo a tope. */
export function errorMovimiento(speedRatio: number, deadzone: number): number {
  return speedRatio <= deadzone ? 0 : Math.min(1, (speedRatio - deadzone) / (1 - deadzone))
}

/** Hacia dónde se va la bala `n` de la ráfaga (la primera es la 1), en grados desde la mirilla. */
export function desvioRecoil(n: number): { x: number; y: number } {
  if (n <= RECOIL.exactas) return { x: 0, y: 0 }
  const subida = RECOIL.subida[n - RECOIL.exactas - 1]
  if (subida !== undefined) return { x: 0, y: subida }
  const paso = n - RECOIL.exactas - RECOIL.subida.length
  return { x: RECOIL.vaiven * Math.sin(paso * 0.75), y: RECOIL.techo + 0.12 * Math.sin(paso * 1.9) }
}
const RECOIL_MAXIMO = Math.hypot(RECOIL.techo + 0.12, RECOIL.vaiven)

export interface DisparoHecho {
  arma: ArmaId
  /** Qué bala de la ráfaga es, desde 1. */
  bala: number
  /** De 0 a 1. Es la barra azul: si es 0, el disparo es limpio. */
  movimiento: number
  /** De 0 a 1. Es la barra naranja. */
  recoil: number
  /** Desvío total desde la mirilla, en grados. */
  desvio: { x: number; y: number }
}

export interface EstadoArma {
  arma: ArmaId
  /** Balas que quedan en cada una: al cambiar de arma no se recarga sola. */
  balas: Record<ArmaId, number>
  rafaga: number
  /** Relojes en segundos de juego. */
  ultimo: number
  siguiente: number
  /** Cuándo acaba la recarga, o `null`. */
  recargaHasta: number | null
}
export const armaNueva = (arma: ArmaId): EstadoArma => ({
  arma, balas: { Vandal: ARMAS.Vandal.cargador, Phantom: ARMAS.Phantom.cargador }, rafaga: 0, ultimo: -Infinity, siguiente: 0, recargaHasta: null,
})

export function recargar(e: EstadoArma, ahora: number): boolean {
  if (e.recargaHasta !== null || e.balas[e.arma] === ARMAS[e.arma].cargador) return false
  e.recargaHasta = ahora + ARMAS[e.arma].recarga
  e.rafaga = 0
  return true
}
/** Termina la recarga a su hora. Hay que llamarla en cada fotograma. */
export function avanzarArma(e: EstadoArma, ahora: number) {
  if (e.recargaHasta !== null && ahora >= e.recargaHasta) {
    e.balas[e.arma] = ARMAS[e.arma].cargador
    e.recargaHasta = null
  }
}
/** Al cambiar se pierde la recarga a medias, como en Valorant. */
export function cambiarArma(e: EstadoArma, arma: ArmaId, ahora: number): boolean {
  if (e.arma === arma) return false
  Object.assign(e, { arma, rafaga: 0, recargaHasta: null, siguiente: ahora + 0.25 })
  return true
}

/** Dispara si el ritmo, el cargador y la recarga lo permiten. `seguido` es con el gatillo ya apretado. `null` si no sale bala. */
export function disparar(e: EstadoArma, ahora: number, seguido: boolean, speedRatio: number, deadzone: number, azar: () => number): DisparoHecho | null {
  const arma = ARMAS[e.arma]
  if (e.recargaHasta !== null || e.balas[e.arma] <= 0 || ahora < e.siguiente) return null
  e.rafaga = ahora - e.ultimo >= arma.reset ? 1 : e.rafaga + 1
  const intervalo = 1 / arma.balasPorSegundo
  // Con el gatillo apretado se cuenta desde la hora que tocaba y no desde este fotograma: así el ritmo no depende de los fps.
  e.siguiente = (seguido && ahora - e.siguiente < intervalo ? e.siguiente : ahora) + intervalo
  e.ultimo = ahora
  e.balas[e.arma]--
  const movimiento = errorMovimiento(speedRatio, deadzone)
  const sube = desvioRecoil(e.rafaga)
  // Raíz para repartir las balas por todo el círculo, sin que se amontonen en el centro.
  const radio = DISPERSION_CORRIENDO * movimiento * Math.sqrt(azar())
  const angulo = 2 * Math.PI * azar()
  return {
    arma: e.arma, bala: e.rafaga, movimiento, recoil: Math.min(1, Math.hypot(sube.x, sube.y) / RECOIL_MAXIMO),
    desvio: { x: sube.x + radio * Math.cos(angulo), y: sube.y + radio * Math.sin(angulo) },
  }
}
