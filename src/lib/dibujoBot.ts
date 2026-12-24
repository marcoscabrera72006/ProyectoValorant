import { TIEMPOS_TRIGGER } from '../data/entreno'
import type { Punto } from './aim'
import { ALTO_BOT, DETALLES, SILUETA, type Contorno, type Material, type Zona } from './bot'
import { crearSala, enPantalla, mezcla, rellenar, type Paleta, type Vista } from './escenaAim'
import { piesEn, reglasOleada, type PartidaFlicks } from './flicks'
import { GALERIA, puntoBot, SUELO } from './galeria'
import type { EventoBots, PartidaTrigger } from './trigger'

/** Dibujo de los bots y de lo que pasa al dispararles. Las formas salen de bot.ts, que es también lo que se comprueba. */

export const SALA_BOTS = crearSala(GALERIA)

/** En reposo está apagado; el aviso lo enciende en ámbar y, activo, va en rojo. */
type Animo = 'reposo' | 'aviso' | 'activo'
interface Tintas { borde: string; luz: string; materiales: Record<Material, string> }

const tintasPorPaleta = new WeakMap<Paleta, Record<Animo, Tintas>>()
function tintas(c: Paleta): Record<Animo, Tintas> {
  const hechas = tintasPorPaleta.get(c)
  if (hechas) return hechas
  const crear = (borde: string, luz: string, claro: number): Tintas => ({
    borde, luz,
    materiales: {
      casco: mezcla(c.linea, c.gris, claro), chapa: mezcla(c.linea, c.gris, claro * 0.8), malla: mezcla(c.linea, c.gris, claro * 0.28),
      oscuro: mezcla(c.fondo, c.linea, 0.45), canto: mezcla(c.linea, c.hueso, claro * 0.85), luz,
    },
  })
  const nuevas = {
    reposo: crear(mezcla(c.fondo, c.linea, 0.8), mezcla(c.linea, c.gris, 0.35), 0.25),
    aviso: crear(mezcla(c.linea, c.ambar, 0.5), c.ambar, 0.45),
    activo: crear(c.rojo, c.rojo, 0.75),
  }
  tintasPorPaleta.set(c, nuevas)
  return nuevas
}

/** Lo mismo, metido `grosor` metros hacia dentro: deja a la vista un filo sin agrandar la silueta. */
function encoger(puntos: Contorno, grosor: number): Contorno {
  const [cu, cv] = [0, 1].map((i) => puntos.reduce((n, p) => n + p[i], 0) / puntos.length)
  return puntos.map(([u, v]) => {
    const lejos = Math.hypot(u - cu, v - cv)
    const k = Math.max(0, 1 - (grosor * 1.4) / lejos)
    return [cu + (u - cu) * k, cv + (v - cv) * k] as const
  })
}
const INTERIORES = SILUETA.map((p) => encoger(p.puntos, 0.011))

interface Aspecto {
  animo: Animo
  /** De 0 a 1. */
  opacidad?: number
  /** Zona recién alcanzada y cuánto brilla, de 0 a 1. */
  destello?: { zona: Zona; fuerza: number }
  /** Se desmonta al caer: de 0 a 1. */
  caida?: number
}

function dibujarBot(v: Vista, pies: Punto, { animo, opacidad = 1, destello, caida = 0 }: Aspecto) {
  const { ctx, colores } = v
  const t = tintas(colores)[animo]
  const color = (base: string, zona: Zona) =>
    (destello?.zona === zona ? mezcla(base, zona === 'HEAD' ? colores.hueso : colores.gris, destello.fuerza) : base)
  // Al caer, cada pieza se va hacia un lado como una imagen que se corta.
  const pintar = (puntos: Contorno, i: number) => {
    const desvio = caida * 0.45 * Math.sin(i * 2.4 + 1)
    rellenar(v, puntos.map(([a, b]) => puntoBot(pies, a + desvio, b * (1 - caida * 0.12))))
  }
  ctx.globalAlpha = opacidad * (1 - caida)
  SILUETA.forEach((pieza, i) => {
    ctx.fillStyle = color(t.borde, pieza.zona)
    pintar(pieza.puntos, i)
    ctx.fillStyle = color(t.materiales[pieza.material], pieza.zona)
    pintar(INTERIORES[i], i)
  })
  for (const d of DETALLES) {
    ctx.fillStyle = d.material === 'luz' ? t.luz : color(t.materiales[d.material], d.zona)
    pintar(d.puntos, d.zona === 'HEAD' ? SILUETA.length - 1 : 6)
  }
  ctx.globalAlpha = 1
}

