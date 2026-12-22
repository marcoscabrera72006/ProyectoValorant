import type { ColorMira, TamanoMira } from '../lib/ajustesAim'

const COLOR: Record<ColorMira, string> = { Verde: 'text-verde', Blanca: 'text-hueso', Amarilla: 'text-ambar' }
// En píxeles y siempre pares, para que el centro quede exacto y sin bordes borrosos.
const TAMANO: Record<TamanoMira, { largo: number; hueco: number; grosor: number }> = {
  'Pequeña': { largo: 4, hueco: 2, grosor: 2 },
  Mediana: { largo: 8, hueco: 4, grosor: 2 },
  Grande: { largo: 14, hueco: 6, grosor: 4 },
}

/** Mira en cruz, con un borde oscuro para que se vea encima de las bolas. */
export function Mira({ color, tamano }: { color: ColorMira; tamano: TamanoMira }) {
  const { largo, hueco, grosor } = TAMANO[tamano]
  const lado = 2 * (largo + hueco + 2)
  const brazos = (borde: number) => [0, 90, 180, 270].map((giro) => (
    <rect key={giro} x={hueco - borde} y={-grosor / 2 - borde} width={largo + 2 * borde} height={grosor + 2 * borde} transform={`rotate(${giro})`} />
  ))
  return (
    <svg aria-hidden width={lado} height={lado} viewBox={`${-lado / 2} ${-lado / 2} ${lado} ${lado}`} shapeRendering="crispEdges" className={COLOR[color]}>
      <g className="fill-fondo">{brazos(1)}</g>
      <g fill="currentColor">{brazos(0)}</g>
    </svg>
  )
}
