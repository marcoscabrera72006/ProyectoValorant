import {
  CARTAS_CASINO,
  RAREZAS_CARTA,
  type CartaColeccionable,
  type RarezaCarta,
  type TipoSobre,
} from '../data/cartasCasino'

export const SALDO_INICIAL_CASINO = 1000
export const BONUS_DIARIO_CASINO = 300
export const RESCATE_BANCARROTA_CASINO = 100

export interface EstadoCasinoJugador {
  saldo: number
  ultimoBonusDia: string | null
  ultimoRescateDia: string | null
  cartas: Record<string, number>
  cartaDestacadaId: string | null
  sobresAbiertos: number
  gananciaNeta: number
  partidasCobradas: string[]
  bonusEntrenoSemana: string | null
}

export interface DesgloseRecompensaPartida {
  partidaId: string
  clavesCobro: string[]
  fecha: string
  rival: string
  marcador: string
  ganada: boolean
  total: number
  motivos: string[]
}

export type ColorRuleta = 'negro' | 'rojo' | 'oro'
export type LadoMoneda = 'oro' | 'negro'

export type ClaveApuestaRuleta =
  | `pleno:${number}`
  | `caballo:${string}`
  | `cuadro:${string}`
  | 'rojo'
  | 'negro'
  | 'par'
  | 'impar'
  | 'bajo'
  | 'alto'
  | 'docena1'
  | 'docena2'
  | 'docena3'

export interface OfertaTradeo {
  id: string
  dePerfilId: string
  deNombre: string
  paraPerfilId: string
  paraNombre: string
  ofreceCartaId: string
  pideCartaId: string
  creado: string
  estado: 'pendiente' | 'aceptada' | 'rechazada'
}

export type TipoSalaPvp = 'coinflip_mc' | 'duelo_coinflip' | 'duelo_guerra'
export type EstadoSalaPvp = 'abierta' | 'jugando' | 'resuelta' | 'cancelada'

export interface RondaGuerraPvp {
  creadorCartaId: string
  rivalCartaId: string
}

export interface ResultadoSalaPvp {
  hash: string
  esBot?: boolean
  rondas?: RondaGuerraPvp[]
  totalCreador?: number
  totalRival?: number
}

export interface SalaPvpCasino {
  id: string
  tipo: TipoSalaPvp
  creadorId: string
  creadorNombre: string
  creadorLado: LadoMoneda
  apuestaMc: number
  creadorCartas: string[]
  rivalId: string | null
  rivalNombre: string | null
  rivalCartas: string[]
  estado: EstadoSalaPvp
  ladoGanador: LadoMoneda | null
  ganadorId: string | null
  resultado: ResultadoSalaPvp | null
  creado: string
  resueltoEn: string | null
}

const CLAVE_SALAS_PVP = 'er_melo_casino_salas_pvp_v1'

export function calcularValorCartas(ids: readonly string[]): number {
  let total = 0
  for (const id of ids) {
    const c = CARTAS_CASINO.find((x) => x.id === id)
    if (c) total += c.valorVenta
  }
  return total
}

export function rangoValorDuelo(valorObjetivo: number): { min: number; max: number } {
  const min = Math.max(10, Math.floor(valorObjetivo * 0.8))
  const max = Math.max(min + 20, Math.ceil(valorObjetivo * 1.25))
  return { min, max }
}

