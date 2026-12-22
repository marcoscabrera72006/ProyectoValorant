import type { Liga, Rango, RangoCompetitivo } from '../types'
import { divisionDe, ligaDe } from '../lib/rangos'

const TONO: Record<Liga, string> = {
  Hierro: 'bg-rango-hierro/12 text-rango-hierro',
  Bronce: 'bg-rango-bronce/12 text-rango-bronce',
  Plata: 'bg-rango-plata/12 text-rango-plata',
  Oro: 'bg-rango-oro/12 text-rango-oro',
  Platino: 'bg-rango-platino/12 text-rango-platino',
  Diamante: 'bg-rango-diamante/12 text-rango-diamante',
  Ascendente: 'bg-rango-ascendente/12 text-rango-ascendente',
  Inmortal: 'bg-rango-inmortal/12 text-rango-inmortal',
  Radiante: 'bg-rango-radiante/12 text-rango-radiante',
}

/** Un galón por división; Radiante, que no tiene, lleva una estrella. */
function Emblema({ rango }: { rango: Rango }) {
  const division = divisionDe(rango)
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden>
      {division
        ? [1, 2, 3].map((n) => (
          <path key={n} d={`M3 ${17 - n * 4}l5-4 5 4`} fill="none" stroke="currentColor" strokeWidth="2" opacity={n <= division ? 1 : 0.28} />
        ))
        : <path d="M8 1l1.8 5.2L15 8l-5.2 1.8L8 15l-1.8-5.2L1 8l5.2-1.8z" fill="currentColor" />}
    </svg>
  )
}

export function InsigniaRango({ rango, rr }: Pick<RangoCompetitivo, 'rango' | 'rr'>) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[13px] font-semibold ${rango ? TONO[ligaDe(rango)] : 'bg-alza text-gris'}`}>
      {rango && <Emblema rango={rango} />}
      <span className="sr-only">Rango: </span>
      {rango ?? 'Sin clasificar'}
      {rango && rr != null && <span className="font-normal text-hueso">{rr} RR</span>}
    </span>
  )
}
