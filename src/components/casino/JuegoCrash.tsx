import { useEffect, useRef, useState } from 'react'
import { Flame, Rocket, TrendingUp } from 'lucide-react'
import { sonidoCrash, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { useValorantMedia } from '../../lib/valorantApi'

function generarPuntoCrash(): number {
  const u = Math.random()
  if (u < 0.04) return 1.0
  const crudo = 0.96 / (1 - u)
  return Math.min(50, Math.max(1.01, Math.floor(crudo * 100) / 100))
}

interface EscalafonRango {
  min: number
  nombre: string
  claveApi: string
  color: string
}

const ESCALAFON_CRASH: readonly EscalafonRango[] = [
  { min: 1.0, nombre: 'Hierro', claveApi: 'hierro3', color: 'text-zinc-300' },
  { min: 1.4, nombre: 'Plata', claveApi: 'plata3', color: 'text-slate-200' },
  { min: 1.9, nombre: 'Oro', claveApi: 'oro3', color: 'text-oro' },
  { min: 2.8, nombre: 'Platino', claveApi: 'platino3', color: 'text-cyan-300' },
  { min: 4.5, nombre: 'Diamante', claveApi: 'diamante3', color: 'text-fuchsia-300' },
  { min: 7.5, nombre: 'Ascendente', claveApi: 'ascendente3', color: 'text-emerald-300' },
  { min: 12.0, nombre: 'Inmortal', claveApi: 'inmortal3', color: 'text-rose-400' },
  { min: 20.0, nombre: 'Radiante', claveApi: 'radiante', color: 'text-oro-brillo' },
]

function rangoDeMultiplicador(m: number): EscalafonRango {
  let actual = ESCALAFON_CRASH[0]
  for (const r of ESCALAFON_CRASH) {
    if (m >= r.min) actual = r
  }
  return actual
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
  const { rangos, mapas } = useValorantMedia()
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
  const multRef = useRef(1.0)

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

  // Atajo accesible: barra espaciadora para retirar al instante durante la subida
  useEffect(() => {
    if (fase !== 'subiendo') return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        retirarEn(multRef.current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fase])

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
    multRef.current = 1.0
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
        multRef.current = crashEnRef.current
        setMult(crashEnRef.current)
        setFase('explotado')
        setHistorial((prev) => [crashEnRef.current, ...prev].slice(0, 12))
        sonidoCrash()
        return
      }

      multRef.current = actual
      setMult(actual)
      rafRef.current = requestAnimationFrame(bucle)
    }

    rafRef.current = requestAnimationFrame(bucle)
  }

  const progresoVisual = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(14))
  const finX = 24 + progresoVisual * 332
  const finY = 166 - Math.pow(progresoVisual, 1.35) * 140
  const ctrlX = 24 + progresoVisual * 208
  const ctrlY = 166 - Math.pow(progresoVisual, 2) * 34
  const colorCurva = fase === 'explotado' ? '#e55353' : fase === 'retirado' ? '#3dd68c' : '#f6d16a'

  const rangoActual = rangoDeMultiplicador(mult)
  const iconoRango = rangos[rangoActual.claveApi]
  const fondoMapa = mapas.abyss?.splash ?? mapas.ascent?.splash

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Monitor VIP de Ascenso Radiante con curva exponencial y rangos oficiales de Valorant */}
      <div className="relative flex min-h-84 flex-col items-center justify-between overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#211c14_0%,#0f0f13_55%,#070709_100%)] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_0_70px_rgba(0,0,0,0.85)]">
        {fondoMapa && (
          <img
            src={fondoMapa}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full object-cover opacity-[0.06] mix-blend-luminosity select-none"
          />
        )}

        {/* Curva SVG exponencial con rejilla de telemetría y cabeza luminosa */}
        <svg
          viewBox="0 0 380 185"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full opacity-80"
          aria-hidden
        >
          <defs>
            <linearGradient id="crash-area-vip" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={colorCurva} stopOpacity="0.36" />
              <stop offset="100%" stopColor={colorCurva} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[40, 82, 124].map((y) => (
            <line key={y} x1="24" y1={y} x2="360" y2={y} stroke="#f2c14e" strokeOpacity="0.08" strokeDasharray="4 5" />
          ))}
          <line x1="24" y1="166" x2="360" y2="166" stroke="#f2c14e" strokeOpacity="0.22" />
          {progresoVisual > 0.004 && (
            <>
              <path
                d={`M24 166 Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${finX.toFixed(1)} ${finY.toFixed(1)} L${finX.toFixed(1)} 166 Z`}
                fill="url(#crash-area-vip)"
              />
              <path
                d={`M24 166 Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${finX.toFixed(1)} ${finY.toFixed(1)}`}
                fill="none"
                stroke={colorCurva}
                strokeWidth="3.5"
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 8px ${colorCurva})` }}
              />
              <circle cx={finX} cy={finY} r="9" fill={colorCurva} fillOpacity="0.25" />
              <circle cx={finX} cy={finY} r="4.5" fill="#ffffff" stroke={colorCurva} strokeWidth="2.5" />
            </>
          )}
        </svg>

        {/* Cabecera + historial de multiplicadores */}
        <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 border border-oro/40 bg-fondo/80 px-2.5 py-1 font-bold tracking-wider text-oro-brillo uppercase">
            <TrendingUp size={14} aria-hidden />
            ASCENSO RADIANTE · CRASH
          </span>
          {historial.length > 0 && (
            <div className="flex flex-wrap gap-1" aria-label="Historial de multiplicadores">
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

        {/* Visor central con Rango Oficial de Valorant en tiempo real */}
        <div className="relative z-10 my-4 flex flex-col items-center gap-2" aria-live="polite">
          <div className="inline-flex items-center gap-2 rounded-full border border-oro/35 bg-fondo/85 px-3.5 py-1 shadow">
            {iconoRango ? (
              <img src={iconoRango} alt="" className="size-6 object-contain" />
            ) : (
              <Rocket size={15} className="text-oro-brillo" aria-hidden />
            )}
            <span className={`text-xs font-extrabold tracking-widest uppercase ${rangoActual.color}`}>
               Escalón {rangoActual.nombre}
            </span>
          </div>

          <p
            className={`font-titulo text-7xl sm:text-8xl leading-none font-bold drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] tabular-nums transition-colors ${
              fase === 'explotado'
                ? 'text-derrota'
                : fase === 'retirado'
                  ? 'text-verde'
                  : mult >= 4.5
                    ? 'text-oro-brillo'
                    : 'text-hueso'
            }`}
          >
            {mult.toFixed(2)}x
          </p>

          <p className="text-sm text-gris">
            {fase === 'subiendo'
              ? `Cobro actual: ${Math.floor(apuestaActiva * mult).toLocaleString('es-ES')} MC · Pulsa Espacio o Retirar`
              : fase === 'retirado'
                ? `¡Retirada limpia! Cobraste +${premioUltimo.toLocaleString('es-ES')} MC`
                : fase === 'explotado'
                  ? `¡SPIKE DETONADA en ${mult.toFixed(2)}x! (−${apuestaActiva.toLocaleString('es-ES')} MC)`
                  : 'Sube de Hierro a Radiante y retírate antes de que estalle la curva.'}
          </p>
        </div>

        {/* Barra de hitos de rango */}
        <div className="relative z-10 grid w-full gap-1.5">
          <div className="flex justify-between text-[10px] font-bold tracking-wider text-gris uppercase">
            <span>1.0x Hierro</span>
            <span>2.8x Platino</span>
            <span>7.5x Ascendente</span>
            <span className="text-oro-brillo">20x Radiante</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-alza/90">
            <div
              className={`h-full transition-all duration-75 ${
                fase === 'explotado' ? 'bg-derrota' : fase === 'retirado' ? 'bg-verde' : 'bg-oro-brillo'
              }`}
              style={{ width: `${Math.round(progresoVisual * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Panel de controles y presets de auto-retiro */}
      <div className="grid content-between gap-4 border border-oro/30 bg-fondo/75 p-5">
        <div className="grid gap-4">
          <div>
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
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[
                { t: '½', fn: () => setApuesta((a) => Math.max(10, Math.floor(a / 2))) },
                { t: '2×', fn: () => setApuesta((a) => Math.min(saldo, Math.max(10, a * 2))) },
                { t: '100', fn: () => setApuesta(Math.min(saldo, 100)) },
                { t: 'MAX', fn: () => setApuesta(saldo) },
              ].map((b) => (
                <button
                  key={b.t}
                  type="button"
                  disabled={fase === 'subiendo' || saldo < 10}
                  onClick={() => {
                    sonidoTick()
                    b.fn()
                  }}
                  className="btn-gris btn-sm font-bold tabular-nums"
                >
                  {b.t}
                </button>
              ))}
            </div>
          </div>

          <div>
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
                className="campo font-bold tabular-nums"
              />
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { v: 0, t: 'OFF' },
                { v: 1.5, t: '1.5x' },
                { v: 2, t: '2.0x' },
                { v: 3, t: '3.0x' },
                { v: 5, t: '5.0x' },
              ].map((p) => (
                <button
                  key={p.t}
                  type="button"
                  disabled={fase === 'subiendo'}
                  onClick={() => {
                    sonidoTick()
                    setAutoRetiro(p.v)
                  }}
                  className={`btn-sm border px-2.5 text-[11px] font-bold tabular-nums ${
                    autoRetiro === p.v
                      ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                      : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
                  }`}
                >
                  {p.t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {fase === 'subiendo' ? (
          <button
            type="button"
            onClick={() => retirarEn(mult)}
            className="btn-verde w-full py-4 text-base font-extrabold shadow-[0_0_25px_rgba(61,214,140,0.4)]"
          >
            <Flame size={17} aria-hidden />
            RETIRAR (+{Math.floor(apuestaActiva * mult).toLocaleString('es-ES')} MC)
          </button>
        ) : (
          <button
            type="button"
            disabled={apuesta < 10 || apuesta > saldo}
            onClick={empezar}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_22px_rgba(242,193,78,0.28)]"
          >
            LANZAR CRASH ({Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)
          </button>
        )}
      </div>
    </div>
  )
}