export function generarHashSalaPvp(semilla: string): string {
  let h = 2166136261
  for (let i = 0; i < semilla.length; i++) {
    h ^= semilla.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `${(h >>> 0).toString(16).padStart(8, '0')}-${Math.floor(Math.random() * 0xffff)
    .toString(16)
    .padStart(4, '0')}`
}

export function cargarSalasPvpLocal(): SalaPvpCasino[] {
  try {
    const crudo = localStorage.getItem(CLAVE_SALAS_PVP)
    if (!crudo) return []
    const parsed = JSON.parse(crudo)
    return Array.isArray(parsed) ? (parsed as SalaPvpCasino[]) : []
  } catch {
    return []
  }
}

export function guardarSalasPvpLocal(salas: SalaPvpCasino[]): void {
  try {
    localStorage.setItem(CLAVE_SALAS_PVP, JSON.stringify(salas.slice(0, 40)))
  } catch {
    // sin acceso a localStorage
  }
}

export interface CartaBaraja {
  palo: '♠' | '♥' | '♦' | '♣'
  valor: 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
}

export interface ResultadoRuleta {
  numero: number
  color: ColorRuleta
  multiplicador: number
  premio: number
}

const CLAVE_STORAGE = 'er_melo_casino_v1'

export function estadoCasinoInicial(): EstadoCasinoJugador {
  return {
    saldo: SALDO_INICIAL_CASINO,
    ultimoBonusDia: null,
    ultimoRescateDia: null,
    cartas: {},
    cartaDestacadaId: null,
    sobresAbiertos: 0,
    gananciaNeta: 0,
    partidasCobradas: [],
    bonusEntrenoSemana: null,
  }
}

export function cargarEstadoCasino(perfilId: string): EstadoCasinoJugador {
  try {
    const crudo = localStorage.getItem(`${CLAVE_STORAGE}:${perfilId}`)
    if (!crudo) return estadoCasinoInicial()
    const parsed = JSON.parse(crudo) as Partial<EstadoCasinoJugador>
    return {
      saldo: typeof parsed.saldo === 'number' && Number.isFinite(parsed.saldo) ? Math.max(0, Math.floor(parsed.saldo)) : SALDO_INICIAL_CASINO,
      ultimoBonusDia: typeof parsed.ultimoBonusDia === 'string' ? parsed.ultimoBonusDia : null,
      ultimoRescateDia: typeof parsed.ultimoRescateDia === 'string' ? parsed.ultimoRescateDia : null,
      cartas: parsed.cartas && typeof parsed.cartas === 'object' ? parsed.cartas : {},
      cartaDestacadaId: typeof parsed.cartaDestacadaId === 'string' ? parsed.cartaDestacadaId : null,
      sobresAbiertos: typeof parsed.sobresAbiertos === 'number' ? Math.max(0, Math.floor(parsed.sobresAbiertos)) : 0,
      gananciaNeta: typeof parsed.gananciaNeta === 'number' && Number.isFinite(parsed.gananciaNeta) ? Math.floor(parsed.gananciaNeta) : 0,
      partidasCobradas: Array.isArray(parsed.partidasCobradas) ? parsed.partidasCobradas.filter((x): x is string => typeof x === 'string') : [],
      bonusEntrenoSemana: typeof parsed.bonusEntrenoSemana === 'string' ? parsed.bonusEntrenoSemana : null,
    }
  } catch {
    return estadoCasinoInicial()
  }
}

/**
 * Solo las partidas oficiales importadas desde Riot (con `riot_match_id`) y competitivas/scrim/torneo
 * pueden otorgar Melocoins: bloquea inventar partidas manuales o farmear Deathmatches (`Amistoso`).
 */
export function partidaElegibleRecompensa(partida: {
  riot_match_id?: string | null
  tipo?: string
}): boolean {
  if (!partida.riot_match_id || !partida.riot_match_id.trim()) return false
  return partida.tipo !== 'Amistoso'
}

/**
 * Devuelve las claves inmutables de una partida para evitar cobrarla dos veces al borrarla y re-importarla:
 * - `partida.id` (retrocompatibilidad con cobros anteriores)
 * - `riot:<riot_match_id>` (identificador inmutable de Riot, no cambia aunque se borre y re-importe)
 * - `huella:<fecha>|<mapa>|<marcador>|<k/d/a>|<agente>` (bloquea duplicados por contenido)
 */
export function clavesCobroPartida(
  partida: {
    id: string
    riot_match_id?: string | null
    fecha: string
    mapa_id?: string | null
    favor: number
    contra: number
  },
  stat: { k: number; d: number; a: number; agente?: string | null },
): string[] {
  const claves = [partida.id]
  const riotId = partida.riot_match_id?.trim().toLowerCase()
  if (riotId) claves.push(`riot:${riotId}`)
  const agente = (stat.agente ?? '').trim().toLowerCase()
  claves.push(
    `huella:${partida.fecha}|${partida.mapa_id ?? ''}|${partida.favor}-${partida.contra}|${stat.k}/${stat.d}/${stat.a}|${agente}`,
  )
  return claves
}

/** Comprueba si cualquiera de las claves de la partida ya figura como cobrada. */
export function partidaYaCobrada(claves: readonly string[], cobradas: ReadonlySet<string>): boolean {
  return claves.some((c) => cobradas.has(c))
}

/**
 * Calcula los Melocoins ganados en una partida importada según el rendimiento individual y del equipo.
 * Se evalúa exclusivamente dentro del Casino para mantener el resto de la app libre de referencias.
 */
export function calcularRecompensaPartida(
  partida: {
    id: string
    riot_match_id?: string | null
    fecha: string
    mapa_id?: string | null
    rival: string
    favor: number
    contra: number
    ot?: boolean
  },
  stat: {
    kills: number
    deaths: number
    assists: number
    agente?: string | null
    acs: number | null
    adr?: number | null
    hs_pct: number | null
    fk: number | null
    kast: number | null
  },
  esMvpEquipo: boolean,
): DesgloseRecompensaPartida {
  const motivos: string[] = ['Partida jugada (+60)']
  let total = 60

  const ganada = partida.favor > partida.contra
  if (ganada) {
    total += 110
    motivos.push('Victoria (+110)')
    if (partida.ot) {
      total += 45
      motivos.push('Victoria en OT (+45)')
    }
  } else if (partida.favor === partida.contra) {
    total += 45
    motivos.push('Empate (+45)')
  }

  const kd = stat.deaths > 0 ? stat.kills / stat.deaths : stat.kills
  if (kd >= 1.6) {
    total += 85
    motivos.push(`K/D ${kd.toFixed(2)} (+85)`)
  } else if (kd >= 1.2) {
    total += 45
    motivos.push(`K/D ${kd.toFixed(2)} (+45)`)
  }

  if (stat.kills >= 30) {
    total += 80
    motivos.push(`${stat.kills} Kills (+80)`)
  } else if (stat.kills >= 20) {
    total += 40
    motivos.push(`${stat.kills} Kills (+40)`)
  }

  if (stat.assists >= 8) {
    total += 30
    motivos.push(`${stat.assists} Asistencias (+30)`)
  }

  if (stat.acs !== null && stat.acs > 150) {
    const bonoAcs = Math.min(80, Math.floor((stat.acs - 150) / 4))
    if (bonoAcs > 0) {
      total += bonoAcs
      motivos.push(`ACS ${stat.acs} (+${bonoAcs})`)
    }
  }

  if (stat.adr != null) {
    if (stat.adr >= 185) {
      total += 60
      motivos.push(`ADR ${Math.round(stat.adr)} (+60)`)
    } else if (stat.adr >= 150) {
      total += 35
      motivos.push(`ADR ${Math.round(stat.adr)} (+35)`)
    }
  }

  if (stat.hs_pct !== null) {
    if (stat.hs_pct >= 35) {
      total += 60
      motivos.push(`HS ${stat.hs_pct}% (+60)`)
    } else if (stat.hs_pct >= 25) {
      total += 35
      motivos.push(`HS ${stat.hs_pct}% (+35)`)
    }
  }

  if (stat.kast !== null && stat.kast >= 75) {
    total += 40
    motivos.push(`KAST ${stat.kast}% (+40)`)
  }

  if (stat.fk !== null && stat.fk >= 3) {
    total += 35
    motivos.push(`${stat.fk} First Kills (+35)`)
  }

  if (esMvpEquipo) {
    total += 85
    motivos.push('MVP del equipo (+85)')
  }

  return {
    partidaId: partida.id,
    clavesCobro: clavesCobroPartida(partida, {
      k: stat.kills,
      d: stat.deaths,
      a: stat.assists,
      agente: stat.agente,
    }),
    fecha: partida.fecha,
    rival: partida.rival,
    marcador: `${partida.favor}-${partida.contra}`,
    ganada,
    total,
    motivos,
  }
}

export function guardarEstadoCasino(perfilId: string, estado: EstadoCasinoJugador): void {
  try {
    localStorage.setItem(`${CLAVE_STORAGE}:${perfilId}`, JSON.stringify(estado))
  } catch {
    // Ignora cuota llena de localStorage en modo privado
  }
}

/** Calcula probabilidades ponderadas por rareza aplicando el multiplicador de suerte del sobre. */
export function probabilidadesSobre(sobre: TipoSobre): Record<RarezaCarta, number> {
  const m = Math.max(1, sobre.multiplicadorSuerte)
  const reliquia = Math.min(0.012, RAREZAS_CARTA.reliquia.probabilidad * m)
  const mitica = Math.min(0.06, RAREZAS_CARTA.mitica.probabilidad * m)
  const legendaria = Math.min(0.14, RAREZAS_CARTA.legendaria.probabilidad * m)
  const epica = Math.min(0.26, RAREZAS_CARTA.epica.probabilidad * (1 + (m - 1) * 0.5))
  const rara = RAREZAS_CARTA.rara.probabilidad
  const comun = Math.max(0.05, 1 - reliquia - mitica - legendaria - epica - rara)
  return { comun, rara, epica, legendaria, mitica, reliquia }
}

/** Devuelve las cartas que pueden salir en un sobre concreto (su colección + las 3 Reliquias ★). */
export function cartasDelSobre(sobre: TipoSobre): CartaColeccionable[] {
  return CARTAS_CASINO.filter((c) => c.coleccion === sobre.id || c.coleccion === 'todas')
}

/** Sortea una carta coleccionable según las probabilidades reales del sobre y su colección. */
export function sortearCartaSobre(sobre: TipoSobre, rng: () => number = Math.random): CartaColeccionable {
  const probs = probabilidadesSobre(sobre)
  const tirada = rng()
  let acum = 0
  let rarezaElegida: RarezaCarta = 'comun'
  const orden: RarezaCarta[] = ['reliquia', 'mitica', 'legendaria', 'epica', 'rara', 'comun']
  for (const r of orden) {
    acum += probs[r]
    if (tirada <= acum) {
      rarezaElegida = r
      break
    }
  }
  const poolSobre = cartasDelSobre(sobre)
  const candidatas = poolSobre.filter((c) => c.rareza === rarezaElegida)
  const fuente = candidatas.length > 0 ? candidatas : CARTAS_CASINO.filter((c) => c.rareza === rarezaElegida)
  const idx = Math.min(fuente.length - 1, Math.floor(rng() * fuente.length))
  return fuente[idx] ?? CARTAS_CASINO[0]
}

/** Genera la tira horizontal de cartas estilo CS2 colocando la ganadora en `indiceGanador`. */
export function generarTiraSobre(
  sobre: TipoSobre,
  ganadora: CartaColeccionable,
  total = 42,
  indiceGanador = 34,
  rng: () => number = Math.random,
): CartaColeccionable[] {
  const tira: CartaColeccionable[] = []
  for (let i = 0; i < total; i++) {
    tira.push(i === indiceGanador ? ganadora : sortearCartaSobre(sobre, rng))
  }
  return tira
}

// ── Coinflip ──────────────────────────────────────────────────────────────────

export function resolverCoinflip(
  apuesta: number,
  eleccion: LadoMoneda,
  rng: () => number = Math.random,
): { resultado: LadoMoneda; gana: boolean; premio: number } {
  const resultado: LadoMoneda = rng() < 0.5 ? 'oro' : 'negro'
  const gana = resultado === eleccion
  return { resultado, gana, premio: gana ? apuesta * 2 : 0 }
}

// ── Ruleta estilo CS (0 = Oro x14, 1..7 = Rojo x2, 8..14 = Negro x2) ──────────

export const SECUENCIA_RULETA: readonly { numero: number; color: ColorRuleta }[] = [
  { numero: 0, color: 'oro' },
  { numero: 1, color: 'rojo' },
  { numero: 14, color: 'negro' },
  { numero: 2, color: 'rojo' },
  { numero: 13, color: 'negro' },
  { numero: 3, color: 'rojo' },
  { numero: 12, color: 'negro' },
  { numero: 4, color: 'rojo' },
  { numero: 11, color: 'negro' },
  { numero: 5, color: 'rojo' },
  { numero: 10, color: 'negro' },
  { numero: 6, color: 'rojo' },
  { numero: 9, color: 'negro' },
  { numero: 7, color: 'rojo' },
  { numero: 8, color: 'negro' },
]

export function resolverRuleta(
  apuesta: number,
  colorApostado: ColorRuleta,
  rng: () => number = Math.random,
): ResultadoRuleta & { indiceSecuencia: number } {
  const indiceSecuencia = Math.min(SECUENCIA_RULETA.length - 1, Math.floor(rng() * SECUENCIA_RULETA.length))
  const casilla = SECUENCIA_RULETA[indiceSecuencia]
  const multiplicador = casilla.color === 'oro' ? 14 : 2
  const gana = casilla.color === colorApostado
  return {
    numero: casilla.numero,
    color: casilla.color,
    multiplicador: gana ? multiplicador : 0,
    premio: gana ? apuesta * multiplicador : 0,
    indiceSecuencia,
  }
}

// ── Blackjack ─────────────────────────────────────────────────────────────────

const PALOS: readonly CartaBaraja['palo'][] = ['♠', '♥', '♦', '♣']
const VALORES: readonly CartaBaraja['valor'][] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export function crearBarajaMezclada(rng: () => number = Math.random): CartaBaraja[] {
  const baraja: CartaBaraja[] = []
  for (const palo of PALOS) {
    for (const valor of VALORES) {
      baraja.push({ palo, valor })
    }
  }
  for (let i = baraja.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[baraja[i], baraja[j]] = [baraja[j], baraja[i]]
  }
  return baraja
}

export function puntosManoBlackjack(mano: readonly CartaBaraja[]): number {
  let total = 0
  let ases = 0
  for (const c of mano) {
    if (c.valor === 'A') {
      total += 11
      ases += 1
    } else if (c.valor === 'K' || c.valor === 'Q' || c.valor === 'J') {
      total += 10
    } else {
      total += Number(c.valor)
    }
  }
  while (total > 21 && ases > 0) {
    total -= 10
    ases -= 1
  }
  return total
}

export function esBlackjackNatural(mano: readonly CartaBaraja[]): boolean {
  return mano.length === 2 && puntosManoBlackjack(mano) === 21
}

export function resolverManoBlackjack(
  manoJugador: readonly CartaBaraja[],
  manoCrupier: readonly CartaBaraja[],
  apuesta: number,
): { estado: 'blackjack' | 'gana' | 'empate' | 'pierde'; premio: number; texto: string } {
  const pj = puntosManoBlackjack(manoJugador)
  const pc = puntosManoBlackjack(manoCrupier)
  const bjJ = esBlackjackNatural(manoJugador)
  const bjC = esBlackjackNatural(manoCrupier)

  if (pj > 21) return { estado: 'pierde', premio: 0, texto: `Te pasaste (${pj}). Gana la mesa.` }
  if (bjJ && !bjC) return { estado: 'blackjack', premio: Math.floor(apuesta * 2.5), texto: '¡BLACKJACK NATURAL! Pago 3:2.' }
  if (bjC && !bjJ) return { estado: 'pierde', premio: 0, texto: 'La mesa tiene Blackjack natural.' }
  if (pc > 21) return { estado: 'gana', premio: apuesta * 2, texto: `La mesa se pasa (${pc}). ¡Ganas!` }
  if (pj > pc) return { estado: 'gana', premio: apuesta * 2, texto: `Ganas ${pj} contra ${pc}.` }
  if (pj === pc) return { estado: 'empate', premio: apuesta, texto: `Empate a ${pj}. Recuperas la apuesta.` }
  return { estado: 'pierde', premio: 0, texto: `Pierdes ${pj} contra ${pc}.` }
}

// ── Ruleta Europea Real (0..36) ───────────────────────────────────────────────

export const ROJOS_RULETA_REAL = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])

