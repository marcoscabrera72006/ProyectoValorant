/**
 * El bot de entrenamiento, de frente y en metros: `u` a la derecha desde su centro y `v` hacia arriba desde los pies.
 * Las mismas piezas se dibujan y se comprueban al disparar, así que lo que se ve es exactamente lo que cuenta.
 * El diseño es propio: la política de Riot no deja usar su arte en juegos.
 */
export type Zona = 'HEAD' | 'BODY'
export type Vertice = readonly [u: number, v: number]
export type Contorno = readonly Vertice[]
/** Con qué se pinta cada pieza. Los colores están en dibujoBot.ts. */
export type Material = 'casco' | 'cuello' | 'chapa' | 'oscuro' | 'luz' | 'canto'
export interface Pieza { zona: Zona; material: Material; puntos: Contorno }

export const ALTO_BOT = 1.86
export const MEDIO_ANCHO_BOT = 0.33

const espejo = (puntos: Contorno): Contorno => puntos.map(([u, v]) => [-u, v] as const).reverse()
/** Medio contorno, de abajo arriba por la derecha, completado con su reflejo. */
const simetrico = (derecha: Contorno): Contorno => [...derecha, ...espejo(derecha)]
const par = (zona: Zona, material: Material, puntos: Contorno): Pieza[] =>
  [puntos, espejo(puntos)].map((p) => ({ zona, material, puntos: p }))

/** La silueta, de atrás hacia delante. Un disparo cuenta si cae dentro de alguna de estas piezas. */
export const SILUETA: readonly Pieza[] = [
  ...par('BODY', 'oscuro', [[0.05, 0], [0.19, 0], [0.18, 0.1], [0.165, 0.5], [0.175, 0.88], [0.02, 0.88], [0.035, 0.5]]),
  ...par('BODY', 'oscuro', [[0.225, 0.84], [0.3, 0.84], [0.32, 1.08], [0.32, 1.34], [0.23, 1.34], [0.225, 1.08]]),
  { zona: 'BODY', material: 'oscuro', puntos: simetrico([[0.14, 0.8], [0.17, 0.92], [0.14, 1.04]]) },
  { zona: 'BODY', material: 'cuello', puntos: simetrico([[0.075, 1.46], [0.06, 1.61]]) },
  { zona: 'BODY', material: 'chapa', puntos: simetrico([[0.13, 1], [0.2, 1.14], [0.215, 1.46], [0.12, 1.53]]) },
  ...par('BODY', 'chapa', [[0.19, 1.31], [0.31, 1.27], [0.33, 1.42], [0.27, 1.52], [0.17, 1.53]]),
  { zona: 'HEAD', material: 'casco', puntos: simetrico([[0.055, 1.57], [0.1, 1.61], [0.12, 1.7], [0.112, 1.79], [0.065, 1.86]]) },
]

/** Lo que va encima: no cuenta para los disparos y nunca se sale de la silueta de su zona (hay una prueba que lo mira). */
export const DETALLES: readonly Pieza[] = [
  // Botas, rodilleras, muslos y antebrazos.
  ...par('BODY', 'chapa', [[0.055, 0.01], [0.183, 0.01], [0.176, 0.13], [0.055, 0.13]]),
  ...par('BODY', 'chapa', [[0.05, 0.46], [0.155, 0.46], [0.162, 0.56], [0.105, 0.62], [0.05, 0.56]]),
  ...par('BODY', 'canto', [[0.12, 0.68], [0.155, 0.68], [0.16, 0.8], [0.12, 0.8]]),
  ...par('BODY', 'chapa', [[0.232, 0.9], [0.298, 0.9], [0.312, 1.06], [0.232, 1.06]]),
  // Peto: la placa central, las juntas y el núcleo.
  { zona: 'BODY', material: 'oscuro', puntos: simetrico([[0.05, 1.04], [0.1, 1.14], [0.1, 1.2], [0.04, 1.26]]) },
  ...par('BODY', 'canto', [[0.06, 1.44], [0.185, 1.44], [0.12, 1.495], [0.06, 1.495]]),
  { zona: 'BODY', material: 'oscuro', puntos: simetrico([[0.03, 1.295], [0.058, 1.35], [0.03, 1.405]]) },
  { zona: 'BODY', material: 'luz', puntos: simetrico([[0.016, 1.318], [0.034, 1.35], [0.016, 1.382]]) },
  ...par('BODY', 'luz', [[0.215, 1.35], [0.305, 1.33], [0.308, 1.35], [0.217, 1.37]]),
  { zona: 'BODY', material: 'canto', puntos: simetrico([[0.12, 0.91], [0.13, 0.95]]) },
  // Casco: la visera, la mandíbula y la cresta.
  { zona: 'HEAD', material: 'oscuro', puntos: simetrico([[0.07, 1.655], [0.108, 1.7], [0.108, 1.745], [0.06, 1.765]]) },
  { zona: 'HEAD', material: 'luz', puntos: simetrico([[0.055, 1.688], [0.092, 1.708], [0.092, 1.73], [0.05, 1.737]]) },
  { zona: 'HEAD', material: 'canto', puntos: simetrico([[0.03, 1.58], [0.045, 1.625]]) },
  { zona: 'HEAD', material: 'canto', puntos: simetrico([[0.016, 1.785], [0.016, 1.855]]) },
]

/** ¿Está el punto dentro del contorno? Se cuentan los lados que cruza una recta hacia la derecha. */
export function dentro(u: number, v: number, puntos: Contorno): boolean {
  let si = false
  for (let i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
    const [[u1, v1], [u2, v2]] = [puntos[i], puntos[j]]
    if (v1 > v !== v2 > v && u < u1 + ((v - v1) / (v2 - v1)) * (u2 - u1)) si = !si
  }
  return si
}

/** Qué se toca en ese punto. El casco va por delante del cuello y de los hombros. */
export function zonaEn(u: number, v: number): Zona | null {
  if (v < 0 || v > ALTO_BOT || Math.abs(u) > MEDIO_ANCHO_BOT) return null
  const tocadas = SILUETA.filter((p) => dentro(u, v, p.puntos))
  return tocadas.find((p) => p.zona === 'HEAD')?.zona ?? tocadas[0]?.zona ?? null
}
