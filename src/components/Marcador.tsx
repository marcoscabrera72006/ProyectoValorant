import type { Partida } from '../types'
import { TRICODE_EQUIPO } from './Logo'

export const resultado = (p: Partida) => (p.favor > p.contra ? 'Victoria' : p.favor < p.contra ? 'Derrota' : 'Empate')

export function Marcador({ p }: { p: Partida }) {
  const r = resultado(p)
  const color = r === 'Victoria' ? 'text-verde' : r === 'Derrota' ? 'text-derrota' : 'text-ambar'
  const borde = r === 'Victoria' ? 'border-l-verde' : r === 'Derrota' ? 'border-l-derrota' : 'border-l-ambar'
  return (
    <div className={`w-28 shrink-0 border-l-2 pl-2.5 ${borde}`}>
      <p className="flex items-baseline gap-1.5 font-titulo text-4xl leading-[.8] font-semibold tabular-nums">
        <span className="font-sans text-[10px] font-bold tracking-[0.16em] text-gris">{TRICODE_EQUIPO}</span>
        <span>{p.favor}-{p.contra}</span>
      </p>
      <p className={`mt-1 text-xs font-semibold tracking-wide uppercase ${color}`}>
        {r}{p.ot && <span className="text-gris"> (OT)</span>}
      </p>
    </div>
  )
}
