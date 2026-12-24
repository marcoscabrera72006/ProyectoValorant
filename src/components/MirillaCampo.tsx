import { memo, useMemo, type RefObject } from 'react'
import { dibujoMirilla, type ConfigMirilla } from '../lib/mirilla'
import type { PantallaMira } from '../lib/partidaAim'

/**
 * La mirilla activa sobre el campo. Va en su propia capa, por encima del canvas y sin recibir clics: no toca ni el
 * dibujo de los bots ni la detección. Con el puntero libre, partidaAim.ts la mueve por `ref` sin pasar por React.
 */
export const MirillaCampo = memo(function MirillaCampo({ config, pantalla: { x, y, escala, aumento }, ref }: {
  config: ConfigMirilla; pantalla: PantallaMira; ref: RefObject<HTMLDivElement | null>
}) {
  const { capas, alcance } = useMemo(() => dibujoMirilla(config, aumento), [config, aumento])
  const medio = Math.max(1, alcance + 1)
  const lado = (2 * medio) / escala
  return (
    <div ref={ref} aria-hidden data-mirilla className="pointer-events-none absolute will-change-transform" style={{ left: x - lado / 2, top: y - lado / 2, width: lado, height: lado }}>
      <svg width={lado} height={lado} viewBox={`${-medio} ${-medio} ${2 * medio} ${2 * medio}`} shapeRendering="crispEdges" className="block">
        {capas.map((c, i) => <path key={i} d={c.trazado} fill={c.color} fillOpacity={c.opacidad} />)}
      </svg>
    </div>
  )
})
