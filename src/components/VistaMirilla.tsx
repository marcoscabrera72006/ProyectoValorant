import { memo, useMemo } from 'react'
import { dibujoMirilla, parseValorantCrosshair } from '../lib/mirilla'

export type FondoPreview = 'oscuro' | 'claro' | 'arena' | 'cielo'

export const FONDOS_PREVIEW: readonly { v: FondoPreview; t: string; clase: string }[] = [
  { v: 'oscuro', t: 'Oscuro', clase: 'bg-fondo' },
  { v: 'claro', t: 'Claro', clase: 'bg-hueso/85' },
  { v: 'arena', t: 'Arena', clase: 'bg-ambar/35' },
  { v: 'cielo', t: 'Cielo', clase: 'bg-alza' },
]

const TAMANOS = {
  mini: { caja: 'size-10 shrink-0', escala: 1, medio: 20 },
  normal: { caja: 'size-24 shrink-0', escala: 2, medio: 40 },
  grande: { caja: 'h-32 w-full', escala: 2, medio: 40 },
} as const

interface Props {
  codigo: string
  fondo?: FondoPreview
  tamano?: keyof typeof TAMANOS
}

/** Vista previa de una mirilla de Valorant, con el mismo dibujo que sale en el campo de entrenamiento. */
export const VistaMirilla = memo(function VistaMirilla({ codigo, fondo = 'oscuro', tamano = 'normal' }: Props) {
  const { caja, escala, medio } = TAMANOS[tamano]
  const dibujo = useMemo(() => {
    const leida = parseValorantCrosshair(codigo)
    return leida.ok ? dibujoMirilla(leida.config, escala) : null
  }, [codigo, escala])
  const claseFondo = FONDOS_PREVIEW.find((f) => f.v === fondo)?.clase ?? 'bg-fondo'

  if (!dibujo) {
    return (
      <div className={`${caja} ${claseFondo} grid place-items-center border border-linea text-xs text-gris`}>
        {tamano === 'mini' ? '?' : 'Sin vista'}
      </div>
    )
  }

  // Las mirillas enormes se alejan lo justo para que quepan enteras.
  const mitad = Math.max(medio, dibujo.alcance + 2)
  return (
    <div className={`${caja} ${claseFondo} relative grid place-items-center overflow-hidden border border-linea select-none`} aria-hidden>
      <svg viewBox={`${-mitad} ${-mitad} ${2 * mitad} ${2 * mitad}`} className="size-full max-w-28" shapeRendering="crispEdges">
        {dibujo.capas.map((c, i) => <path key={i} d={c.trazado} fill={c.color} fillOpacity={c.opacidad} />)}
      </svg>
    </div>
  )
})
