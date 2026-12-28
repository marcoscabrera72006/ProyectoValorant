/**
 * Lógica pura de las slots del Casino. Los pagos multiplican la apuesta total de la tirada.
 * Están ajustados para devolver de media un ~97 % (lo comprueba `pruebas/slots.test.ts`): por encima del 100 %,
 * el Auto-Giro infinito fabricaría monedas solo.
 */
export interface SimboloSlot {
  id: string
  nombre: string
  agente?: string
  /** Cuanto más peso, más sale. */
  peso: number
  /** 3, 4 y 5 seguidos en una línea. Un rodillo entero del mismo agente paga como 3. */
  pagosLinea: readonly [number, number, number]
  /** 4, 5 y 6 o más repartidos por cualquier parte del tablero. */
  pagosGrupo: readonly [number, number, number]
  esWild?: boolean
  esScatter?: boolean
}

const SIN_PAGO = [0, 0, 0] as const

// Con solo seis agentes, 15 casillas dan 4 iguales casi siempre y los premios tendrían que ser ridículos: por eso son ocho.
export const SIMBOLOS_SLOT: readonly SimboloSlot[] = [
  { id: 'sova', nombre: 'Sova', agente: 'Sova', peso: 15, pagosLinea: [0.5, 1.4, 4], pagosGrupo: [0.3, 0.4, 1] },
  { id: 'omen', nombre: 'Omen', agente: 'Omen', peso: 14, pagosLinea: [0.6, 1.8, 5], pagosGrupo: [0.3, 0.4, 1] },
  { id: 'cypher', nombre: 'Cypher', agente: 'Cypher', peso: 14, pagosLinea: [0.7, 2.4, 6.5], pagosGrupo: [0.3, 0.5, 1] },
  { id: 'sage', nombre: 'Sage', agente: 'Sage', peso: 13, pagosLinea: [0.7, 2.5, 7], pagosGrupo: [0.3, 0.5, 1.2] },
  { id: 'chamber', nombre: 'Chamber', agente: 'Chamber', peso: 12, pagosLinea: [0.9, 3.2, 9], pagosGrupo: [0.3, 0.6, 1.5] },
  { id: 'raze', nombre: 'Raze', agente: 'Raze', peso: 11, pagosLinea: [1.1, 3.8, 11], pagosGrupo: [0.4, 0.8, 2] },
  { id: 'reyna', nombre: 'Reyna', agente: 'Reyna', peso: 8, pagosLinea: [1.3, 4.5, 14], pagosGrupo: [0.6, 1.5, 4] },
  { id: 'jett', nombre: 'Jett', agente: 'Jett', peso: 6, pagosLinea: [1.8, 7, 24], pagosGrupo: [0.8, 2.5, 8] },
  { id: 'wild', nombre: 'WILD', peso: 3, pagosLinea: [3, 12, 40], pagosGrupo: SIN_PAGO, esWild: true },
  // El bono es casi un tercio de lo que devuelve la máquina: una décima de peso aquí mueve el total unos 3 puntos.
  { id: 'scatter', nombre: 'LINCE SCATTER', peso: 3.8, pagosLinea: SIN_PAGO, pagosGrupo: SIN_PAGO, esScatter: true },
]

export const RODILLOS_SLOT = 5
export const FILAS_SLOT = 3
export const MINIMO_GRUPO_SLOT = 4

const PESO_TOTAL = SIMBOLOS_SLOT.reduce((a, s) => a + s.peso, 0)

export type FilasLinea = readonly [number, number, number, number, number]

/** 5 líneas de pago: la fila (0, 1 o 2) por la que pasan en cada rodillo. */
export const LINEAS_PAGO: readonly { filas: FilasLinea; color: string; etiqueta: string }[] = [
  { filas: [1, 1, 1, 1, 1], color: '#f6d16a', etiqueta: '1' }, // Centro
  { filas: [0, 0, 0, 0, 0], color: '#3dd68c', etiqueta: '2' }, // Arriba
  { filas: [2, 2, 2, 2, 2], color: '#38bdf8', etiqueta: '3' }, // Abajo
  { filas: [0, 1, 2, 1, 0], color: '#f472b6', etiqueta: '4' }, // V
  { filas: [2, 1, 0, 1, 2], color: '#fb923c', etiqueta: '5' }, // Λ
]

