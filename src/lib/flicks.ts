import { FLICKS, VELOCIDADES } from '../data/entreno'
import type { Dificultad, Movimiento, VelocidadStrafe } from '../types'
import type { Punto } from './aim'
import { cabe, GALERIA, gradosEntre, huecoDe, sePisan, SUELO, zonaTocada, type Hueco, type Limites } from './galeria'
import { conError, conImpacto, MARCADOR_VACIO, PUNTOS_BOT, type Marcador } from './marcador'
import { enElFondo, puntoDelRayo, type EventoBots, type Momento } from './trigger'

/**
 * Flicks: velocidad de desplazamiento y puntería. Salen oleadas de bots en sitios al azar y hay que ir de uno a
 * otro. Aquí no hay ventana de reacción ni disparos anticipados: eso es de Trigger. Lógica pura, como trigger.ts.
 */
export interface BotFlick {
  id: number
  /** El centro de su recorrido. */
  pies: Punto
  /** Metros a cada lado. 0 si está quieto. */
  amplitud: number
  velocidad: number
  /** En qué punto del vaivén empieza, de 0 a 1. */
  fase: number
  /** Impactos en el cuerpo que le quedan. */
  vida: number
}
export interface AjustesFlicks { dificultad: Dificultad; movimiento: Movimiento; velocidad: VelocidadStrafe }
export interface PartidaFlicks extends AjustesFlicks {
  modo: 'Flicks'
  oleada: number
  bots: BotFlick[]
  /** Bots abatidos en toda la sesión. */
  abatidos: number
  /** Desde cuándo se mide el próximo bot y hacia dónde se miraba. `null` tras una pausa: ese no se mide. */
  medida: { ms: number; rayo: Punto } | null
  /** Con la oleada acabada, cuándo sale la siguiente. */
  siguiente: number | null
  marcador: Marcador
}

const ENTRE_OLEADAS = 450
const ALTURAS = [0, 0, 1.1, 2.2, 3.3]
const INTENTOS = 40
const entre = (a: number, b: number, azar: () => number) => a + (b - a) * azar()

/** Vaivén a velocidad constante, de -1 a 1 y vuelta. */
const vaiven = (t: number) => 1 - 4 * Math.abs((t - Math.floor(t)) - 0.5)
/** Dónde está un bot en ese momento. */
export function piesEn(b: BotFlick, ms: number): Punto {
  if (!b.amplitud) return b.pies
  return { ...b.pies, x: b.pies.x + b.amplitud * vaiven(b.fase + (ms / 1000) * (b.velocidad / (4 * b.amplitud))) }
}

/** Lo que exige una oleada: cada una es algo más difícil que la anterior, hasta la undécima. */
export function reglasOleada({ dificultad, movimiento, velocidad }: AjustesFlicks, oleada: number) {
  const r = FLICKS[dificultad]
  const p = Math.min(oleada - 1, 10) / 10
  return {
    bots: r.bots + (p >= 0.5 ? 1 : 0),
    distancia: [r.distancia[0], r.distancia[1] * (1 + 0.15 * p)] as const,
    apertura: r.apertura * (1 + 0.15 * p),
    golpes: Math.min(5, r.golpes + Math.floor(p * 2)),
    velocidad: movimiento === 'Strafe' ? VELOCIDADES[velocidad].metros * r.ritmo * (1 + 0.4 * p) : 0,
  }
}

interface Puesto { bot: BotFlick; hueco: Hueco }

/** Intenta colocar toda la oleada. Los que no encuentran sitio se quedan fuera. */
function intentarOleada(ajustes: AjustesFlicks, oleada: number, limites: Limites, azar: () => number): Puesto[] {
  const { bots: cuantos, distancia, apertura, golpes, velocidad } = reglasOleada(ajustes, oleada)
  const [cerca, lejos] = [Math.min(distancia[0], limites.lejos * 0.6), Math.min(distancia[1], limites.lejos)]
  const puestos: Puesto[] = []
  for (let id = 0; id < cuantos; id++) {
    for (let i = 0; i < 2 * INTENTOS; i++) {
      // Si no hay manera, se prueba algo más abierto, más lejos y con recorridos cortos, que ocupan menos.
      const apuro = Math.max(0, i / INTENTOS - 1)
      const z = entre(cerca + (lejos - cerca) * 0.6 * apuro, lejos, azar)
      const lado = apertura * (1 + apuro)
      const x = Math.tan((entre(-lado, lado, azar) * Math.PI) / 180) * z
      const pies = { x, y: SUELO + ALTURAS[Math.floor(azar() * ALTURAS.length)], z }
      const amplitud = velocidad ? entre(0.7, 2.2 - 1.3 * apuro, azar) : 0
      const hueco = huecoDe(pies, amplitud)
      if (Math.abs(x) + amplitud > GALERIA.ancho - 1.5 || !cabe(hueco, limites) || puestos.some((p) => sePisan(p.hueco, hueco))) continue
      puestos.push({ hueco, bot: { id: oleada * 10 + id, pies, amplitud, velocidad, fase: azar(), vida: golpes } })
      break
    }
  }
  return puestos
}