/** Donde pisa: una plataforma fina, tan ancha como su recorrido. En el suelo, solo su sombra. */
function dibujarPlataforma(v: Vista, { x, y, z }: Punto, amplitud: number) {
  const { ctx, colores } = v
  const lado = amplitud + 0.42
  const tapa = (alto: number) => [[-lado, -0.3], [lado, -0.3], [lado, 0.3], [-lado, 0.3]].map(([dx, dz]) => ({ x: x + dx, y: alto, z: z + dz }))
  if (y <= SUELO) {
    ctx.globalAlpha = 0.45
    ctx.fillStyle = colores.fondo
    rellenar(v, tapa(SUELO))
    ctx.globalAlpha = 1
    return
  }
  ctx.fillStyle = mezcla(colores.fondo, colores.linea, 0.5)
  rellenar(v, tapa(y > 0 ? y - 0.12 : y))
  ctx.fillStyle = colores.linea
  rellenar(v, [[-lado, 0], [lado, 0], [lado, -0.12], [-lado, -0.12]].map(([dx, dy]) => ({ x: x + dx, y: y + dy, z: z - 0.3 })))
}

/** El escudo de Trigger: tapa a medias al bot en reposo y desaparece de golpe al activarse. */
function dibujarEscudo(v: Vista, pies: Punto, aviso: number | null) {
  const { ctx, colores } = v
  const marco: Contorno = [[-0.46, 0.02], [0.46, 0.02], [0.5, 0.4], [0.5, 1.62], [0.3, 1.98], [-0.3, 1.98], [-0.5, 1.62], [-0.5, 0.4]]
  const pintar = (puntos: Contorno) => rellenar(v, puntos.map(([a, b]) => puntoBot(pies, a, b)))
  ctx.globalAlpha = aviso === null ? 0.62 : 0.5
  ctx.fillStyle = aviso === null ? mezcla(colores.fondo, colores.linea, 0.7) : mezcla(colores.linea, colores.ambar, 0.18)
  pintar(marco)
  // Las franjas laten en el aviso, sin decir cuánto queda.
  ctx.globalAlpha = aviso === null ? 0.55 : 0.55 + 0.45 * Math.sin(aviso / 45)
  ctx.fillStyle = aviso === null ? colores.gris : colores.ambar
  pintar([[-0.46, 0.02], [0.46, 0.02], [0.464, 0.06], [-0.464, 0.06]])
  pintar([[-0.3, 1.98], [0.3, 1.98], [0.33, 1.93], [-0.33, 1.93]])
  for (const lado of [-1, 1]) pintar([[0.5 * lado, 0.4], [0.5 * lado, 1.62], [0.465 * lado, 1.6], [0.465 * lado, 0.42]])
  ctx.globalAlpha = 1
}

// ---------------------------------------------------------------------------
// Efectos: lo que deja cada disparo durante un momento
// ---------------------------------------------------------------------------
export interface Efecto extends EventoBots { desde: number; modo: 'Trigger' | 'Flicks'; pies: Punto | null; zona: Zona | null }
export const MS_EFECTO = 850
const MS_CAIDA = 260

const parteDe = (e: Efecto, ahora: number, dura: number) => (ahora - e.desde) / dura

