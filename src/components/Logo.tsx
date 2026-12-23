import { ESCUDO_COMPLETO } from '../data/escudoSvg'

/** Escudo vectorial oficial de Er Melo de Cadiz. */
export function Logo({ alto = 36 }: { alto?: number }) {
  return (
    <svg
      viewBox="36 10 440 494"
      height={alto}
      aria-hidden
      className="shrink-0 fill-rojo select-none"
    >
      <path d={ESCUDO_COMPLETO} fillRule="evenodd" />
    </svg>
  )
}

export function Marca({ alto }: { alto?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Logo alto={alto} />
      <span className="pt-1 font-titulo text-2xl leading-none font-semibold whitespace-nowrap">ER MELO DE CADIZ</span>
    </span>
  )
}