/** Bots de una oleada: enteros dentro del campo, con todo su recorrido, y sin pisarse en la imagen. */
export function colocarOleada(ajustes: AjustesFlicks, oleada: number, limites: Limites, azar: () => number): BotFlick[] {
  const { bots: cuantos, golpes } = reglasOleada(ajustes, oleada)
  let mejor: Puesto[] = []
  for (let i = 0; i < 6 && mejor.length < cuantos; i++) {
    const otra = intentarOleada(ajustes, oleada, limites, azar)
    if (otra.length > mejor.length) mejor = otra
  }
  if (mejor.length) return mejor.map((p) => p.bot)
  // En un campo minúsculo no cabe ninguno: sale uno quieto y de frente, a la distancia a la que se ve entero.
  const z = Math.max(8, -SUELO / (limites.y * 0.85))
  return [{ id: oleada * 10, pies: { x: 0, y: SUELO, z }, amplitud: 0, velocidad: 0, fase: 0, vida: golpes }]
}

const conOleada = (p: PartidaFlicks, oleada: number, m: Momento): PartidaFlicks =>
  ({ ...p, oleada, bots: colocarOleada(p, oleada, m.limites, m.azar), medida: { ms: m.ms, rayo: m.rayo }, siguiente: null })

export const nuevaFlicks = (ajustes: AjustesFlicks, m: Momento): PartidaFlicks =>
  conOleada({ modo: 'Flicks', ...ajustes, oleada: 1, bots: [], abatidos: 0, medida: null, siguiente: null, marcador: MARCADOR_VACIO }, 1, m)

/** Se llama justo antes de pintar: el tiempo de cada oleada empieza en el fotograma en el que se ve. */
export const avanzarFlicks = (p: PartidaFlicks, m: Momento): PartidaFlicks =>
  p.siguiente !== null && m.ms >= p.siguiente ? conOleada(p, p.oleada + 1, m) : p

/** Bots nuevos en la misma oleada. Corta la racha, y lo ya disparado sigue contando: si no, se podría maquillar la precisión. */
export const reiniciarOleada = (p: PartidaFlicks, m: Momento): PartidaFlicks =>
  ({ ...conOleada(p, p.oleada, m), marcador: { ...p.marcador, racha: 0 } })

/** Tras una pausa el jugador ha tenido tiempo de pensar: el siguiente bot no se mide. */
export const reanudarFlicks = (p: PartidaFlicks): PartidaFlicks => ({ ...p, medida: null })

/** Si el campo encoge y algún bot se queda fuera, la oleada se vuelve a colocar sin tocar el marcador. */
export function ajustarFlicks(p: PartidaFlicks, m: Momento): PartidaFlicks {
  if (p.bots.every((b) => cabe(huecoDe(b.pies, b.amplitud), m.limites))) return p
  return { ...conOleada(p, p.oleada, m), medida: null }
}

/**
 * Resuelve un disparo hecho en `ms`. `pintado` es el momento del último fotograma: con los bots en movimiento,
 * se compara con lo que el jugador estaba viendo.
 */
export function dispararFlicks(p: PartidaFlicks, m: Momento, pintado: number): { partida: PartidaFlicks; evento: EventoBots | null } {
  // Entre oleadas no hay a qué disparar: ni suma ni resta.
  if (p.siguiente !== null) return { partida: p, evento: null }
  const tocado = p.bots
    .map((bot) => ({ bot, pies: piesEn(bot, pintado) }))
    .map((t) => ({ ...t, zona: zonaTocada(t.pies, m.rayo) }))
    .find((t) => t.zona)
  if (!tocado) {
    const marcador = conError(p.marcador, 'fallos')
    return { partida: { ...p, marcador }, evento: { tipo: 'fallo', en: enElFondo(m.rayo, 12), puntos: marcador.puntos - p.marcador.puntos } }
  }
  const { bot, pies, zona } = tocado
  const abatido = zona === 'HEAD' || bot.vida <= 1
  const ms = abatido && p.medida ? m.ms - p.medida.ms : null
  // Hasta 50 puntos más por llegar pronto: todos por debajo de medio segundo y ninguno a partir de dos.
  const rapidez = ms === null ? 0 : 50 * Math.max(0, Math.min(1, (2000 - ms) / 1500))
  const base = (zona === 'HEAD' ? PUNTOS_BOT.cabeza : 50) + rapidez
  const factor = p.movimiento === 'Strafe' ? VELOCIDADES[p.velocidad].factor : 1
  const tipo = zona === 'HEAD' ? 'cabeza' as const : 'cuerpo' as const
  const { marcador, ganados } = conImpacto(p.marcador, tipo, base * factor)
  const evento: EventoBots = { tipo, en: puntoDelRayo(pies, m.rayo), puntos: ganados, abatido, ...(ms === null ? {} : { ms }) }
  if (!abatido)
    return { evento, partida: { ...p, marcador, bots: p.bots.map((b) => (b.id === bot.id ? { ...b, vida: b.vida - 1 } : b)) } }

  const bots = p.bots.filter((b) => b.id !== bot.id)
  return {
    evento,
    partida: {
      ...p, bots, abatidos: p.abatidos + 1, medida: { ms: m.ms, rayo: m.rayo }, siguiente: bots.length ? null : m.ms + ENTRE_OLEADAS,
      marcador: ms === null || ms <= 0 ? marcador : {
        ...marcador, tiempos: [...marcador.tiempos, ms], giros: [...marcador.giros, gradosEntre(p.medida!.rayo, m.rayo) / (ms / 1000)],
      },
    },
  }
}
