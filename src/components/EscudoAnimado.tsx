import { useEffect, useId, useRef } from 'react'
import { TRAZOS_ESCUDO } from '../data/escudoSvg'
import {
  calcularPoseLince,
  deformarRutasLince,
  POSE_NEUTRA_LINCE,
  type ReaccionClickLince,
} from '../lib/animacionLince'

const RUTAS_INICIALES = deformarRutasLince(POSE_NEUTRA_LINCE)
const COMP_INICIAL = RUTAS_INICIALES.join(' ')
const CICLO_REACCIONES: readonly ReaccionClickLince[] = ['rugido', 'zarpazo', 'alerta']

/**
 * Escudo vectorial vivo de Er Melo en dorado brillante metálico.
 *
 * Usa deformación continua de malla 2D (Linear Blend Skinning) sobre una única silueta
 * sin cortes ni máscaras rígidas, sincronizando en un mismo reloj:
 *  - El frente de revelado dorado líquido y las líneas guía (avanzan juntos desde el segundo 0).
 *  - El despertar del ojo, la apertura elástica de mandíbula y la curvatura orgánica de orejas y pelaje.
 *  - La banda especular del oro brillante, que reacciona al ángulo de la cabeza y al cursor.
 */
export function EscudoAnimado({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '')
  const gradOroId = `lince-oro-${uid}`
  const gradReveladoId = `lince-rev-${uid}`
  const maskReveladoId = `lince-mask-${uid}`

  const botonRef = useRef<HTMLButtonElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const rellenoRef = useRef<SVGPathElement>(null)
  const trazosRef = useRef<(SVGPathElement | null)[]>([])
  const gradOroRef = useRef<SVGLinearGradientElement>(null)
  const stopClaroRef = useRef<SVGStopElement>(null)
  const stopFadeRef = useRef<SVGStopElement>(null)

  const clickRugidoAtRef = useRef<number | null>(null)
  const reaccionClickRef = useRef<ReaccionClickLince>('rugido')
  const indiceReaccionRef = useRef(0)
  const rachaClicksRef = useRef(0)
  const cursorObjetivoRef = useRef({ x: 0, y: 0 })
  const cursorSuaveRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    const tInicio = performance.now()
    let rafId = 0

    const alMoverRaton = (e: PointerEvent) => {
      const el = botonRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width * 0.5
      const cy = rect.top + rect.height * 0.5
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / Math.max(240, window.innerWidth * 0.45)))
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / Math.max(240, window.innerHeight * 0.45)))
      cursorObjetivoRef.current.x = nx
      cursorObjetivoRef.current.y = ny
    }

    window.addEventListener('pointermove', alMoverRaton, { passive: true })

    const bucle = (ahora: number) => {
      if (!document.hidden) {
        const t = (ahora - tInicio) / 1000
        const tClick =
          clickRugidoAtRef.current !== null ? (ahora - clickRugidoAtRef.current) / 1000 : null

        // Amortiguación exponencial suave para el seguimiento del cursor
        cursorSuaveRef.current.x += (cursorObjetivoRef.current.x - cursorSuaveRef.current.x) * 0.07
        cursorSuaveRef.current.y += (cursorObjetivoRef.current.y - cursorSuaveRef.current.y) * 0.07

        const pose = calcularPoseLince(
          t,
          tClick,
          cursorSuaveRef.current.x,
          cursorSuaveRef.current.y,
          reaccionClickRef.current,
        )
        const rutas = deformarRutasLince(pose)

        // 1. Silueta única continua (0 cortes)
        if (rellenoRef.current) {
          rellenoRef.current.setAttribute('d', rutas.join(' '))
        }

        // 2. Frente único de revelado líquido con borde suave
        if (stopClaroRef.current && stopFadeRef.current) {
          if (pose.revelado >= 1) {
            stopClaroRef.current.setAttribute('offset', '100%')
            stopFadeRef.current.setAttribute('offset', '100%')
          } else {
            const p0 = Math.max(0, pose.revelado * 118 - 18)
            const p1 = Math.min(100, pose.revelado * 118 + 6)
            stopClaroRef.current.setAttribute('offset', `${p0.toFixed(1)}%`)
            stopFadeRef.current.setAttribute('offset', `${p1.toFixed(1)}%`)
          }
        }

        // 3. Trazos guía sincronizados exactamente con los mismos vértices deformados
        for (let i = 0; i < rutas.length; i++) {
          const el = trazosRef.current[i]
          if (!el) continue
          if (pose.opacidadTrazo <= 0.005) {
            el.style.opacity = '0'
          } else {
            el.setAttribute('d', rutas[i])
            const dash = Math.max(0, 1 - Math.min(1, pose.revelado * 1.12))
            el.style.strokeDashoffset = dash.toFixed(3)
            el.style.opacity = pose.opacidadTrazo.toFixed(3)
          }
        }

        // 4. Iluminación dinámica sobre el oro metálico de 7 paradas y resplandor de rugido
        if (gradOroRef.current) {
          const s = pose.desplazamientoLuz * 100
          gradOroRef.current.setAttribute('x1', `${(14 + s).toFixed(1)}%`)
          gradOroRef.current.setAttribute('y1', `${(16 - s * 0.6).toFixed(1)}%`)
          gradOroRef.current.setAttribute('x2', `${(86 + s).toFixed(1)}%`)
          gradOroRef.current.setAttribute('y2', `${(84 - s * 0.6).toFixed(1)}%`)
        }
        if (svgRef.current) {
          const brillo = pose.intensidadBrillo
          const radio = 30 + brillo * 22
          const alfa = 0.22 + brillo * 0.34
          svgRef.current.style.filter = `drop-shadow(0 14px ${radio.toFixed(1)}px rgba(246, 209, 106, ${alfa.toFixed(3)}))`
        }
      }

      rafId = requestAnimationFrame(bucle)
    }

    rafId = requestAnimationFrame(bucle)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', alMoverRaton)
    }
  }, [])

  const manejarClick = () => {
    const ahora = performance.now()
    const anterior = clickRugidoAtRef.current
    if (anterior !== null && ahora - anterior < 1800) {
      rachaClicksRef.current += 1
    } else {
      rachaClicksRef.current = 1
    }

    if (rachaClicksRef.current >= 3) {
      reaccionClickRef.current = 'furia'
      rachaClicksRef.current = 0
    } else {
      reaccionClickRef.current = CICLO_REACCIONES[indiceReaccionRef.current % CICLO_REACCIONES.length]
      indiceReaccionRef.current += 1
    }

    clickRugidoAtRef.current = ahora
  }

  return (
    <button
      ref={botonRef}
      type="button"
      onClick={manejarClick}
      title="Pulsa para provocar al lince (varios clics seguidos desatan su furia)"
      aria-label="Escudo oficial dorado de Er Melo (pulsa para interactuar con el lince)"
      className={`group block cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-oro ${className}`}
    >
      <svg
        ref={svgRef}
        viewBox="32 10 448 494"
        className="block h-auto w-full overflow-visible select-none drop-shadow-[0_14px_30px_rgba(246,209,106,0.22)]"
        aria-hidden
      >
        <defs>
          {/* Degradado dorado brillante de 7 tonos con banda especular central fiel al escudo oficial */}
          <linearGradient ref={gradOroRef} id={gradOroId} x1="14%" y1="16%" x2="86%" y2="84%">
            <stop offset="0%" stopColor="#B07414" />
            <stop offset="24%" stopColor="#D89E2C" />
            <stop offset="44%" stopColor="#FCE38A" />
            <stop offset="54%" stopColor="#FFF1B0" />
            <stop offset="66%" stopColor="#E2AA34" />
            <stop offset="84%" stopColor="#C2841A" />
            <stop offset="100%" stopColor="#EEBE4E" />
          </linearGradient>

          {/* Frente único diagonal suave (de melena inferior izquierda a orejas/colmillos) */}
          <linearGradient id={gradReveladoId} x1="8%" y1="88%" x2="92%" y2="12%">
            <stop ref={stopClaroRef} offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop ref={stopFadeRef} offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <mask id={maskReveladoId}>
            <rect x="-20" y="-20" width="560" height="560" fill={`url(#${gradReveladoId})`} />
          </mask>
        </defs>

        {/* Silueta completa en una sola pieza continua (cero cortes) */}
        <path
          ref={rellenoRef}
          d={COMP_INICIAL}
          fillRule="evenodd"
          fill={`url(#${gradOroId})`}
          mask={`url(#${maskReveladoId})`}
        />

        {/* Líneas guía doradas sincronizadas al mismo frente y a los mismos vértices */}
        {TRAZOS_ESCUDO.map((_, i) => (
          <path
            key={i}
            ref={(el) => {
              trazosRef.current[i] = el
            }}
            d={RUTAS_INICIALES[i]}
            pathLength={1}
            fill="none"
            stroke="#FCE38A"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 }}
          />
        ))}
      </svg>
    </button>
  )
}
