import { aCamara, centroCelda, focal, MODOS_AIM, silueta, type Camara, type PartidaAim, type Punto } from './aim'

/** Dibujo de la sala en el canvas: paredes con cuadrícula (para notar el giro) y bolas. */

// La sala, en las mismas unidades que las bolas. El suelo queda más cerca que el techo, como de pie.
const [ANCHO, SUELO, TECHO, FONDO, ATRAS] = [16, -6, 9, 13, -10]
const CERCA = 0.05
const PASO = 2

const COLORES = ['fondo', 'carta', 'alza', 'linea', 'rojo', 'hueso'] as const
export type Paleta = Record<(typeof COLORES)[number], string>
/** El canvas no entiende las clases de Tailwind: los colores se leen de los tokens de index.css. */
export function leerPaleta(): Paleta {
  const estilo = getComputedStyle(document.documentElement)
  return Object.fromEntries(COLORES.map((c) => [c, estilo.getPropertyValue(`--color-${c}`)])) as Paleta
}

const p = (x: number, y: number, z: number): Punto => ({ x, y, z })
const CARAS: { color: keyof Paleta; puntos: Punto[] }[] = [
  { color: 'carta', puntos: [p(-ANCHO, SUELO, FONDO), p(ANCHO, SUELO, FONDO), p(ANCHO, TECHO, FONDO), p(-ANCHO, TECHO, FONDO)] },
  { color: 'alza', puntos: [p(-ANCHO, SUELO, FONDO), p(ANCHO, SUELO, FONDO), p(ANCHO, SUELO, ATRAS), p(-ANCHO, SUELO, ATRAS)] },
]
const pasos = (de: number, a: number) => Array.from({ length: Math.floor((a - de) / PASO) + 1 }, (_, i) => de + i * PASO)
const LINEAS: [Punto, Punto][] = [
  ...pasos(-ANCHO, ANCHO).flatMap((x): [Punto, Punto][] => [
    [p(x, SUELO, FONDO), p(x, TECHO, FONDO)], [p(x, SUELO, ATRAS), p(x, SUELO, FONDO)],
  ]),
  ...pasos(SUELO, TECHO).flatMap((y): [Punto, Punto][] => [
    [p(-ANCHO, y, FONDO), p(ANCHO, y, FONDO)], [p(-ANCHO, y, ATRAS), p(-ANCHO, y, FONDO)], [p(ANCHO, y, ATRAS), p(ANCHO, y, FONDO)],
  ]),
  ...pasos(ATRAS, FONDO).map((z): [Punto, Punto] => [p(-ANCHO, SUELO, z), p(ANCHO, SUELO, z)]),
  [p(-ANCHO, TECHO, FONDO), p(ANCHO, TECHO, FONDO)],
]

/** Corta una arista por el plano cercano, para no proyectar lo que queda detrás de la cámara. */
function corte(a: Punto, b: Punto): Punto {
  const t = (CERCA - a.z) / (b.z - a.z)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: CERCA }
}

export interface Destello { celda: number; desde: number }
export const MS_DESTELLO = 220

export function dibujarSala(
  ctx: CanvasRenderingContext2D, colores: Paleta, camara: Camara,
  partida: PartidaAim, destellos: Destello[], ahora: number,
) {
  const { width: ancho, height: alto } = ctx.canvas
  const f = focal(ancho)
  const trazar = (puntos: Punto[]) =>
    puntos.forEach(({ x, y, z }, i) => ctx[i ? 'lineTo' : 'moveTo']((f * x) / z, (-f * y) / z))

  ctx.setTransform(1, 0, 0, 1, ancho / 2, alto / 2)
  ctx.fillStyle = colores.fondo
  ctx.fillRect(-ancho / 2, -alto / 2, ancho, alto)

  for (const { color, puntos } of CARAS) {
    const vistos = puntos.map((q) => aCamara(q, camara))
    const visibles = vistos.flatMap((a, i) => {
      const b = vistos[(i + 1) % vistos.length]
      const cruza = a.z > CERCA !== b.z > CERCA
      return [...(a.z > CERCA ? [a] : []), ...(cruza ? [corte(a, b)] : [])]
    })
    if (visibles.length < 3) continue
    ctx.fillStyle = colores[color]
    ctx.beginPath()
    trazar(visibles)
    ctx.fill()
  }

  ctx.strokeStyle = colores.linea
  ctx.lineWidth = Math.max(1, ancho / 1600)
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  for (const [i, j] of LINEAS) {
    const [a, b] = [aCamara(i, camara), aCamara(j, camara)]
    if (a.z <= CERCA && b.z <= CERCA) continue
    trazar([a.z > CERCA ? a : corte(a, b), b.z > CERCA ? b : corte(a, b)])
  }
  ctx.stroke()
  ctx.globalAlpha = 1

  const { radio } = MODOS_AIM[partida.modo]
  for (const celda of partida.celdas) {
    const e = silueta(centroCelda(partida.modo, celda), radio, camara, f)
    if (!e) continue
    ctx.fillStyle = colores.rojo
    ctx.beginPath()
    ctx.ellipse(e.x, e.y, e.radioX, e.radioY, e.angulo, 0, 2 * Math.PI)
    ctx.fill()
    // Un brillo arriba a la izquierda para que se lea como una bola y no como un disco.
    ctx.fillStyle = colores.hueso
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.arc(e.x - e.radioY * 0.35, e.y - e.radioY * 0.4, e.radioY * 0.28, 0, 2 * Math.PI)
    ctx.fill()
    ctx.globalAlpha = 1
  }

  for (const { celda, desde } of destellos) {
    const parte = (ahora - desde) / MS_DESTELLO
    const e = parte < 1 && silueta(centroCelda(partida.modo, celda), radio * (1 + parte * 0.7), camara, f)
    if (!e) continue
    ctx.strokeStyle = colores.hueso
    ctx.lineWidth = Math.max(2, ancho / 700)
    ctx.globalAlpha = 1 - parte
    ctx.beginPath()
    ctx.ellipse(e.x, e.y, e.radioX, e.radioY, e.angulo, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}