function dibujarEfecto(v: Vista, e: Efecto, ahora: number, quieto: boolean) {
  const parte = parteDe(e, ahora, MS_EFECTO)
  const en = enPantalla(v, e.en)
  if (parte < 0 || parte >= 1 || !en) return
  const { ctx, colores, alto } = v
  const u = Math.max(1, alto / 700)
  const acierto = e.tipo === 'cabeza' || e.tipo === 'cuerpo'
  const golpe = Math.min(1, (ahora - e.desde) / 240)

  ctx.lineCap = 'butt'
  if (golpe < 1 && (acierto || e.tipo === 'fallo')) {
    // Chispas en la cabeza, unas pocas en el cuerpo y un aspa al fallar.
    const rayos = e.tipo === 'cabeza' ? 12 : e.tipo === 'cuerpo' ? 5 : 4
    const [cerca, lejos] = e.tipo === 'fallo' ? [3, 8] : [6 + 22 * golpe, 12 + 36 * golpe]
    ctx.globalAlpha = (1 - golpe) * (e.tipo === 'cuerpo' ? 0.7 : 1)
    ctx.lineWidth = (e.tipo === 'cabeza' ? 2.5 : 2) * u
    for (let i = 0; i < rayos; i++) {
      const a = ((i + (e.tipo === 'fallo' ? 0.5 : 0.25)) / rayos) * 2 * Math.PI
      ctx.strokeStyle = e.tipo === 'cabeza' && i % 2 ? colores.rojo : colores.hueso
      ctx.beginPath()
      ctx.moveTo(en.x + Math.cos(a) * cerca * u, en.y + Math.sin(a) * cerca * u)
      ctx.lineTo(en.x + Math.cos(a) * lejos * u, en.y + Math.sin(a) * lejos * u)
      ctx.stroke()
    }
  }
  if (e.modo === 'Trigger' && acierto && golpe < 1) {
    // Trigger perfecto: un rombo que se abre desde el impacto.
    const r = (14 + 70 * golpe) * u
    ctx.globalAlpha = 1 - golpe
    ctx.strokeStyle = colores.verde
    ctx.lineWidth = 3 * u
    ctx.beginPath()
    ctx.moveTo(en.x, en.y - r); ctx.lineTo(en.x + r, en.y); ctx.lineTo(en.x, en.y + r); ctx.lineTo(en.x - r, en.y)
    ctx.closePath()
    ctx.stroke()
  }

  const { texto, detalle, color, tamano } = rotulo(e, colores)
  const subida = quieto ? 0 : 22 * parte * u
  const y = en.y - (acierto ? 26 : e.tipo === 'fallo' ? 20 : 40) * u - subida
  ctx.globalAlpha = Math.min(1, (1 - parte) * 2.5)
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  const escribir = (t: string, px: number, yy: number, tinta: string) => {
    ctx.font = `700 ${Math.round(px * u)}px ${colores.titulo}`
    ctx.lineWidth = Math.max(3, px * u * 0.16)
    ctx.strokeStyle = colores.fondo
    ctx.strokeText(t, en.x, yy)
    ctx.fillStyle = tinta
    ctx.fillText(t, en.x, yy)
  }
  if (detalle) escribir(detalle, tamano * 0.72, y, colores.hueso)
  escribir(texto, tamano, y - (detalle ? tamano * 0.8 * u : 0), color)
  ctx.globalAlpha = 1
}

const signo = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '')
function rotulo(e: Efecto, c: Paleta): { texto: string; detalle: string; color: string; tamano: number } {
  const donde = e.tipo === 'cabeza' ? 'HS' : 'CUERPO'
  switch (e.tipo) {
    case 'cabeza': case 'cuerpo':
      return e.modo === 'Trigger'
        ? { texto: '¡TRIGGER PERFECTO!', detalle: `${Math.round(e.ms ?? 0)} ms${(e.ms ?? 0) < TIEMPOS_TRIGGER.reaccionMinima ? ' (de suerte)' : ''} · ${donde} · ${signo(e.puntos)}`, color: e.tipo === 'cabeza' ? c.rojo : c.verde, tamano: 34 }
        : { texto: `${donde} ${signo(e.puntos)}`, detalle: '', color: e.tipo === 'cabeza' ? c.rojo : c.gris, tamano: e.tipo === 'cabeza' ? 26 : 19 }
    case 'fallo': return { texto: `FALLO ${signo(e.puntos)}`, detalle: '', color: c.gris, tamano: 18 }
    case 'anticipado': return { texto: '¡DEMASIADO PRONTO!', detalle: `${e.ms} ms antes ${signo(e.puntos)}`, color: c.ambar, tamano: 30 }
    case 'tardio': case 'expirado': return { texto: '¡DEMASIADO TARDE!', detalle: '', color: c.gris, tamano: 30 }
  }
}