export const ORDEN_RUEDA_EUROPEA: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]

export function colorNumeroEuropeo(n: number): 'verde' | 'rojo' | 'negro' {
  if (n === 0) return 'verde'
  return ROJOS_RULETA_REAL.has(n) ? 'rojo' : 'negro'
}

export function calcularPremioRuletaEuropea(
  apuestas: Partial<Record<ClaveApuestaRuleta, number>>,
  numero: number,
): number {
  const color = colorNumeroEuropeo(numero)
  let premio = 0

  for (const [clave, monto] of Object.entries(apuestas)) {
    if (!monto || monto <= 0) continue
    if (clave.startsWith('pleno:')) {
      const n = Number(clave.slice(6))
      if (n === numero) premio += monto * 36
    } else if (clave.startsWith('caballo:')) {
      const nums = clave.slice(8).split('-').map(Number)
      if (nums.includes(numero)) premio += monto * 18
    } else if (clave.startsWith('cuadro:')) {
      const nums = clave.slice(7).split('-').map(Number)
      if (nums.includes(numero)) premio += monto * 9
    } else if (clave === 'rojo' && color === 'rojo') {
      premio += monto * 2
    } else if (clave === 'negro' && color === 'negro') {
      premio += monto * 2
    } else if (clave === 'par' && numero > 0 && numero % 2 === 0) {
      premio += monto * 2
    } else if (clave === 'impar' && numero > 0 && numero % 2 === 1) {
      premio += monto * 2
    } else if (clave === 'bajo' && numero >= 1 && numero <= 18) {
      premio += monto * 2
    } else if (clave === 'alto' && numero >= 19 && numero <= 36) {
      premio += monto * 2
    } else if (clave === 'docena1' && numero >= 1 && numero <= 12) {
      premio += monto * 3
    } else if (clave === 'docena2' && numero >= 13 && numero <= 24) {
      premio += monto * 3
    } else if (clave === 'docena3' && numero >= 25 && numero <= 36) {
      premio += monto * 3
    }
  }

  return premio
}

