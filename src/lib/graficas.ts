/** Cuentas de las gráficas de líneas, sin nada de dibujo. */

export interface Escala { min: number; max: number; marcas: number[] }
export interface OpcionesEscala {
  /** Diferencia mínima entre abajo y arriba: que un cambio de nada no parezca enorme. */
  margen: number
  techo?: number
}

/** Eje con números redondos alrededor de los datos. Nunca baja de cero ni pasa del techo. */
export function escalaDe(valores: readonly number[], { margen, techo = Infinity }: OpcionesEscala): Escala {
  const bajo = valores.length ? Math.min(...valores) : 0
  const alto = valores.length ? Math.max(...valores) : margen
  const falta = Math.max(0, margen - (alto - bajo)) / 2
  const base = Math.max(0, Math.min(bajo - falta, techo - margen))
  const tope = Math.min(techo, Math.max(alto + falta, base + margen))
  const bruto = (tope - base) / 3
  const orden = 10 ** Math.floor(Math.log10(bruto))
  const paso = [1, 2, 2.5, 5, 10].map((n) => n * orden).find((n) => n >= bruto - 1e-9)!
  const min = Math.floor(base / paso + 1e-9) * paso
  const max = Math.min(techo, Math.ceil(tope / paso - 1e-9) * paso)
  const cuantas = Math.max(1, Math.round((max - min) / paso))
  return { min, max, marcas: Array.from({ length: cuantas + 1 }, (_, i) => min + ((max - min) * i) / cuantas) }
}

export interface PuntoGrafica { i: number; valor: number; x: number; y: number }
/** Sitio de cada dato en %, con el origen arriba a la izquierda. Los huecos (`null`) no se dibujan como ceros: se saltan. */
export function puntosDe(valores: readonly (number | null)[], escala: Escala): PuntoGrafica[] {
  return valores.flatMap((valor, i) => valor === null ? [] : [{
    i, valor, x: sitioEnX(i, valores.length), y: 100 * (1 - (valor - escala.min) / (escala.max - escala.min)),
  }])
}
export const sitioEnX = (i: number, total: number) => (total > 1 ? (100 * i) / (total - 1) : 50)
/** El dato más cercano a donde está el puntero (0 a 1, de izquierda a derecha). */
export const indiceEn = (parte: number, total: number) => Math.max(0, Math.min(total - 1, Math.round(parte * (total - 1))))
