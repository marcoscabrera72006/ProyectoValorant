import { memo, useMemo } from 'react'
import { parsearCodigoMirilla, type LineasMirilla } from '../lib/mirilla'

export type FondoPreview = 'oscuro' | 'claro' | 'arena' | 'cielo'

export const FONDOS_PREVIEW: readonly { v: FondoPreview; t: string; clase: string }[] = [
  { v: 'oscuro', t: 'Oscuro', clase: 'bg-fondo' },
  { v: 'claro', t: 'Claro', clase: 'bg-hueso/85' },
  { v: 'arena', t: 'Arena', clase: 'bg-ambar/35' },
  { v: 'cielo', t: 'Cielo', clase: 'bg-alza' },
]

interface Props {
  codigo: string
  fondo?: FondoPreview
  tamano?: 'normal' | 'grande'
}

const CENTRO = 40
const ESCALA = 2

function rectangulosLinea(l: LineasMirilla) {
  const g = l.grosor * ESCALA
  const lh = l.largoH * ESCALA
  const lv = l.largoV * ESCALA
  const sep = l.separacion * ESCALA
  const rects: { x: number; y: number; w: number; h: number }[] = []

  if (lh > 0 && g > 0) {
    rects.push({ x: CENTRO - sep - lh, y: CENTRO - g / 2, w: lh, h: g })
    rects.push({ x: CENTRO + sep, y: CENTRO - g / 2, w: lh, h: g })
  }
  if (lv > 0 && g > 0) {
    rects.push({ x: CENTRO - g / 2, y: CENTRO - sep - lv, w: g, h: lv })
    rects.push({ x: CENTRO - g / 2, y: CENTRO + sep, w: g, h: lv })
  }
  return rects
}

/**
 * Vista previa vectorial de una mirilla de Valorant.
 * Renderiza el bloque principal (`P`) en SVG nítido con coste mínimo.
 */
export const VistaMirilla = memo(function VistaMirilla({ codigo, fondo = 'oscuro', tamano = 'normal' }: Props) {
  const config = useMemo(() => parsearCodigoMirilla(codigo), [codigo])
  const claseFondo = FONDOS_PREVIEW.find((f) => f.v === fondo)?.clase ?? 'bg-fondo'
  const claseTamano = tamano === 'grande' ? 'h-32 w-full' : 'size-24 shrink-0'

  if (!config) {
    return (
      <div className={`${claseTamano} ${claseFondo} grid place-items-center border border-linea text-xs text-gris`}>
        Sin vista
      </div>
    )
  }

  const cont = config.contorno && config.contornoOpacidad > 0
  const pad = config.contornoGrosor * 1.4
  const rectsExt = config.exteriores.activas && config.exteriores.opacidad > 0 ? rectangulosLinea(config.exteriores) : []
  const rectsInt = config.interiores.activas && config.interiores.opacidad > 0 ? rectangulosLinea(config.interiores) : []
  const tamPunto = config.punto && config.puntoOpacidad > 0 ? config.puntoGrosor * ESCALA : 0

  return (
    <div className={`${claseTamano} ${claseFondo} relative grid place-items-center overflow-hidden border border-linea select-none`} aria-hidden>
      <svg viewBox="0 0 80 80" className="size-full max-w-28" shapeRendering="crispEdges">
        {cont && (
          <g fill="#000000" fillOpacity={config.contornoOpacidad}>
            {rectsExt.map((r, i) => (
              <rect key={`eo-${i}`} x={r.x - pad} y={r.y - pad} width={r.w + pad * 2} height={r.h + pad * 2} />
            ))}
            {rectsInt.map((r, i) => (
              <rect key={`io-${i}`} x={r.x - pad} y={r.y - pad} width={r.w + pad * 2} height={r.h + pad * 2} />
            ))}
            {tamPunto > 0 && (
              <rect x={CENTRO - tamPunto / 2 - pad} y={CENTRO - tamPunto / 2 - pad} width={tamPunto + pad * 2} height={tamPunto + pad * 2} />
            )}
          </g>
        )}

        {rectsExt.length > 0 && (
          <g fill={config.color} fillOpacity={config.exteriores.opacidad}>
            {rectsExt.map((r, i) => (
              <rect key={`e-${i}`} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </g>
        )}

        {rectsInt.length > 0 && (
          <g fill={config.color} fillOpacity={config.interiores.opacidad}>
            {rectsInt.map((r, i) => (
              <rect key={`i-${i}`} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </g>
        )}

        {tamPunto > 0 && (
          <rect
            x={CENTRO - tamPunto / 2}
            y={CENTRO - tamPunto / 2}
            width={tamPunto}
            height={tamPunto}
            fill={config.color}
            fillOpacity={config.puntoOpacidad}
          />
        )}
      </svg>
    </div>
  )
})