/** Devuelve el número elegido junto a `radio` vecinos a izquierda y derecha en la rueda europea. */
export function vecinosRueda(numero: number, radio: number): number[] {
  const n = ORDEN_RUEDA_EUROPEA.length
  const idx = ORDEN_RUEDA_EUROPEA.indexOf(numero)
  if (idx === -1) return [numero]
  const res: number[] = []
  for (let d = -radio; d <= radio; d++) {
    res.push(ORDEN_RUEDA_EUROPEA[(idx + d + n) % n])
  }
  return res
}

export const SECTORES_RULETA = {
  voisins: [22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25],
  tiers: [27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33],
  orphelins: [1, 20, 14, 31, 9, 17, 34, 6],
} as const

// ── Duelo de Cartas (Coinflip y Guerra estilo CS) ─────────────────────────────

/** Elige cartas del catálogo cuyo valor total se acerque al valor apostado por el jugador. */
export function generarBoteRival(valorObjetivo: number, rng: () => number = Math.random): CartaColeccionable[] {
  const resultado: CartaColeccionable[] = []
  let restante = Math.max(35, valorObjetivo)
  const ordenadas = [...CARTAS_CASINO].sort((a, b) => b.valorVenta - a.valorVenta)

  for (let intento = 0; intento < 6 && restante >= 35; intento++) {
    const candidatas = ordenadas.filter((c) => c.valorVenta <= restante * 1.15)
    const pool = candidatas.length > 0 ? candidatas.slice(0, Math.min(4, candidatas.length)) : [ordenadas[ordenadas.length - 1]]
    const elegida = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]
    resultado.push(elegida)
    restante -= elegida.valorVenta
  }

  return resultado.length > 0 ? resultado : [CARTAS_CASINO[0]]
}

