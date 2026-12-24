import { aCamara, centroCelda, MODOS_AIM, silueta, type Camara, type PartidaAim, type Punto } from './aim'

/** Dibujo en el canvas de las salas (con cuadrícula, para notar el giro) y de las cabezas de Gridshot y Microshot. */

const CERCA = 0.05
const PASO = 2

const COLORES = ['fondo', 'carta', 'alza', 'linea', 'rojo', 'hueso', 'gris', 'verde', 'ambar'] as const
export type Paleta = Record<(typeof COLORES)[number], string> & { titulo: string }
/** El canvas no entiende las clases de Tailwind: los colores y la letra se leen de los tokens de index.css. */
export function leerPaleta(): Paleta {
  const estilo = getComputedStyle(document.documentElement)
  const leer = (token: string) => estilo.getPropertyValue(token).trim()
  return { ...Object.fromEntries(COLORES.map((c) => [c, leer(`--color-${c}`)])), titulo: leer('--font-titulo') } as Paleta
}
/** Mezcla dos colores #rrggbb. `parte` es cuánto hay del segundo, de 0 a 1. */
export function mezcla(a: string, b: string, parte: number): string {
  const canales = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const [x, y] = [canales(a), canales(b)]
  return `#${x.map((n, i) => Math.round(n + (y[i] - n) * parte).toString(16).padStart(2, '0')).join('')}`
}

/** Todo lo que hace falta para pasar del mundo a la pantalla. El origen del canvas está en el centro. */
export interface Vista { ctx: CanvasRenderingContext2D; colores: Paleta; camara: Camara; focal: number; ancho: number; alto: number }

export function prepararLienzo(v: Vista) {
  v.ctx.setTransform(1, 0, 0, 1, Math.round(v.ancho / 2), Math.round(v.alto / 2))
  v.ctx.globalAlpha = 1
  v.ctx.fillStyle = v.colores.fondo
  v.ctx.fillRect(-v.ancho, -v.alto, 2 * v.ancho, 2 * v.alto)
}

/** Corta una arista por el plano cercano, para no proyectar lo que queda detrás de la cámara. */
function corte(a: Punto, b: Punto): Punto {
  const t = (CERCA - a.z) / (b.z - a.z)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: CERCA }
}

/** Rellena con el color actual un polígono del mundo. Si queda detrás de la cámara no pinta nada. */
export function rellenar({ ctx, camara, focal: f }: Vista, puntos: readonly Punto[]) {
  const vistos = puntos.map((q) => aCamara(q, camara))
  ctx.beginPath()
  let primero = true
  const ir = ({ x, y, z }: Punto) => { ctx[primero ? 'moveTo' : 'lineTo']((f * x) / z, (-f * y) / z); primero = false }
  vistos.forEach((a, i) => {
    const b = vistos[(i + 1) % vistos.length]
    if (a.z > CERCA) ir(a)
    if (a.z > CERCA !== b.z > CERCA) ir(corte(a, b))
  })
  if (!primero) ctx.fill()
}

/** Dónde se ve un punto del mundo, en píxeles desde el centro. `null` si queda detrás. */
export function enPantalla({ camara, focal: f }: Vista, punto: Punto): { x: number; y: number; escala: number } | null {
  const p = aCamara(punto, camara)
  return p.z > CERCA ? { x: (f * p.x) / p.z, y: (-f * p.y) / p.z, escala: f / p.z } : null
}

export interface Sala { caras: { color: keyof Paleta; puntos: Punto[] }[]; lineas: [Punto, Punto][] }
interface Medidas { ancho: number; suelo: number; techo: number; fondo: number; atras: number }
const p = (x: number, y: number, z: number): Punto => ({ x, y, z })