// ---------------------------------------------------------------------------
// Cada modo
// ---------------------------------------------------------------------------
/** `ms` es el tiempo de juego y `ahora` el del reloj, que sigue corriendo en las pausas. */
export function dibujarBots(v: Vista, p: PartidaTrigger | PartidaFlicks, efectos: readonly Efecto[], ms: number, ahora: number, quieto: boolean) {
  if (p.modo === 'Trigger') dibujarTrigger(v, p, efectos, ms, ahora)
  else dibujarFlicks(v, p, efectos, ms, ahora)
  for (const e of efectos) dibujarEfecto(v, e, ahora, quieto)
}

function dibujarTrigger(v: Vista, p: PartidaTrigger, efectos: readonly Efecto[], ms: number, ahora: number) {
  dibujarPlataforma(v, p.pies, 0)
  const ultimo = efectos.at(-1)
  switch (p.estado) {
    case 'WAITING': dibujarBot(v, p.pies, { animo: 'reposo' }); dibujarEscudo(v, p.pies, null); return
    case 'WARNING': dibujarBot(v, p.pies, { animo: 'aviso' }); dibujarEscudo(v, p.pies, ms - p.desde); return
    case 'ACTIVE': dibujarBot(v, p.pies, { animo: 'activo' }); return
    case 'HIT': {
      const caida = ultimo ? parteDe(ultimo, ahora, MS_CAIDA) : 1
      if (caida < 1 && ultimo?.zona) dibujarBot(v, p.pies, { animo: 'activo', caida: Math.max(0, caida), destello: { zona: ultimo.zona, fuerza: 1 - caida } })
      return
    }
    case 'MISS': dibujarBot(v, p.pies, { animo: 'activo', opacidad: 0.5 }); return
    default: dibujarBot(v, p.pies, { animo: 'reposo', opacidad: 0.7 }); dibujarEscudo(v, p.pies, null)
  }
}

function dibujarFlicks(v: Vista, p: PartidaFlicks, efectos: readonly Efecto[], ms: number, ahora: number) {
  const vidaEntera = reglasOleada(p, p.oleada).golpes
  const golpeado = efectos.findLast((e) => e.zona && !e.abatido && parteDe(e, ahora, 140) < 1)
  // De lejos a cerca, para que lo de delante tape a lo de detrás.
  for (const b of [...p.bots].sort((x, y) => y.pies.z - x.pies.z)) {
    const pies = piesEn(b, ms)
    dibujarPlataforma(v, b.pies, b.amplitud)
    const suyo = golpeado?.pies && Math.abs(golpeado.pies.x - pies.x) < 0.6 && golpeado.pies.z === pies.z
    dibujarBot(v, pies, { animo: 'activo', destello: suyo ? { zona: 'BODY', fuerza: 1 - parteDe(golpeado, ahora, 140) } : undefined })
    if (b.vida < vidaEntera) dibujarVida(v, pies, b.vida / vidaEntera)
  }
  for (const e of efectos) {
    const caida = parteDe(e, ahora, MS_CAIDA)
    if (e.abatido && e.pies && e.zona && caida >= 0 && caida < 1)
      dibujarBot(v, e.pies, { animo: 'activo', caida, destello: { zona: e.zona, fuerza: 1 - caida } })
  }
}

/** Solo sale en los que ya han recibido algún impacto. */
function dibujarVida(v: Vista, pies: Punto, parte: number) {
  const barra = (de: number, a: number): Contorno => [[de, ALTO_BOT + 0.1], [a, ALTO_BOT + 0.1], [a, ALTO_BOT + 0.16], [de, ALTO_BOT + 0.16]]
  const pintar = (puntos: Contorno) => rellenar(v, puntos.map(([a, b]) => puntoBot(pies, a, b)))
  v.ctx.fillStyle = v.colores.fondo
  pintar(barra(-0.25, 0.25))
  v.ctx.fillStyle = v.colores.hueso
  pintar(barra(-0.25, -0.25 + 0.5 * parte))
}
