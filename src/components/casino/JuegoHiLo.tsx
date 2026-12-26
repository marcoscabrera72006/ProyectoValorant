import { useState } from 'react'
import { ArrowDown, ArrowUp, Crown, FastForward, Flame, Sparkles } from 'lucide-react'
import {
  evaluarPasoHiLo,
  opcionesHiLo,
  sortearCartaHiLo,
  type CartaBaraja,
} from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'

const MAX_SALTOS = 3

function NaipeHiLo({ carta, claveAnim }: { carta: CartaBaraja; claveAnim: number }) {
  const esRoja = carta.palo === '♥' || carta.palo === '♦'
  const esFigura = carta.valor === 'J' || carta.valor === 'Q' || carta.valor === 'K'

  return (
    <div
      key={claveAnim}
      className={`naipe-entrada relative flex h-44 w-31 sm:h-48 sm:w-34 flex-col justify-between rounded-xl border-2 border-oro/60 bg-gradient-to-br from-[#fffdf8] via-[#f6f0e4] to-[#e7decb] p-3 shadow-[0_20px_45px_rgba(0,0,0,0.8)] select-none ${
        esRoja ? 'text-[#b91c1c]' : 'text-[#141419]'
      }`}
    >
      <div aria-hidden className="pointer-events-none absolute inset-2 rounded-lg border border-[#d6c7ab]/80" />
      <div className="relative z-10 flex flex-col leading-none">
        <span className="font-titulo text-2xl leading-none font-black">{carta.valor}</span>
        <span className="text-sm">{carta.palo}</span>
      </div>

      <div className="relative z-10 grid place-items-center">
        {esFigura ? (
          <div className="flex flex-col items-center gap-1 rounded-lg border border-oro/60 bg-oro/15 px-3 py-1.5">
            <Crown size={22} className="text-amber-600" aria-hidden />
            <span className="font-titulo text-3xl leading-none font-black">{carta.valor}</span>
          </div>
        ) : (
          <span className="text-5xl leading-none">{carta.palo}</span>
        )}
      </div>

      <div className="relative z-10 flex rotate-180 flex-col leading-none">
        <span className="font-titulo text-2xl leading-none font-black">{carta.valor}</span>
        <span className="text-sm">{carta.palo}</span>
      </div>
    </div>
  )
}

