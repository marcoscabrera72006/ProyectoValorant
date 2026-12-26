import type { BlockGeometry, Vec3 } from '../data/maps3d/types'

/** Rayos contra el blockout, sin Three.js: sirven igual para las balas, para lo que ve cada bot y para las pruebas. */

export interface Impacto { distancia: number; punto: Vec3; normal: Vec3 }

export const resta = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const punto = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const sobre = (o: Vec3, d: Vec3, t: number): Vec3 => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]
/** Gira como `rotation.y` en Three.js. */
export const girarY = ([x, y, z]: Vec3, cos: number, sin: number): Vec3 => [x * cos + z * sin, y, z * cos - x * sin]

/**
 * Dónde entra un rayo en una caja centrada en `centro` y girada en vertical. `null` si no la toca o si nace dentro.
 * `direccion` tiene que ser unitaria: `distancia` va en metros.
 */
export function rayoCaja(origen: Vec3, direccion: Vec3, centro: Vec3, tamano: Vec3, giro = 0): Impacto | null {
  const [cos, sin] = [Math.cos(giro), Math.sin(giro)]
  const o = girarY(resta(origen, centro), cos, -sin)
  const d = girarY(direccion, cos, -sin)
  let entra = -Infinity
  let sale = Infinity
  let eje = 0
  for (const i of [0, 1, 2]) {
    const medio = tamano[i] / 2
    if (Math.abs(d[i]) < 1e-9) {
      if (Math.abs(o[i]) > medio) return null
      continue
    }
    const [a, b] = [(-medio - o[i]) / d[i], (medio - o[i]) / d[i]]
    const cerca = Math.min(a, b)
    if (cerca > entra) { entra = cerca; eje = i }
    sale = Math.min(sale, Math.max(a, b))
    if (entra > sale) return null
  }
  if (entra < 0) return null
  const normal: Vec3 = [0, 0, 0]
  normal[eje] = d[eje] > 0 ? -1 : 1
  return { distancia: entra, punto: sobre(origen, direccion, entra), normal: girarY(normal, cos, sin) }
}

export function rayoEsfera(origen: Vec3, direccion: Vec3, centro: Vec3, radio: number): number | null {
  const o = resta(origen, centro)
  const b = punto(o, direccion)
  const c = punto(o, o) - radio * radio
  const raiz = b * b - c
  if (raiz < 0) return null
  const t = -b - Math.sqrt(raiz)
  return t >= 0 ? t : null
}

/** Lo que para balas y miradas. El suelo del site, las rampas en cuña y los acentos no bloquean rayos como cubo lleno. */
export const esSolido = (b: BlockGeometry) => b.kind !== 'site-floor' && b.kind !== 'accent' && b.kind !== 'ramp'

/**
 * El borde de la zona de plantar, en tramos `[x1, z1, x2, z2]`. Cuando son varios rectángulos pegados, sin las rayas
 * de dentro: se pinta la silueta de todos juntos. Van siempre rectos, sin `rotationY`.
 */
export function bordeZona(zonas: BlockGeometry[]): [number, number, number, number][] {
  const rectas = zonas.map((b) => ({ x: [b.position[0] - b.size[0] / 2, b.position[0] + b.size[0] / 2], z: [b.position[2] - b.size[2] / 2, b.position[2] + b.size[2] / 2] }))
  const PEGADO = 0.25
  return rectas.flatMap((r) => (['x', 'z'] as const).flatMap((eje) => [0, 1].flatMap((lado) => {
    const largo = eje === 'x' ? 'z' : 'x'
    const fuera = r[eje][lado] + (lado ? PEGADO : -PEGADO)
    let tramos = [[r[largo][0], r[largo][1]]]
    for (const o of rectas) if (o !== r && o[eje][0] < fuera && fuera < o[eje][1])
      tramos = tramos.flatMap(([a, b]) => [[a, Math.min(b, o[largo][0])], [Math.max(a, o[largo][1]), b]]).filter(([a, b]) => b - a > 0.02)
    return tramos.map(([a, b]): [number, number, number, number] => (eje === 'x' ? [r.x[lado], a, r.x[lado], b] : [a, r.z[lado], b, r.z[lado]]))
  })))
}

/** La primera pared, caja o suelo que toca el rayo. */
export function rayoMundo(origen: Vec3, direccion: Vec3, solidos: BlockGeometry[], maximo = 120): Impacto | null {
  let mejor: Impacto | null = null
  for (const b of solidos) {
    const i = rayoCaja(origen, direccion, b.position, b.size, b.rotationY)
    if (i && i.distancia < (mejor?.distancia ?? maximo)) mejor = i
  }
  if (direccion[1] < -1e-6) {
    const t = -origen[1] / direccion[1]
    if (t > 0 && t < (mejor?.distancia ?? maximo)) mejor = { distancia: t, punto: sobre(origen, direccion, t), normal: [0, 1, 0] }
  }
  return mejor
}

/** ¿Se ven dos puntos sin nada en medio? */
export function lineaLimpia(a: Vec3, b: Vec3, solidos: BlockGeometry[]): boolean {
  const d = resta(b, a)
  const largo = Math.hypot(...d)
  if (largo < 1e-6) return true
  const direccion: Vec3 = [d[0] / largo, d[1] / largo, d[2] / largo]
  return !solidos.some((s) => {
    const i = rayoCaja(a, direccion, s.position, s.size, s.rotationY)
    return i !== null && i.distancia < largo
  })
}

/** Hacia dónde mira la cámara (`rotation.order = 'YXZ'`), desviada en grados: positivo es arriba y a la derecha. */
export function direccionDe(yaw: number, pitch: number, desvio: { x: number; y: number } = { x: 0, y: 0 }): Vec3 {
  const g = Math.PI / 180
  // El desvío se mide en la pantalla, no en el mundo: si no, mirando al suelo la bala se iría a un lado.
  const [dx, dy] = [Math.tan(desvio.x * g), Math.tan(desvio.y * g)]
  const largo = Math.hypot(dx, dy, 1)
  const [x, y, z] = [dx / largo, dy / largo, -1 / largo]
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)]
  return girarY([x, y * cp - z * sp, y * sp + z * cp], Math.cos(yaw), Math.sin(yaw))
}