// ── Tradeo de Cartas (Contrato de mejora + Intercambio P2P) ───────────────────

export function siguienteRareza(rareza: RarezaCarta): RarezaCarta | null {
  if (rareza === 'comun') return 'rara'
  if (rareza === 'rara') return 'epica'
  if (rareza === 'epica') return 'legendaria'
  if (rareza === 'legendaria') return 'mitica'
  if (rareza === 'mitica') return 'reliquia'
  return null
}

export function ejecutarContratoMejora(
  rarezaOrigen: RarezaCarta,
  rng: () => number = Math.random,
): CartaColeccionable | null {
  const destino = siguienteRareza(rarezaOrigen)
  if (!destino) return null
  const candidatas = CARTAS_CASINO.filter((c) => c.rareza === destino)
  if (candidatas.length === 0) return null
  return candidatas[Math.min(candidatas.length - 1, Math.floor(rng() * candidatas.length))]
}

const CLAVE_TRADEOS = 'er_melo_casino_tradeos_v1'

export function cargarOfertasTradeo(): OfertaTradeo[] {
  try {
    const crudo = localStorage.getItem(CLAVE_TRADEOS)
    if (!crudo) return []
    const arr = JSON.parse(crudo)
    return Array.isArray(arr) ? (arr as OfertaTradeo[]) : []
  } catch {
    return []
  }
}

