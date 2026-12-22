import type { Partida } from '../types'

export const resultado = (p: Partida) => (p.favor > p.contra ? 'Victoria' : p.favor < p.contra ? 'Derrota' : 'Empate')

export function Marcador({ p }: { p: Partida }) {
  const r = resultado(p)
  const color = r === 'Victoria' ? 'text-verde' : r === 'Derrota' ? 'text-rojo' : 'text-ambar'
  return (
    <div className="w-24 shrink-0">
      <p className="font-titulo text-4xl leading-[.8] font-semibold tabular-nums">{p.favor}-{p.contra}</p>
      <p className={`mt-1 text-sm font-medium ${color}`}>{r}{p.ot && <span className="text-gris"> (OT)</span>}</p>
    </div>
  )
}
