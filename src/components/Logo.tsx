import { ESCUDO_COMPLETO } from '../data/escudoSvg'
import { WORDMARK_COMPLETO, WORDMARK_LETRAS, WORDMARK_VIEWBOX } from '../data/wordmarkSvg'

export const TRICODE_EQUIPO = 'EM'

/** Escudo vectorial oficial de El Melo. */
export function Logo({ alto = 36, className = '' }: { alto?: number; className?: string }) {
  return (
    <svg
      viewBox="36 10 440 494"
      height={alto}
      aria-hidden
      className={`shrink-0 fill-rojo select-none ${className}`}
    >
      <path d={ESCUDO_COMPLETO} fillRule="evenodd" />
    </svg>
  )
}

/** Wordmark vectorial oficial EL MELO (con opción de destacar la M de orejas de lince en rojo). */
export function Wordmark({
  alto,
  className = '',
  destacarM = false,
}: {
  alto?: number
  className?: string
  destacarM?: boolean
}) {
  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      height={alto}
      aria-hidden
      className={`block shrink-0 select-none ${destacarM ? '' : 'fill-hueso'} ${className}`}
    >
      {destacarM ? (
        WORDMARK_LETRAS.map((d, i) => (
          <path key={i} d={d} fillRule="evenodd" className={i === 2 ? 'fill-rojo' : 'fill-hueso'} />
        ))
      ) : (
        <path d={WORDMARK_COMPLETO} fillRule="evenodd" />
      )}
    </svg>
  )
}

/**
 * Lockup oficial de marca: une el escudo del lince con el wordmark vectorial EL MELO.
 */
export function Marca({ alto = 40, compacto = false }: { alto?: number; compacto?: boolean }) {
  if (compacto) {
    return (
      <span className="inline-flex items-center gap-2.5 select-none">
        <Logo alto={alto} />
        <span className="h-5 w-px bg-linea/80" aria-hidden />
        <Wordmark alto={Math.round(alto * 0.56)} destacarM />
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <Logo alto={alto} className="transition-transform duration-200 group-hover:scale-[1.04]" />
      <span className="h-7 w-px shrink-0 bg-linea/80" aria-hidden />
      <Wordmark alto={Math.round(alto * 0.6)} destacarM />
    </span>
  )
}