export function guardarOfertasTradeo(ofertas: OfertaTradeo[]): void {
  try {
    localStorage.setItem(CLAVE_TRADEOS, JSON.stringify(ofertas))
  } catch {
    // Ignora cuota llena
  }
}

// ── Minas de Radianita 5×5 (RTP equilibrado 97.0 %) ───────────────────────────

export const TOTAL_CASILLAS_MINAS = 25

/**
 * Calcula el multiplicador justo con ventaja de la casa del 3 % (RTP 97 %) tras abrir `aciertos`
 * casillas seguras en un tablero de 25 casillas con `minas` Spikes ocultas.
 */
export function multiplicadorMinas(minas: number, aciertos: number, total = TOTAL_CASILLAS_MINAS): number {
  const m = Math.max(1, Math.min(total - 1, Math.floor(minas)))
  const k = Math.max(0, Math.min(total - m, Math.floor(aciertos)))
  if (k === 0) return 1
  let probSupervivencia = 1
  for (let i = 0; i < k; i++) {
    probSupervivencia *= (total - m - i) / (total - i)
  }
  const crudo = 0.97 / probSupervivencia
  return Math.max(1.01, Math.floor(crudo * 100) / 100)
}

/** Genera un tablero aleatorio de 25 posiciones con `minas` Spikes (`true` = Spike, `false` = Radianita). */
export function generarTableroMinas(
  minas: number,
  total = TOTAL_CASILLAS_MINAS,
  rng: () => number = Math.random,
): boolean[] {
  const m = Math.max(1, Math.min(total - 1, Math.floor(minas)))
  const tablero = Array.from({ length: total }, (_, i) => i < m)
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = tablero[i]
    tablero[i] = tablero[j]
    tablero[j] = tmp
  }
  return tablero
}

// ── Plinko Táctico (RTP equilibrado 95.8 % – 97.2 % en las 9 configuraciones) ─

export type FilasPlinko = 8 | 12 | 16
export type RiesgoPlinko = 'bajo' | 'medio' | 'alto'

