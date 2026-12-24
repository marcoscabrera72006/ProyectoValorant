/** Recuento y fórmulas de Trigger y Flicks. Aquí solo entra lo que ha pasado de verdad en la partida. */

export interface Marcador {
  puntos: number
  /** Impactos en la cabeza y en el cuerpo. */
  cabeza: number
  cuerpo: number
  /** Disparos válidos que no han dado a ningún bot. */
  fallos: number
  /** Solo en Trigger, y siempre aparte de la precisión: disparar antes de tiempo y dejar pasar un bot. */
  anticipados: number
  expirados: number
  /** De los expirados, en cuántos se llegó a disparar ya fuera de la ventana. */
  tardios: number
  racha: number
  rachaMaxima: number
  /** En ms. En Trigger, la reacción desde que el bot se activa. En Flicks, lo que se tarda con cada bot. */
  tiempos: number[]
  /** Trigger: cuántos ms antes de tiempo se disparó cada anticipado. */
  anticipos: number[]
  /** Flicks: velocidad del desplazamiento hasta cada bot, en grados por segundo. */
  giros: number[]
}
export const MARCADOR_VACIO: Marcador = {
  puntos: 0, cabeza: 0, cuerpo: 0, fallos: 0, anticipados: 0, expirados: 0, tardios: 0, racha: 0, rachaMaxima: 0,
  tiempos: [], anticipos: [], giros: [],
}

export const PUNTOS_BOT = { cabeza: 150, porRacha: 5, rachaMaxima: 10, castigo: 50 } as const

type Recuento = Pick<Marcador, 'cabeza' | 'cuerpo' | 'fallos'>
export const impactos = (m: Pick<Recuento, 'cabeza' | 'cuerpo'>) => m.cabeza + m.cuerpo
export const disparosValidos = (m: Recuento) => impactos(m) + m.fallos

const redondeo = (n: number) => Math.round(n * 10) / 10
/** En %, con un decimal. `null` si todavía no hay con qué calcularlo: así nunca sale un 0 % ni un 100 % inventado. */
export const precisionDe = (m: Recuento) => (disparosValidos(m) ? redondeo((100 * impactos(m)) / disparosValidos(m)) : null)
export const hsDe = (m: Pick<Recuento, 'cabeza' | 'cuerpo'>) => (impactos(m) ? redondeo((100 * m.cabeza) / impactos(m)) : null)
export const mediaDe = (ns: readonly number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null)
export const mejorDe = (ns: readonly number[]) => (ns.length ? Math.min(...ns) : null)

/** Suma un impacto y alarga la racha. `puntos` son los del impacto, sin la racha. Devuelve también lo que ha dado. */
export function conImpacto(m: Marcador, zona: 'cabeza' | 'cuerpo', puntos: number): { marcador: Marcador; ganados: number } {
  const ganados = Math.round(puntos + PUNTOS_BOT.porRacha * Math.min(m.racha, PUNTOS_BOT.rachaMaxima))
  const racha = m.racha + 1
  return { ganados, marcador: { ...m, [zona]: m[zona] + 1, puntos: m.puntos + ganados, racha, rachaMaxima: Math.max(m.rachaMaxima, racha) } }
}
/** Suma un error y corta la racha. Los puntos nunca bajan de cero. */
export function conError(m: Marcador, cual: 'fallos' | 'anticipados' | 'expirados', castigo: number = PUNTOS_BOT.castigo): Marcador {
  return { ...m, [cual]: m[cual] + 1, racha: 0, puntos: Math.max(0, m.puntos - castigo) }
}
