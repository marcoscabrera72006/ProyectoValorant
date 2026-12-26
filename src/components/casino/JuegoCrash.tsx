import { useEffect, useRef, useState } from 'react'
import { Flame, TrendingUp } from 'lucide-react'
import { sonidoCrash, sonidoVictoria } from '../../lib/sonidoCasino'

function generarPuntoCrash(): number {
  const u = Math.random()
  if (u < 0.04) return 1.0
  const crudo = 0.96 / (1 - u)
  return Math.min(50, Math.max(1.01, Math.floor(crudo * 100) / 100))
}

export function JuegoCrash({
  saldo,
  onCobrarApuesta,
  onPremio,
}: {
  saldo: number
  onCobrarApuesta: (monto: number) => void
  onPremio: (premio: number) => void
}) {
  const [apuesta, setApuesta] = useState(50)
  const [autoRetiro, setAutoRetiro] = useState(0)
  const [fase, setFase] = useState<'espera' | 'subiendo' | 'explotado' | 'retirado'>('espera')
  const [mult, setMult] = useState(1.0)
  const [apuestaActiva, setApuestaActiva] = useState(0)
  const [premioUltimo, setPremioUltimo] = useState(0)
  const [historial, setHistorial] = useState<number[]>([])

  const rafRef = useRef(0)
  const inicioRef = useRef(0)
  const crashEnRef = useRef(2.0)
  const retiradoRef = useRef(false)
  const apuestaRef = useRef(0)
  const autoRef = useRef(0)

  useEffect(() => {
    autoRef.current = autoRetiro
  }, [autoRetiro])

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  const retirarEn = (multiplicadorActual: number) => {
    if (retiradoRef.current) return
    retiradoRef.current = true
    cancelAnimationFrame(rafRef.current)
    const premio = Math.floor(apuestaRef.current * multiplicadorActual)
    setPremioUltimo(premio)
    setMult(multiplicadorActual)
    setFase('retirado')
    setHistorial((prev) => [crashEnRef.current, ...prev].slice(0, 12))
    sonidoVictoria()
    onPremio(premio)
  }

  const empezar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (fase === 'subiendo' || monto < 10 || monto > saldo) return
    onCobrarApuesta(monto)
    apuestaRef.current = monto
    setApuestaActiva(monto)
    setPremioUltimo(0)
    retiradoRef.current = false
    crashEnRef.current = generarPuntoCrash()
    inicioRef.current = performance.now()
    setMult(1.0)
    setFase('subiendo')

    const bucle = (ahora: number) => {
      const seg = (ahora - inicioRef.current) / 1000
      const actual = Math.floor(Math.exp(seg * 0.24) * 100) / 100

      if (autoRef.current >= 1.1 && actual >= autoRef.current && actual < crashEnRef.current) {
        retirarEn(autoRef.current)
        return
      }

      if (actual >= crashEnRef.current) {
        cancelAnimationFrame(rafRef.current)
        setMult(crashEnRef.current)
        setFase('explotado')
        setHistorial((prev) => [crashEnRef.current, ...prev].slice(0, 12))
        sonidoCrash()
        return
      }

      setMult(actual)
      rafRef.current = requestAnimationFrame(bucle)
    }

    rafRef.current = requestAnimationFrame(bucle)
  }

  const progresoVisual = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(12))
  const finX = 20 + progresoVisual * 340
  const finY = 165 - Math.pow(progresoVisual, 1.35) * 140
  const ctrlX = 20 + progresoVisual * 210
  const ctrlY = 165 - Math.pow(progresoVisual, 2) * 35
  const colorCurva = fase === 'explotado' ? '#e55353' : fase === 'retirado' ? '#34d399' : '#f6d16a'

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Pantalla de multiplicador con gráfica exponencial en vivo */}
      <div className="relative flex min-h-80 flex-col items-center justify-between overflow-hidden border border-oro/40 bg-[radial-gradient(ellipse_at_top,#1c1915_0%,#0e0e12_55%,#09090b_100%)] p-6 text-center shadow-[inset_0_0_60px_rgba(0,0,0,0.85)]">
        {/* Curva SVG exponencial en tiempo real */}
        <svg
          viewBox="0 0 380 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full opacity-65"
          aria-hidden
        >
          <defs>
            <linearGradient id="crash-area" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={colorCurva} stopOpacity="0.32" />
              <stop offset="100%" stopColor={colorCurva} stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Líneas de referencia horizontales */}
          <line x1="20" y1="45" x2="360" y2="45" stroke="#ffffff" strokeOpacity="0.06" strokeDasharray="4 4" />
          <line x1="20" y1="105" x2="360" y2="105" stroke="#ffffff" strokeOpacity="0.06" strokeDasharray="4 4" />
          <line x1="20" y1="165" x2="360" y2="165" stroke="#ffffff" strokeOpacity="0.12" />
          {progresoVisual > 0.005 && (
            <>
              <path
                d={`M20 165 Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${finX.toFixed(1)} ${finY.toFixed(1)} L${finX.toFixed(1)} 165 Z`}
                fill="url(#crash-area)"
              />
              <path
                d={`M20 165 Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${finX.toFixed(1)} ${finY.toFixed(1)}`}
                fill="none"
                stroke={colorCurva}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx={finX} cy={finY} r="4.5" fill={colorCurva} />
            </>
          )}
        </svg>

        <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold tracking-wider text-oro uppercase">
            <TrendingUp size={14} aria-hidden />Crash Er Melo
          </span>
          {historial.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {historial.map((h, i) => (
                <span
                  key={i}
                  className={`border px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    h >= 5
                      ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                      : h >= 2
                        ? 'border-verde/60 bg-verde/15 text-verde'
                        : 'border-derrota/60 bg-derrota/15 text-derrota'
                  }`}
                >
                  {h.toFixed(2)}x
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="relative z-10 my-6">
          <p
            className={`font-titulo text-7xl leading-none font-bold drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)] tabular-nums transition-colors ${
              fase === 'explotado'
                ? 'text-derrota'
                : fase === 'retirado'
                  ? 'text-verde'
                  : mult >= 3
                    ? 'text-oro-brillo'
                    : 'text-hueso'
            }`}
          >
            {mult.toFixed(2)}x
          </p>
          <p className="mt-2 text-sm text-gris">
            {fase === 'subiendo'
              ? `Si retiras ahora cobras ${Math.floor(apuestaActiva * mult).toLocaleString('es-ES')} MC`
              : fase === 'retirado'
                ? `¡Retirado a tiempo! Cobraste +${premioUltimo.toLocaleString('es-ES')} MC`
                : fase === 'explotado'
                  ? `¡CRASH en ${mult.toFixed(2)}x! Perdiste ${apuestaActiva.toLocaleString('es-ES')} MC`
                  : 'Apuesta y retírate antes de que rompa el multiplicador.'}
          </p>
        </div>

        <div className="relative z-10 h-1.5 w-full overflow-hidden bg-alza/80">
          <div
            className={`h-full transition-all duration-75 ${
              fase === 'explotado' ? 'bg-derrota' : fase === 'retirado' ? 'bg-verde' : 'bg-oro-brillo'
            }`}
            style={{ width: `${Math.round(progresoVisual * 100)}%` }}
          />
        </div>
      </div>

      {/* Controles */}
      <div className="grid content-between gap-4 border border-linea/50 bg-fondo/60 p-5">
        <div className="grid gap-4">
          <label className="grid gap-1 text-xs font-semibold tracking-wider text-gris uppercase">
            Apuesta (MC)
            <input
              type="number"
              min={10}
              max={Math.max(10, saldo)}
              value={apuesta}
              disabled={fase === 'subiendo'}
              onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
              className="campo font-titulo text-2xl font-bold tabular-nums"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold tracking-wider text-gris uppercase">
            Auto-retiro (0 = manual)
            <input
              type="number"
              step={0.1}
              min={0}
              max={50}
              value={autoRetiro}
              disabled={fase === 'subiendo'}
              onChange={(e) => setAutoRetiro(Math.max(0, Number(e.target.value)))}
              className="campo tabular-nums"
            />
          </label>
        </div>

        {fase === 'subiendo' ? (
          <button
            type="button"
            onClick={() => retirarEn(mult)}
            className="btn-verde w-full py-3.5 text-base font-extrabold"
          >
            <Flame size={16} aria-hidden />
            RETIRAR (+{Math.floor(apuestaActiva * mult).toLocaleString('es-ES')} MC)
          </button>
        ) : (
          <button
            type="button"
            disabled={apuesta < 10 || apuesta > saldo}
            onClick={empezar}
            className="btn-rojo w-full py-3.5"
          >
            Lanzar Crash ({Math.min(saldo, apuesta).toLocaleString('es-ES')} MC)
          </button>
        )}
      </div>
    </div>
  )
}