export const MULTIPLICADORES_PLINKO: Record<FilasPlinko, Record<RiesgoPlinko, readonly number[]>> = {
  8: {
    bajo: [5.6, 2.1, 1.1, 1.0, 0.4, 1.0, 1.1, 2.1, 5.6],
    medio: [13, 3, 1.3, 0.65, 0.4, 0.65, 1.3, 3, 13],
    alto: [28, 3.8, 1.45, 0.3, 0.2, 0.3, 1.45, 3.8, 28],
  },
  12: {
    bajo: [10, 3, 1.6, 1.4, 1.1, 0.95, 0.5, 0.95, 1.1, 1.4, 1.6, 3, 10],
    medio: [33, 11, 4, 2, 1.05, 0.58, 0.3, 0.58, 1.05, 2, 4, 11, 33],
    alto: [110, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 110],
  },
  16: {
    bajo: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 0.95, 0.5, 0.95, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
    medio: [110, 41, 10, 5, 3, 1.45, 0.95, 0.5, 0.3, 0.5, 0.95, 1.45, 3, 5, 10, 41, 110],
    alto: [420, 110, 25, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 25, 110, 420],
  },
}

/** Simula la caída binomial 50/50 de un orbe por `filas` niveles de clavijas. */
export function sortearCaidaPlinko(
  filas: FilasPlinko,
  riesgo: RiesgoPlinko,
  rng: () => number = Math.random,
): { pasos: (-1 | 1)[]; indiceCubeta: number; multiplicador: number } {
  const pasos: (-1 | 1)[] = []
  let derechas = 0
  for (let i = 0; i < filas; i++) {
    const dir: -1 | 1 = rng() < 0.5 ? -1 : 1
    if (dir === 1) derechas += 1
    pasos.push(dir)
  }
  const tabla = MULTIPLICADORES_PLINKO[filas][riesgo]
  const mult = tabla[derechas] ?? 1
  return { pasos, indiceCubeta: derechas, multiplicador: mult }
}

/** Calcula el RTP teórico exacto de una configuración de Plinko para auditorías y tests. */
export function rtpTeoricoPlinko(filas: FilasPlinko, riesgo: RiesgoPlinko): number {
  const tabla = MULTIPLICADORES_PLINKO[filas][riesgo]
  const totalCaminos = Math.pow(2, filas)
  let coef = 1
  let esperanza = 0
  for (let k = 0; k <= filas; k++) {
    if (k > 0) coef = (coef * (filas - k + 1)) / k
    esperanza += (coef / totalCaminos) * tabla[k]
  }
  return esperanza
}

// ── Torre de Radianita (Dragon Tower 9 pisos · RTP 97.0 %) ────────────────────

export const PISOS_TORRE = 9
export type DificultadTorre = 'facil' | 'media' | 'dificil' | 'extrema'

export const CONFIG_TORRE: Record<
  DificultadTorre,
  { nombre: string; columnas: number; trampas: number }
> = {
  facil: { nombre: 'Fácil', columnas: 4, trampas: 1 },
  media: { nombre: 'Media', columnas: 3, trampas: 1 },
  dificil: { nombre: 'Difícil', columnas: 2, trampas: 1 },
  extrema: { nombre: 'Extrema', columnas: 3, trampas: 2 },
}

export function multiplicadorTorre(dificultad: DificultadTorre, pisosSuperados: number): number {
  const k = Math.max(0, Math.min(PISOS_TORRE, Math.floor(pisosSuperados)))
  if (k === 0) return 1
  const { columnas, trampas } = CONFIG_TORRE[dificultad]
  const probPiso = (columnas - trampas) / columnas
  const crudo = 0.97 / Math.pow(probPiso, k)
  return Math.max(1.01, Math.floor(crudo * 100) / 100)
}

/** Devuelve los 9 pisos de la torre (`true` = trampa, `false` = casilla segura). */
export function generarMapaTorre(
  dificultad: DificultadTorre,
  rng: () => number = Math.random,
): boolean[][] {
  const { columnas, trampas } = CONFIG_TORRE[dificultad]
  return Array.from({ length: PISOS_TORRE }, () => {
    const fila = Array.from({ length: columnas }, (_, i) => i < trampas)
    for (let i = columnas - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = fila[i]
      fila[i] = fila[j]
      fila[j] = tmp
    }
    return fila
  })
}

// ── Dados Tácticos Over / Under (0.00 – 99.99 · RTP 97.0 %) ───────────────────

export type ModoDados = 'over' | 'under'

export function probabilidadDados(umbral: number, modo: ModoDados): number {
  const u = Math.max(2, Math.min(98, Math.round(umbral)))
  return modo === 'under' ? Math.min(96, Math.max(2, u)) : Math.min(96, Math.max(2, 100 - u))
}