export interface LineaGanadora {
  simbolo: SimboloSlot
  indice: number
  /** Rodillo en el que empieza el tramo que paga. */
  inicio: number
  seguidos: number
  filas: FilasLinea
  color: string
  pago: number
}

/** Casillas del mismo agente que pagan sin ser una línea: 4 o más donde sea, o un rodillo entero. */
export interface GrupoGanador {
  simbolo: SimboloSlot
  /** De izquierda a derecha y de arriba abajo. */
  celdas: { col: number; fila: number }[]
  pago: number
}

export interface ResultadoTablero {
  premio: number
  celdasGanadoras: Set<string>
  scatters: number
  lineas: LineaGanadora[]
  verticales: GrupoGanador[]
  grupos: GrupoGanador[]
}

export function sortearSimbolo(rng: () => number = Math.random): SimboloSlot {
  let r = rng() * PESO_TOTAL
  for (const s of SIMBOLOS_SLOT) {
    r -= s.peso
    if (r <= 0) return s
  }
  return SIMBOLOS_SLOT[0]
}

/** Tablero como lista de rodillos: `matriz[rodillo][fila]`. */
export function sortearTablero(rng: () => number = Math.random): SimboloSlot[][] {
  return Array.from({ length: RODILLOS_SLOT }, () => Array.from({ length: FILAS_SLOT }, () => sortearSimbolo(rng)))
}

// El margen evita que 100 × 1,1 (110,00000000000001) o 100 × 1,15 (114,99999999999999) pierdan una moneda.
const pagar = (apuesta: number, multiplicador: number) => Math.floor(apuesta * multiplicador + 1e-6)

/**
 * Tramos de 3 o más seguidos del mismo agente dentro de una línea. El WILD vale por cualquiera: en «Sova Sova WILD
 * Jett Jett» conectan los dos. Un tramo solo de WILD paga como WILD si no tiene al lado un agente que lo aproveche.
 */
function buscarTramos(seq: SimboloSlot[]): { simbolo: SimboloSlot; inicio: number; seguidos: number }[] {
  const presentes = SIMBOLOS_SLOT.filter((s) => !s.esScatter && seq.includes(s))
  return presentes.flatMap((simbolo) => {
    const vale = (s: SimboloSlot | undefined) => s !== undefined && (s === simbolo || s.esWild === true)
    return seq.flatMap((s, inicio) => {
      if (!vale(s) || vale(seq[inicio - 1])) return []
      const corte = seq.findIndex((x, i) => i > inicio && !vale(x))
      const fin = corte === -1 ? seq.length : corte
      const seguidos = fin - inicio
      const loUsaUnAgente = simbolo.esWild && [seq[inicio - 1], seq[fin]].some((x) => x && !x.esScatter)
      if (seguidos < 3 || loUsaUnAgente || !seq.slice(inicio, fin).includes(simbolo)) return []
      return [{ simbolo, inicio, seguidos }]
    })
  })
}

/** Las horizontales pagan empiecen en el rodillo que empiecen; las dos en V, solo desde la izquierda. */
function buscarLineas(matriz: SimboloSlot[][], apuesta: number): LineaGanadora[] {
  return LINEAS_PAGO.flatMap((def, indice) => {
    const esHorizontal = def.filas.every((fila) => fila === def.filas[0])
    return buscarTramos(def.filas.map((fila, col) => matriz[col][fila]))
      .filter((t) => esHorizontal || t.inicio === 0)
      .map((t) => ({ ...t, indice, filas: def.filas, color: def.color, pago: pagar(apuesta, t.simbolo.pagosLinea[t.seguidos - 3]) }))
  })
}

