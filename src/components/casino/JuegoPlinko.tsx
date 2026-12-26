import { useEffect, useRef, useState } from 'react'
import { Pause, Repeat, Sparkles } from 'lucide-react'
import {
  MULTIPLICADORES_PLINKO,
  sortearCaidaPlinko,
  type FilasPlinko,
  type RiesgoPlinko,
} from '../../lib/casino'
import { sonidoMoneda, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { useValorantMedia } from '../../lib/valorantApi'

interface OrbeActivo {
  id: number
  apuesta: number
  filas: FilasPlinko
  pasos: (-1 | 1)[]
  indiceCubeta: number
  multiplicador: number
  inicioMs: number
  duracionPorFila: number
  ultimoNivelSonado: number
}

function colorCubeta(mult: number): { fondo: string; texto: string; borde: string } {
  if (mult >= 25) return { fondo: '#f2c14e', texto: '#09090b', borde: '#fff3c4' }
  if (mult >= 4) return { fondo: '#e07a48', texto: '#09090b', borde: '#fdba74' }
  if (mult >= 1.3) return { fondo: '#3dd68c', texto: '#09090b', borde: '#86efac' }
  if (mult >= 0.95) return { fondo: '#27272f', texto: '#f4f0e8', borde: '#a1a1aa' }
  return { fondo: '#17171d', texto: '#9ca3af', borde: '#3f3f46' }
}

export function JuegoPlinko({
  saldo,
  onCobrarApuesta,
  onPremio,
}: {
  saldo: number
  onCobrarApuesta: (monto: number) => void
  onPremio: (premio: number) => void
}) {
  const { mapas } = useValorantMedia()
  const [apuesta, setApuesta] = useState(50)
  const [filas, setFilas] = useState<FilasPlinko>(12)
  const [riesgo, setRiesgo] = useState<RiesgoPlinko>('medio')
  const [autoOn, setAutoOn] = useState(false)
  const [orbesVista, setOrbesVista] = useState<{ id: number; x: number; y: number }[]>([])
  const [clavijasBrillo, setClavijasBrillo] = useState<Set<string>>(new Set())
  const [cubetaActiva, setCubetaActiva] = useState<number | null>(null)
  const [historial, setHistorial] = useState<{ id: number; mult: number; premio: number }[]>([])

  const orbesRef = useRef<OrbeActivo[]>([])
  const idOrbeRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const onPremioRef = useRef(onPremio)
  onPremioRef.current = onPremio

  const tabla = MULTIPLICADORES_PLINKO[filas][riesgo]

  // Geometría en coordenadas SVG 600 × 440
  const anchoSvg = 600
  const altoSvg = 430
  const topY = 38
  const bottomY = 374
  const pasoY = (bottomY - topY) / filas
  const pasoX = Math.min(36, 470 / (filas + 2))

  const posX = (nivel: number, colDerechas: number) => {
    // En el nivel `r` hay `r + 1` huecos centrados en 300; en clavijas la fila `r` (0..filas-1) tiene `r + 3` clavijas
    const offset = colDerechas - nivel / 2
    return anchoSvg / 2 + offset * pasoX
  }

  const arrancarBucle = () => {
    if (rafRef.current !== null) return
    const tick = (ahora: number) => {
      const vivos: OrbeActivo[] = []
      const puntos: { id: number; x: number; y: number }[] = []
      const brillos = new Set<string>()

      for (const o of orbesRef.current) {
        const progresoTotal = (ahora - o.inicioMs) / o.duracionPorFila
        const filaActual = Math.floor(progresoTotal)

        if (filaActual >= o.filas) {
          // ¡Aterrizó en la cubeta final!
          const premio = Math.floor(o.apuesta * o.multiplicador)
          if (premio > 0) onPremioRef.current(premio)
          if (o.multiplicador >= 15) sonidoRareza('reliquia')
          else if (o.multiplicador >= 2) sonidoVictoria()
          else if (o.multiplicador >= 1) sonidoMoneda()
          else sonidoTick()

          setCubetaActiva(o.indiceCubeta)
          setHistorial((prev) => [{ id: o.id, mult: o.multiplicador, premio }, ...prev].slice(0, 10))
          continue
        }

        if (filaActual > o.ultimoNivelSonado && filaActual >= 0) {
          o.ultimoNivelSonado = filaActual
          sonidoTick()
        }

        let derAcum = 0
        for (let i = 0; i < Math.max(0, filaActual); i++) {
          if (o.pasos[i] === 1) derAcum += 1
        }

        if (progresoTotal < 0) {
          puntos.push({ id: o.id, x: anchoSvg / 2, y: topY - 16 })
          vivos.push(o)
          continue
        }

        const t = progresoTotal - filaActual // 0..1 dentro del salto actual
        const sigDer = derAcum + (o.pasos[filaActual] === 1 ? 1 : 0)
        const x0 = posX(filaActual, derAcum)
        const x1 = posX(filaActual + 1, sigDer)
        const y0 = topY + filaActual * pasoY
        const y1 = topY + (filaActual + 1) * pasoY

        // Salto parabólico realista sobre cada clavija
        const x = x0 + (x1 - x0) * t
        const arco = Math.sin(t * Math.PI) * -5.5
        const y = y0 + (y1 - y0) * (t * t) + arco

        // La clavija golpeada al inicio de este tramo está justo debajo de (x0, y0 + pasoY * 0.22)
        if (t < 0.42) {
          brillos.add(`${filaActual}-${derAcum + 1}`)
        }

        puntos.push({ id: o.id, x, y })
        vivos.push(o)
      }

      orbesRef.current = vivos
      setOrbesVista(puntos)
      setClavijasBrillo(brillos)

      if (vivos.length > 0) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const lanzarOrbe = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (monto < 10 || monto > saldo) {
      setAutoOn(false)
      return
    }
    onCobrarApuesta(monto)
    const caida = sortearCaidaPlinko(filas, riesgo)
    idOrbeRef.current += 1
    const nuevo: OrbeActivo = {
      id: idOrbeRef.current,
      apuesta: monto,
      filas,
      pasos: caida.pasos,
      indiceCubeta: caida.indiceCubeta,
      multiplicador: caida.multiplicador,
      inicioMs: performance.now(),
      duracionPorFila: filas === 16 ? 105 : filas === 12 ? 125 : 150,
      ultimoNivelSonado: -1,
    }
    orbesRef.current = [...orbesRef.current, nuevo]
    arrancarBucle()
  }

  // Modo Auto-Lanzamiento continuo (lluvia de orbes cada 340 ms)
  useEffect(() => {
    if (!autoOn) return
    const monto = Math.max(10, Math.floor(apuesta))
    if (saldo < 10 || monto > saldo) {
      setAutoOn(false)
      return
    }
    const id = window.setTimeout(() => {
      lanzarOrbe()
    }, 340)
    return () => window.clearTimeout(id)
  }, [autoOn, saldo, apuesta, filas, riesgo, orbesVista.length])

  const hayOrbesEnVuelo = orbesVista.length > 0
  const fondoMapa = mapas.lotus?.splash ?? mapas.sunset?.splash

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Pirámide VIP de Plinko con animación multi-orbe */}
      <div className="relative grid gap-3 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#221d14_0%,#101015_58%,#070709_100%)] p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.25)]">
        {fondoMapa && (
          <img
            src={fondoMapa}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full object-cover opacity-[0.05] mix-blend-luminosity select-none"
          />
        )}

        {/* Cabecera + últimos premios */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-oro/20 pb-2.5 text-xs">
          <div>
            <h3 className="font-titulo text-2xl leading-none font-bold tracking-wider text-oro-brillo uppercase">
              PLINKO DE RADIANITA · {filas} FILAS
            </h3>
            <p className="text-[11px] text-gris">
              Lanza varios orbes a la vez · Riesgo {riesgo.toUpperCase()} · Extremos hasta x{tabla[0]}
            </p>
          </div>

          {historial.length > 0 && (
            <div className="flex flex-wrap gap-1" aria-label="Últimos multiplicadores de Plinko">
              {historial.slice(0, 7).map((h) => {
                const col = colorCubeta(h.mult)
                return (
                  <span
                    key={h.id}
                    style={{ backgroundColor: col.fondo, color: col.texto, borderColor: col.borde }}
                    className="rounded-xs border px-1.5 py-0.5 font-mono text-[11px] font-black tabular-nums"
                  >
                    {h.mult}x
                  </span>
                )
              })}
            </div>
          )}
        </div>

        {/* Lienzo SVG de clavijas, orbes y cubetas */}
        <div className="relative z-10 mx-auto w-full max-w-[620px]">
          <svg viewBox={`0 0 ${anchoSvg} ${altoSvg}`} className="w-full select-none" role="img" aria-label="Pirámide de clavijas Plinko">
            <defs>
              <radialGradient id="orbe-radianita" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#f6d16a" />
                <stop offset="100%" stopColor="#c98c20" />
              </radialGradient>
            </defs>

            {/* Boquilla emisora superior */}
            <polygon points="286,8 314,8 307,22 293,22" fill="#1c1a17" stroke="#f2c14e" strokeWidth="1.5" />

            {/* Filas de clavijas: la fila r (0..filas-1) tiene r + 3 clavijas */}
            {Array.from({ length: filas }, (_, r) => {
              const numClavijas = r + 3
              const cy = topY + r * pasoY + pasoY * 0.25
              return Array.from({ length: numClavijas }, (__, c) => {
                const cx = anchoSvg / 2 + (c - (numClavijas - 1) / 2) * pasoX
                const encendida = clavijasBrillo.has(`${r}-${c}`)
                return (
                  <g key={`${r}-${c}`}>
                    {encendida && (
                      <circle cx={cx} cy={cy} r={8.5} fill="#f6d16a" fillOpacity={0.32} />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={encendida ? 4.4 : 3.3}
                      fill={encendida ? '#fff4c2' : '#d4a853'}
                    />
                  </g>
                )
              })
            })}

            {/* Orbes en caída libre */}
            {orbesVista.map((o) => (
              <g key={o.id}>
                <circle cx={o.x} cy={o.y} r={10} fill="#f6d16a" fillOpacity={0.22} />
                <circle cx={o.x} cy={o.y} r={6.2} fill="url(#orbe-radianita)" stroke="#ffffff" strokeWidth={0.8} />
              </g>
            ))}

            {/* Cubetas multiplicadoras en la base (filas + 1 cubetas) */}
            {tabla.map((mult, idx) => {
              const cx = posX(filas, idx)
              const w = Math.max(20, pasoX - 3.5)
              const h = 28
              const activa = cubetaActiva === idx
              const col = colorCubeta(mult)
              const yBase = bottomY + 10 + (activa ? 4 : 0)
              return (
                <g key={idx}>
                  <rect
                    x={cx - w / 2}
                    y={yBase}
                    width={w}
                    height={h}
                    rx={4}
                    fill={col.fondo}
                    stroke={activa ? '#ffffff' : col.borde}
                    strokeWidth={activa ? 2 : 1}
                  />
                  <text
                    x={cx}
                    y={yBase + h / 2 + 3.5}
                    textAnchor="middle"
                    fill={col.texto}
                    fontSize={filas === 16 ? 8.5 : filas === 12 ? 9.5 : 11}
                    fontWeight="800"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {mult}x
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      {/* Panel de controles: Apuesta, Riesgo, Filas y Auto-Lluvia */}
      <div className="grid content-between gap-4 border border-oro/30 bg-fondo/75 p-5">
        <div className="grid gap-4">
          <div>
            <label className="grid gap-1 text-xs font-semibold tracking-wider text-gris uppercase">
              1. Apuesta por orbe (MC)
              <input
                type="number"
                min={10}
                max={Math.max(10, saldo)}
                value={apuesta}
                onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
                className="campo font-titulo text-2xl font-bold tabular-nums"
              />
            </label>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[
                { t: '½', fn: () => setApuesta((a) => Math.max(10, Math.floor(a / 2))) },
                { t: '2×', fn: () => setApuesta((a) => Math.min(saldo, Math.max(10, a * 2))) },
                { t: '50', fn: () => setApuesta(Math.min(saldo, 50)) },
                { t: '100', fn: () => setApuesta(Math.min(saldo, 100)) },
              ].map((b) => (
                <button
                  key={b.t}
                  type="button"
                  disabled={saldo < 10}
                  onClick={() => {
                    sonidoTick()
                    b.fn()
                  }}
                  className="btn-gris btn-sm font-bold"
                >
                  {b.t}
                </button>
              ))}
            </div>
          </div>

          <div role="radiogroup" aria-label="Nivel de riesgo de Plinko">
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">
              2. Nivel de riesgo
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(['bajo', 'medio', 'alto'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={riesgo === r}
                  disabled={hayOrbesEnVuelo}
                  onClick={() => {
                    sonidoTick()
                    setRiesgo(r)
                    setCubetaActiva(null)
                  }}
                  className={`btn-sm border font-bold uppercase ${
                    riesgo === r
                      ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                      : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div role="radiogroup" aria-label="Número de filas de clavijas">
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">
              3. Filas de clavijas {hayOrbesEnVuelo && <span className="text-[10px] text-oro">(espera a que caigan)</span>}
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {([8, 12, 16] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={filas === n}
                  disabled={hayOrbesEnVuelo}
                  onClick={() => {
                    sonidoTick()
                    setFilas(n)
                    setCubetaActiva(null)
                  }}
                  className={`btn-sm border font-bold tabular-nums ${
                    filas === n
                      ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                      : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
                  }`}
                >
                  {n} filas
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          <button
            type="button"
            disabled={!autoOn && (apuesta < 10 || apuesta > saldo)}
            onClick={() => setAutoOn((a) => !a)}
            aria-pressed={autoOn}
            className={`btn w-full border py-2.5 text-xs font-bold uppercase ${
              autoOn
                ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                : 'border-linea/60 bg-alza/60 text-gris hover:text-hueso'
            }`}
          >
            {autoOn ? <Pause size={14} aria-hidden /> : <Repeat size={14} aria-hidden />}
            {autoOn ? 'PARAR LLUVIA AUTO' : 'AUTO-LANZAMIENTO'}
          </button>

          <button
            type="button"
            disabled={apuesta < 10 || apuesta > saldo}
            onClick={lanzarOrbe}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_24px_rgba(242,193,78,0.28)]"
          >
            <Sparkles size={16} aria-hidden />
            LANZAR ORBE ({Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)
          </button>
        </div>
      </div>
    </div>
  )
}