export function multiplicadorDados(probPct: number): number {
  const p = Math.max(2, Math.min(96, probPct))
  return Math.max(1.01, Math.floor((97 / p) * 100) / 100)
}

export function resolverTiradaDados(
  umbral: number,
  modo: ModoDados,
  rng: () => number = Math.random,
): { tirada: number; gana: boolean; multiplicador: number; probPct: number } {
  const u = Math.max(2, Math.min(98, Math.round(umbral)))
  const probPct = probabilidadDados(u, modo)
  const umbralEfectivo = modo === 'under' ? probPct : 100 - probPct
  const centesimas = Math.min(9999, Math.floor(rng() * 10000))
  const tirada = centesimas / 100
  const gana = modo === 'under' ? tirada < umbralEfectivo : tirada >= umbralEfectivo
  return {
    tirada,
    gana,
    multiplicador: multiplicadorDados(probPct),
    probPct,
  }
}

// ── Hi-Lo Encadenado (Carta Alta / Baja · RTP 97.0 % por paso) ────────────────

const PALOS_HILO: readonly CartaBaraja['palo'][] = ['♠', '♥', '♦', '♣']
const VALORES_HILO: readonly CartaBaraja['valor'][] = [
  'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K',
]

export function ordenValorHiLo(valor: CartaBaraja['valor']): number {
  return VALORES_HILO.indexOf(valor) + 1
}

export function sortearCartaHiLo(rng: () => number = Math.random): CartaBaraja {
  const palo = PALOS_HILO[Math.min(3, Math.floor(rng() * 4))]
  const valor = VALORES_HILO[Math.min(12, Math.floor(rng() * 13))]
  return { palo, valor }
}

/**
 * Calcula las probabilidades y multiplicadores de elegir Alta o Baja desde `cartaActual`.
 * En `A` la opción alta es estrictamente Mayor (`> A`) y la baja es Igual (`= A`).
 * En `K` la opción baja es estrictamente Menor (`< K`) y la alta es Igual (`= K`).
 */
export function opcionesHiLo(cartaActual: CartaBaraja): {
  alta: { etiqueta: string; prob: number; mult: number }
  baja: { etiqueta: string; prob: number; mult: number }
} {
  const r = ordenValorHiLo(cartaActual.valor)
  if (r === 1) {
    const probAlta = 12 / 13
    const probBaja = 1 / 13
    return {
      alta: { etiqueta: 'Mayor (> A)', prob: probAlta, mult: Math.floor((0.97 / probAlta) * 100) / 100 },
      baja: { etiqueta: 'Igual (= A)', prob: probBaja, mult: Math.floor((0.97 / probBaja) * 100) / 100 },
    }
  }
  if (r === 13) {
    const probAlta = 1 / 13
    const probBaja = 12 / 13
    return {
      alta: { etiqueta: 'Igual (= K)', prob: probAlta, mult: Math.floor((0.97 / probAlta) * 100) / 100 },
      baja: { etiqueta: 'Menor (< K)', prob: probBaja, mult: Math.floor((0.97 / probBaja) * 100) / 100 },
    }
  }
  const probAlta = (14 - r) / 13
  const probBaja = r / 13
  return {
    alta: { etiqueta: 'Mayor o igual', prob: probAlta, mult: Math.floor((0.97 / probAlta) * 100) / 100 },
    baja: { etiqueta: 'Menor o igual', prob: probBaja, mult: Math.floor((0.97 / probBaja) * 100) / 100 },
  }
}

export function evaluarPasoHiLo(
  anterior: CartaBaraja,
  siguiente: CartaBaraja,
  eleccion: 'alta' | 'baja',
): { acierta: boolean; multPaso: number } {
  const r0 = ordenValorHiLo(anterior.valor)
  const r1 = ordenValorHiLo(siguiente.valor)
  const ops = opcionesHiLo(anterior)
  if (r0 === 1) {
    return {
      acierta: eleccion === 'alta' ? r1 > 1 : r1 === 1,
      multPaso: eleccion === 'alta' ? ops.alta.mult : ops.baja.mult,
    }
  }
  if (r0 === 13) {
    return {
      acierta: eleccion === 'baja' ? r1 < 13 : r1 === 13,
      multPaso: eleccion === 'alta' ? ops.alta.mult : ops.baja.mult,
    }
  }
  return {
    acierta: eleccion === 'alta' ? r1 >= r0 : r1 <= r0,
    multPaso: eleccion === 'alta' ? ops.alta.mult : ops.baja.mult,
  }
}
