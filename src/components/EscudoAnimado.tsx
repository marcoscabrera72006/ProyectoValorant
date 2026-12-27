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
 * Escudo vectorial original de Er Melo en dorado brillante metálico (100% fiel en SVG)
 * con ingeniería invisible de 144 FPS:
 *  - Pausa automática fuera de pantalla (IntersectionObserver) y durante scroll activo.
 *  - Cero `getBoundingClientRect()` en `pointermove` (ideal para ratones gaming 1000–4000 Hz).
 *  - Retira la máscara SVG y oculta los 11 trazos guía en cuanto acaba el revelado inicial.
 *  - En reposo lento actualiza la respiración a ~30 Hz (80% menos CPU) y sube al refresco nativo (144 Hz) en intro/clics.
 */
export function EscudoAnimado({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '')
  const gradOroId = `lince-oro-${uid}`
  const gradReveladoId = `lince-rev-${uid}`
  const maskReveladoId = `lince-mask-${uid}`

  const botonRef = useRef<HTMLButtonElement>(null)
  const haloRef = useRef<HTMLSpanElement>(null)
  const rellenoRef = useRef<SVGPathElement>(null)
  const grupoTrazosRef = useRef<SVGGElement>(null)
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

    const elBoton = botonRef.current
    if (!elBoton) return

    const tInicio = performance.now()
    let ultimoFrame = tInicio
    let ultimoPintado = 0
    let rafId = 0
    let visible = true
    let enScroll = false
    let timerScroll = 0
    let mascaraActiva = true
    let trazosVisibles = true
    let filtroDinamico = false
    let scrollYCache = window.scrollY
    let centroX = window.innerWidth * 0.7
    let centroYDoc = 260
    let escalaX = Math.max(240, window.innerWidth * 0.45)
    let escalaY = Math.max(240, window.innerHeight * 0.45)

    const actualizarGeometria = () => {
      const rect = elBoton.getBoundingClientRect()
      scrollYCache = window.scrollY
      centroX = rect.left + rect.width * 0.5
      centroYDoc = rect.top + scrollYCache + rect.height * 0.5
      escalaX = Math.max(240, window.innerWidth * 0.45)
      escalaY = Math.max(240, window.innerHeight * 0.45)
    }
    actualizarGeometria()

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? true
          },
          { threshold: 0.01 },
        )
      : null
    io?.observe(elBoton)

    const alScroll = () => {
      scrollYCache = window.scrollY
      enScroll = true
      if (timerScroll) window.clearTimeout(timerScroll)
      timerScroll = window.setTimeout(() => { enScroll = false }, 140)
    }

    const alMoverRaton = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !visible) return
      const centroY = centroYDoc - scrollYCache
      cursorObjetivoRef.current.x = Math.max(-1, Math.min(1, (e.clientX - centroX) / escalaX))
      cursorObjetivoRef.current.y = Math.max(-1, Math.min(1, (e.clientY - centroY) / escalaY))
    }

    window.addEventListener('pointermove', alMoverRaton, { passive: true })
    window.addEventListener('resize', actualizarGeometria, { passive: true })
    window.addEventListener('scroll', alScroll, { passive: true })

    const bucle = (ahora: number) => {
      if (!document.hidden && visible && !enScroll) {
        const t = (ahora - tInicio) / 1000
        const tClick =
          clickRugidoAtRef.current !== null ? (ahora - clickRugidoAtRef.current) / 1000 : null
        const enAccion = t < 2.5 || (tClick !== null && tClick < 2.2)

        // En reposo suave basta 30 Hz para la respiración lenta; en intro o al clicar corre a tasa nativa (144 Hz).
        if (enAccion || ahora - ultimoPintado >= 32) {
          const dt = Math.min(0.05, Math.max(0.001, (ahora - ultimoFrame) / 1000))
          ultimoFrame = ahora
          ultimoPintado = ahora

          const factor = 1 - Math.exp(-4.5 * dt)
          cursorSuaveRef.current.x += (cursorObjetivoRef.current.x - cursorSuaveRef.current.x) * factor
          cursorSuaveRef.current.y += (cursorObjetivoRef.current.y - cursorSuaveRef.current.y) * factor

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

          // 2. Frente de revelado líquido: al terminar retiramos la máscara SVG para liberar GPU
          if (mascaraActiva) {
            if (pose.revelado >= 1) {
              rellenoRef.current?.removeAttribute('mask')
              mascaraActiva = false
            } else if (stopClaroRef.current && stopFadeRef.current) {
              const p0 = Math.max(0, pose.revelado * 118 - 18)
              const p1 = Math.min(100, pose.revelado * 118 + 6)
              stopClaroRef.current.setAttribute('offset', `${p0.toFixed(1)}%`)
              stopFadeRef.current.setAttribute('offset', `${p1.toFixed(1)}%`)
            }
          }

          // 3. Trazos guía: ocultamos el grupo completo cuando ya se han desvanecido
          if (pose.opacidadTrazo <= 0.005) {
            if (trazosVisibles && grupoTrazosRef.current) {
              grupoTrazosRef.current.style.display = 'none'
              trazosVisibles = false
            }
          } else {
            if (!trazosVisibles && grupoTrazosRef.current) {
              grupoTrazosRef.current.style.display = ''
              trazosVisibles = true
            }
            const dash = Math.max(0, 1 - Math.min(1, pose.revelado * 1.12)).toFixed(3)
            const op = pose.opacidadTrazo.toFixed(3)
            for (let i = 0; i < rutas.length; i++) {
              const el = trazosRef.current[i]
              if (!el) continue
              el.setAttribute('d', rutas[i])
              el.style.strokeDashoffset = dash
              el.style.opacity = op
            }
          }

          // 4. Iluminación dinámica sobre el oro metálico de 7 paradas
          if (gradOroRef.current) {
            const s = pose.desplazamientoLuz * 100
            gradOroRef.current.setAttribute('x1', `${(14 + s).toFixed(1)}%`)
            gradOroRef.current.setAttribute('y1', `${(16 - s * 0.6).toFixed(1)}%`)
            gradOroRef.current.setAttribute('x2', `${(86 + s).toFixed(1)}%`)
            gradOroRef.current.setAttribute('y2', `${(84 - s * 0.6).toFixed(1)}%`)
          }

          // 5. Resplandor dorado en capa GPU dedicada (evita re-desenfocar el SVG en cada frame en Chrome)
          if (haloRef.current) {
            const brillo = pose.intensidadBrillo
            const op = Math.min(1, 0.45 + brillo * 0.55)
            const esc = 0.98 + brillo * 0.12
            if (brillo > 0.02 || filtroDinamico) {
              filtroDinamico = brillo > 0.02
              haloRef.current.style.opacity = op.toFixed(3)
              haloRef.current.style.transform = `scale3d(${esc.toFixed(3)}, ${esc.toFixed(3)}, 1)`
            }
          }
        }
      } else {
        ultimoFrame = ahora
      }

      rafId = requestAnimationFrame(bucle)
    }

    rafId = requestAnimationFrame(bucle)
    return () => {
      cancelAnimationFrame(rafId)
      if (timerScroll) window.clearTimeout(timerScroll)
      io?.disconnect()
      window.removeEventListener('pointermove', alMoverRaton)
      window.removeEventListener('resize', actualizarGeometria)
      window.removeEventListener('scroll', alScroll)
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
      style={{ contain: 'layout style' }}
      className={`group relative block cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-oro ${className}`}
    >
      <span
        ref={haloRef}
        aria-hidden
        className="pointer-events-none absolute -inset-4 rounded-full will-change-[transform,opacity]"
        style={{
          opacity: 0.45,
          background:
            'radial-gradient(circle, rgba(246, 209, 106, 0.24) 0%, rgba(229, 180, 66, 0.08) 48%, transparent 72%)',
        }}
      />
      <svg
        viewBox="32 10 448 494"
        className="relative block h-auto w-full overflow-visible select-none"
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
        <g ref={grupoTrazosRef}>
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
        </g>
      </svg>
    </button>
  )
}
