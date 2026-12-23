import { ESCUDO_COMPLETO, TRAZOS_ESCUDO } from '../data/escudoSvg'

/**
 * Escudo vectorial oficial de Er Melo de Cadiz:
 * se construye trazo a trazo de izquierda a derecha, se rellena en rojo y queda fijo y nítido.
 */
export function EscudoAnimado({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="36 10 440 494"
      className={`block h-auto select-none ${className}`}
      role="img"
      aria-label="Escudo de Er Melo de Cadiz"
    >
      {/* Relleno sólido que aparece cuando termina el trazado */}
      <path d={ESCUDO_COMPLETO} fillRule="evenodd" className="escudo-relleno fill-rojo" />

      {/* Contornos vectoriales que dibujan el escudo pieza a pieza */}
      {TRAZOS_ESCUDO.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          className="escudo-trazo fill-none stroke-rojo"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animationDelay: `${i * 65}ms` }}
        />
      ))}
    </svg>
  )
}
