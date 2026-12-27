import { useEffect, useId, useState } from 'react'
import { ESCUDO_COMPLETO } from '../data/escudoSvg'
import { WORDMARK_COMPLETO, WORDMARK_LETRAS, WORDMARK_VIEWBOX } from '../data/wordmarkSvg'

export const TRICODE_EQUIPO = 'EM'
let introWordmarkMostrada = false

/** Escudo vectorial oficial de Er Melo en dorado brillante metálico de 7 tonos. */
export function Logo({ alto = 36, className = '' }: { alto?: number; className?: string }) {
  const id = `logo-oro-${useId().replace(/:/g, '')}`
  return (
    <svg
      viewBox="36 10 440 494"
      height={alto}
      aria-hidden
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={id} x1="14%" y1="16%" x2="86%" y2="84%">
          <stop offset="0%" stopColor="#B07414" />
          <stop offset="24%" stopColor="#D89E2C" />
          <stop offset="44%" stopColor="#FCE38A" />
          <stop offset="54%" stopColor="#FFF1B0" />
          <stop offset="66%" stopColor="#E2AA34" />
          <stop offset="84%" stopColor="#C2841A" />
          <stop offset="100%" stopColor="#EEBE4E" />
        </linearGradient>
      </defs>
      <path d={ESCUDO_COMPLETO} fillRule="evenodd" fill={`url(#${id})`} />
    </svg>
  )
}

/** Wordmark vectorial oficial ER MELO en dorado brillante metálico fiel al logotipo del club. */
export function Wordmark({
  alto,
  className = '',
  destacarM = false,
  animado = false,
}: {
  alto?: number
  className?: string
  destacarM?: boolean
  /** Revela todo el wordmark en una única ola continua de izquierda a derecha sincronizada con el escudo. */
  animado?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const [animarAhora] = useState(() => animado && !introWordmarkMostrada)
  useEffect(() => {
    if (animarAhora) introWordmarkMostrada = true
  }, [animarAhora])
  const gradOro = `wm-oro-${uid}`
  const gradBrillo = `wm-oro-m-${uid}`
  const maskOla = `wm-ola-${uid}`
  const brilloAnim = `wm-destello-${uid}`
  const clipId = `wm-clip-${uid}`

  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      height={alto}
      aria-hidden
      className={`block shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={gradOro} x1="10%" y1="12%" x2="90%" y2="88%">
          <stop offset="0%" stopColor="#B87A16" />
          <stop offset="25%" stopColor="#DCA230" />
          <stop offset="46%" stopColor="#FCE38A" />
          <stop offset="56%" stopColor="#FFF1B0" />
          <stop offset="72%" stopColor="#DDA432" />
          <stop offset="100%" stopColor="#B87A16" />
        </linearGradient>
        <linearGradient id={gradBrillo} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF4C2" />
          <stop offset="46%" stopColor="#FCE38A" />
          <stop offset="100%" stopColor="#C88B1E" />
        </linearGradient>
        {animarAhora && (
          <>
            <linearGradient id={brilloAnim} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0" />
              <stop offset="45%" stopColor="#FFF7D6" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#FFF7D6" stopOpacity="0" />
            </linearGradient>
            <clipPath id={clipId}>
              <path d={WORDMARK_COMPLETO} fillRule="evenodd" />
            </clipPath>
            <mask id={maskOla}>
              <rect x="-40" y="-10" width="680" height="120" fill="white" className="wordmark-cortina" />
            </mask>
          </>
        )}
      </defs>

      {/* Relleno dorado revelado en una única ola continua la primera vez (luego vector estático 0 ms) */}
      <g mask={animarAhora ? `url(#${maskOla})` : undefined}>
        {destacarM ? (
          WORDMARK_LETRAS.map((d, i) => (
            <path key={i} d={d} fillRule="evenodd" fill={i === 2 ? `url(#${gradBrillo})` : `url(#${gradOro})`} />
          ))
        ) : (
          <path d={WORDMARK_COMPLETO} fillRule="evenodd" fill={`url(#${gradOro})`} />
        )}
      </g>

      {/* Línea guía dorada sincronizada + barrido especular final (solo en primera carga) */}
      {animarAhora && (
        <>
          <g clipPath={`url(#${clipId})`} aria-hidden>
            <rect x="0" y="0" width="210" height="100" fill={`url(#${brilloAnim})`} className="escudo-destello" />
          </g>
          <path
            d={WORDMARK_COMPLETO}
            pathLength={1}
            fill="none"
            stroke="#FCE38A"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="escudo-trazo"
          />
        </>
      )}
    </svg>
  )
}

/**
 * Lockup oficial de marca: une el escudo dorado del lince con el wordmark vectorial ER MELO.
 */
export function Marca({ alto = 40, compacto = false }: { alto?: number; compacto?: boolean }) {
  if (compacto) {
    return (
      <span className="inline-flex items-center gap-2.5 select-none">
        <Logo alto={alto} />
        <span className="h-5 w-px bg-oro/35" aria-hidden />
        <Wordmark alto={Math.round(alto * 0.54)} destacarM />
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <Logo alto={alto} className="transition-transform duration-200 group-hover:scale-[1.04]" />
      <span className="h-7 w-px shrink-0 bg-oro/35" aria-hidden />
      <Wordmark alto={Math.round(alto * 0.56)} destacarM />
    </span>
  )
}