/** 3 iguales en vertical: un rodillo entero del mismo agente. El WILD no cuenta aquí. */
function buscarVerticales(matriz: SimboloSlot[][], apuesta: number): GrupoGanador[] {
  return matriz.flatMap((rodillo, col) => {
    const simbolo = rodillo[0]
    if (simbolo.esWild || simbolo.esScatter || rodillo.some((s) => s.id !== simbolo.id)) return []
    return [{ simbolo, celdas: rodillo.map((_, fila) => ({ col, fila })), pago: pagar(apuesta, simbolo.pagosLinea[0]) }]
  })
}

/** 4 o más del mismo agente en cualquier sitio. El WILD no cuenta aquí: solo completa líneas. */
function buscarGrupos(matriz: SimboloSlot[][], apuesta: number): GrupoGanador[] {
  return SIMBOLOS_SLOT.filter((s) => !s.esWild && !s.esScatter).flatMap((simbolo) => {
    const celdas = matriz.flatMap((rodillo, col) =>
      rodillo.flatMap((s, fila) => (s.id === simbolo.id ? [{ col, fila }] : [])),
    )
    if (celdas.length < MINIMO_GRUPO_SLOT) return []
    const nivel = Math.min(celdas.length - MINIMO_GRUPO_SLOT, simbolo.pagosGrupo.length - 1)
    return [{ simbolo, celdas, pago: pagar(apuesta, simbolo.pagosGrupo[nivel]) }]
  })
}

export function celdasDeLinea({ filas, inicio, seguidos }: LineaGanadora): { col: number; fila: number }[] {
  return filas.map((fila, col) => ({ col, fila })).slice(inicio, inicio + seguidos)
}

/** Todo lo que conecta se paga y se suma, sea del mismo agente o de varios. */
export function evaluarTablero(matriz: SimboloSlot[][], apuesta: number, multiplicadorBono: number): ResultadoTablero {
  const lineas = buscarLineas(matriz, apuesta)
  const verticales = buscarVerticales(matriz, apuesta)
  const grupos = buscarGrupos(matriz, apuesta)
  const celdasScatter = matriz.flatMap((rodillo, col) =>
    rodillo.flatMap((s, fila) => (s.esScatter ? [`${col}-${fila}`] : [])),
  )
  const premioBase = [...lineas, ...verticales, ...grupos].reduce((a, g) => a + g.pago, 0)

  return {
    premio: premioBase * multiplicadorBono,
    celdasGanadoras: new Set([
      ...lineas.flatMap((l) => celdasDeLinea(l).map((c) => `${c.col}-${c.fila}`)),
      ...[...verticales, ...grupos].flatMap((g) => g.celdas.map((c) => `${c.col}-${c.fila}`)),
      ...(tiradasGratis(celdasScatter.length) > 0 ? celdasScatter : []),
    ]),
    scatters: celdasScatter.length,
    lineas,
    verticales,
    grupos,
  }
}

/** «3 Omen en línea + 3 Sova en vertical + 4 Jett»: lo que ha conectado en la tirada. */
export function describirConexiones({
  lineas,
  verticales,
  grupos,
}: Pick<ResultadoTablero, 'lineas' | 'verticales' | 'grupos'>): string {
  return [
    ...lineas.map((l) => `${l.seguidos} ${l.simbolo.nombre} en línea`),
    ...verticales.map((v) => `3 ${v.simbolo.nombre} en vertical`),
    ...grupos.map((g) => `${g.celdas.length} ${g.simbolo.nombre}`),
  ].join(' + ')
}

export function tiradasGratis(scatters: number): number {
  if (scatters >= 4) return 12
  return scatters >= 3 ? 8 : 0
}

export const MULTIPLICADOR_INICIAL_BONO = 1
export const MULTIPLICADOR_MAXIMO_BONO = 10

/** Solo lo suben las líneas: los grupos salen tan a menudo que el bono se dispararía. */
export function siguienteMultiplicadorBono(actual: number, lineas: number): number {
  return lineas > 0 ? Math.min(MULTIPLICADOR_MAXIMO_BONO, actual + 1) : actual
}