export function crearSala({ ancho, suelo, techo, fondo, atras }: Medidas): Sala {
  const pasos = (de: number, a: number) => Array.from({ length: Math.floor((a - de) / PASO) + 1 }, (_, i) => de + i * PASO)
  return {
    caras: [
      { color: 'carta', puntos: [p(-ancho, suelo, fondo), p(ancho, suelo, fondo), p(ancho, techo, fondo), p(-ancho, techo, fondo)] },
      { color: 'alza', puntos: [p(-ancho, suelo, fondo), p(ancho, suelo, fondo), p(ancho, suelo, atras), p(-ancho, suelo, atras)] },
    ],
    lineas: [
      ...pasos(-ancho, ancho).flatMap((x): [Punto, Punto][] => [
        [p(x, suelo, fondo), p(x, techo, fondo)], [p(x, suelo, atras), p(x, suelo, fondo)],
      ]),
      ...pasos(suelo, techo).flatMap((y): [Punto, Punto][] => [
        [p(-ancho, y, fondo), p(ancho, y, fondo)], [p(-ancho, y, atras), p(-ancho, y, fondo)], [p(ancho, y, atras), p(ancho, y, fondo)],
      ]),
      ...pasos(atras, fondo).map((z): [Punto, Punto] => [p(-ancho, suelo, z), p(ancho, suelo, z)]),
      [p(-ancho, techo, fondo), p(ancho, techo, fondo)],
    ],
  }
}
/** La sala de Gridshot y Microshot, en las mismas unidades que sus cabezas. */
export const SALA_BOLAS = crearSala({ ancho: 16, suelo: -6, techo: 9, fondo: 13, atras: -10 })

export function dibujarSala(v: Vista, sala: Sala) {
  const { ctx, colores, camara, focal: f, ancho } = v
  for (const { color, puntos } of sala.caras) {
    ctx.fillStyle = colores[color]
    rellenar(v, puntos)
  }
  ctx.strokeStyle = colores.linea
  ctx.lineWidth = Math.max(1, ancho / 1600)
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  for (const [i, j] of sala.lineas) {
    let [a, b] = [aCamara(i, camara), aCamara(j, camara)]
    if (a.z <= CERCA && b.z <= CERCA) continue
    if (a.z <= CERCA) a = corte(a, b)
    if (b.z <= CERCA) b = corte(b, a)
    ctx.moveTo((f * a.x) / a.z, (-f * a.y) / a.z)
    ctx.lineTo((f * b.x) / b.z, (-f * b.y) / b.z)
  }
  ctx.stroke()
  ctx.globalAlpha = 1
}

export interface Destello { celda: number; desde: number }
const MS_DESTELLO = 220

/** Las cabezas de Gridshot y Microshot: redondas y del tamaño de siempre, para que las marcas sigan siendo comparables. */
export function dibujarBolas({ ctx, colores, camara, focal: f, ancho }: Vista, partida: PartidaAim, destellos: readonly Destello[], ahora: number) {
  const { radio } = MODOS_AIM[partida.modo]
  for (const celda of partida.celdas) {
    const e = silueta(centroCelda(partida.modo, celda), radio, camara, f)
    if (!e) continue
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(e.x, e.y, e.radioX, e.radioY, e.angulo, 0, 2 * Math.PI)
    ctx.fillStyle = colores.rojo
    ctx.fill()
    // Casco: la mandíbula, la cresta y la visera, recortados por la silueta.
    ctx.clip()
    const r = e.radioY
    ctx.translate(e.x, e.y)
    ctx.fillStyle = mezcla(colores.rojo, colores.fondo, 0.3)
    ctx.fillRect(-r * 0.42, r * 0.45, r * 0.84, r)
    ctx.fillRect(-r * 0.09, -r * 1.2, r * 0.18, r * 0.75)
    ctx.fillStyle = colores.fondo
    ctx.beginPath()
    ctx.moveTo(-r * 0.86, -r * 0.34)
    ctx.lineTo(r * 0.86, -r * 0.34)
    ctx.lineTo(r * 0.7, r * 0.24)
    ctx.lineTo(-r * 0.7, r * 0.24)
    ctx.fill()
    ctx.fillStyle = colores.hueso
    ctx.fillRect(-r * 0.6, -r * 0.15, r * 1.2, r * 0.2)
    ctx.restore()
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