export function JuegoHiLo({
  saldo,
  onCobrarApuesta,
  onPremio,
}: {
  saldo: number
  onCobrarApuesta: (monto: number) => void
  onPremio: (premio: number) => void
}) {
  const [apuesta, setApuesta] = useState(50)
  const [fase, setFase] = useState<'apostar' | 'jugando' | 'perdido' | 'cobrado'>('apostar')
  const [apuestaActiva, setApuestaActiva] = useState(0)
  const [cartaActual, setCartaActual] = useState<CartaBaraja>(() => sortearCartaHiLo())
  const [cadena, setCadena] = useState<CartaBaraja[]>([])
  const [multTotal, setMultTotal] = useState(1)
  const [aciertos, setAciertos] = useState(0)
  const [saltosRestantes, setSaltosRestantes] = useState(MAX_SALTOS)
  const [pasoId, setPasoId] = useState(1)
  const [ultimoPremio, setUltimoPremio] = useState(0)

  const ops = opcionesHiLo(cartaActual)
  const cobroActual = Math.floor(apuestaActiva * multTotal)

  const iniciar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (fase === 'jugando' || monto < 10 || monto > saldo) return
    onCobrarApuesta(monto)
    sonidoTick()
    const inicial = sortearCartaHiLo()
    setApuestaActiva(monto)
    setCartaActual(inicial)
    setCadena([inicial])
    setMultTotal(1)
    setAciertos(0)
    setSaltosRestantes(MAX_SALTOS)
    setUltimoPremio(0)
    setPasoId((n) => n + 1)
    setFase('jugando')
  }

  const adivinar = (eleccion: 'alta' | 'baja') => {
    if (fase !== 'jugando') return
    const siguiente = sortearCartaHiLo()
    const ev = evaluarPasoHiLo(cartaActual, siguiente, eleccion)
    setCartaActual(siguiente)
    setCadena((prev) => [...prev.slice(-7), siguiente])
    setPasoId((n) => n + 1)

    if (!ev.acierta) {
      setFase('perdido')
      sonidoCrash()
      return
    }

    const nuevoMult = Math.floor(multTotal * ev.multPaso * 100) / 100
    setMultTotal(nuevoMult)
    setAciertos((n) => n + 1)
    sonidoMoneda()
  }

  const saltarCarta = () => {
    if (fase !== 'jugando' || saltosRestantes <= 0) return
    sonidoTick()
    const nueva = sortearCartaHiLo()
    setCartaActual(nueva)
    setCadena((prev) => [...prev.slice(-7), nueva])
    setSaltosRestantes((s) => s - 1)
    setPasoId((n) => n + 1)
  }

  const cobrar = () => {
    if (fase !== 'jugando' || aciertos <= 0) return
    const premio = Math.floor(apuestaActiva * multTotal)
    setUltimoPremio(premio)
    setFase('cobrado')
    if (multTotal >= 8) sonidoRareza('reliquia')
    else sonidoVictoria()
    onPremio(premio)
  }

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Mesa VIP de Hi-Lo Encadenado */}
      <div className="relative flex flex-col justify-between gap-6 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#241e15_0%,#111115_56%,#070709_100%)] p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.25)]">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.04]" aria-hidden>
          <Logo alto={220} />
        </div>

        {/* Cabecera */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-oro/20 pb-3 text-xs">
          <div>
            <h3 className="font-titulo text-2xl leading-none font-bold tracking-wider text-oro-brillo uppercase">
              HI-LO VIP · RACHA DE CARTAS
            </h3>
            <p className="text-[11px] text-gris">
              A = 1 (más baja) · K = 13 (más alta) · Encadena aciertos o salta cartas difíciles
            </p>
          </div>
          <span className="border border-oro/40 bg-fondo/85 px-3 py-1 font-mono font-bold text-oro-brillo tabular-nums">
            Bote: {multTotal.toFixed(2)}x
          </span>
        </div>

        {/* Escenario central: Botón Alta — Naipe — Botón Baja */}
        <div className="relative z-10 my-2 grid items-center justify-items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <button
            type="button"
            disabled={fase !== 'jugando'}
            onClick={() => adivinar('alta')}
            className="grid w-full max-w-52 justify-items-center gap-1 rounded-md border-2 border-emerald-400/50 bg-emerald-950/35 p-4 text-center transition-all hover:-translate-y-0.5 hover:border-emerald-300 disabled:opacity-40"
          >
            <ArrowUp size={24} className="text-verde" aria-hidden />
            <span className="font-titulo text-xl font-bold text-hueso uppercase">
              {ops.alta.etiqueta}
            </span>
            <span className="font-mono text-xs font-bold text-verde tabular-nums">
              {(ops.alta.prob * 100).toFixed(1)}% · x{ops.alta.mult.toFixed(2)}
            </span>
          </button>

          <div className="flex flex-col items-center gap-2">
            <NaipeHiLo carta={cartaActual} claveAnim={pasoId} />
            {fase === 'jugando' && (
              <button
                type="button"
                disabled={saltosRestantes <= 0}
                onClick={saltarCarta}
                className="btn-gris btn-sm border-oro/35 text-[11px]"
              >
                <FastForward size={12} aria-hidden />
                Saltar carta ({saltosRestantes}/{MAX_SALTOS})
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={fase !== 'jugando'}
            onClick={() => adivinar('baja')}
            className="grid w-full max-w-52 justify-items-center gap-1 rounded-md border-2 border-amber-400/50 bg-amber-950/35 p-4 text-center transition-all hover:-translate-y-0.5 hover:border-oro-brillo disabled:opacity-40"
          >
            <ArrowDown size={24} className="text-oro-brillo" aria-hidden />
            <span className="font-titulo text-xl font-bold text-hueso uppercase">
              {ops.baja.etiqueta}
            </span>
            <span className="font-mono text-xs font-bold text-oro-brillo tabular-nums">
              {(ops.baja.prob * 100).toFixed(1)}% · x{ops.baja.mult.toFixed(2)}
            </span>
          </button>
        </div>

        {/* Tira histórica de la racha actual + mensaje accesible */}
        <div className="relative z-10 grid gap-2 border-t border-oro/20 pt-3" aria-live="polite">
          {cadena.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="mr-1 text-[10px] font-bold tracking-wider text-gris uppercase">Secuencia:</span>
              {cadena.map((c, idx) => {
                const roja = c.palo === '♥' || c.palo === '♦'
                return (
                  <span
                    key={idx}
                    className={`rounded-xs border border-oro/35 bg-[#faf6ed] px-2 py-0.5 text-xs font-extrabold ${
                      roja ? 'text-[#b91c1c]' : 'text-[#141419]'
                    }`}
                  >
                    {c.valor}
                    {c.palo}
                  </span>
                )
              })}
            </div>
          )}

          <p className="text-center font-titulo text-xl font-bold text-hueso sm:text-2xl">
            {fase === 'jugando'
              ? aciertos === 0
                ? 'Predice la siguiente carta para multiplicar tu apuesta'
                : `${aciertos} ${aciertos === 1 ? 'acierto' : 'aciertos'} (${multTotal.toFixed(2)}x) · Puedes cobrar ya +${cobroActual.toLocaleString('es-ES')} MC`
              : fase === 'cobrado'
                ? `¡Racha cobrada! Te llevas +${ultimoPremio.toLocaleString('es-ES')} MC (${multTotal.toFixed(2)}x)`
                : fase === 'perdido'
                  ? `Salió ${cartaActual.valor}${cartaActual.palo} y se cortó la racha (−${apuestaActiva.toLocaleString('es-ES')} MC)`
                  : 'Inicia una mano y encadena predicciones Alta / Baja.'}
          </p>
        </div>
      </div>

      {/* Panel lateral */}
      <div className="grid content-between gap-4 border border-oro/30 bg-fondo/75 p-5">
        <div className="grid gap-4">
          <div>
            <label className="grid gap-1 text-xs font-semibold tracking-wider text-gris uppercase">
              Apuesta inicial (MC)
              <input
                type="number"
                min={10}
                max={Math.max(10, saldo)}
                value={apuesta}
                disabled={fase === 'jugando'}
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
                  disabled={fase === 'jugando' || saldo < 10}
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

          <div className="grid gap-1.5 border border-oro/25 bg-alza/45 p-3 text-xs text-gris">
            <div className="flex justify-between">
              <span>Aciertos en racha</span>
              <b className="text-hueso tabular-nums">{aciertos}</b>
            </div>
            <div className="flex justify-between">
              <span>Multiplicador acumulado</span>
              <b className="text-oro-brillo tabular-nums">{multTotal.toFixed(2)}x</b>
            </div>
            <div className="flex justify-between">
              <span>Saltos disponibles</span>
              <b className="text-hueso tabular-nums">{saltosRestantes}</b>
            </div>
          </div>
        </div>

        {fase === 'jugando' ? (
          <button
            type="button"
            disabled={aciertos === 0}
            onClick={cobrar}
            className="btn-verde w-full py-3.5 text-base font-extrabold shadow-[0_0_24px_rgba(61,214,140,0.35)] disabled:opacity-45"
          >
            <Flame size={16} aria-hidden />
            {aciertos > 0
              ? `COBRAR +${cobroActual.toLocaleString('es-ES')} MC`
              : 'Acierta 1 carta para cobrar'}
          </button>
        ) : (
          <button
            type="button"
            disabled={apuesta < 10 || apuesta > saldo}
            onClick={iniciar}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_24px_rgba(242,193,78,0.28)]"
          >
            <Sparkles size={16} aria-hidden />
            REPARTIR HI-LO ({Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)
          </button>
        )}
      </div>
    </div>
  )
}
