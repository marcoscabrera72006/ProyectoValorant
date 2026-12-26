import { useMemo, useState } from 'react'
import { Bomb, Dices, Flame, Gem, ShieldCheck, Sparkles } from 'lucide-react'
import {
  TOTAL_CASILLAS_MINAS,
  generarTableroMinas,
  multiplicadorMinas,
} from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { claveValorant, useArmasValorant, useValorantMedia } from '../../lib/valorantApi'
import { Logo } from '../Logo'

const PRESETS_MINAS = [1, 3, 5, 10, 15] as const
const AGENTES_RADIANITA = ['Jett', 'Reyna', 'Chamber', 'Omen', 'Killjoy', 'Cypher', 'Sova', 'Raze', 'Clove'] as const

type FaseMinas = 'configurando' | 'jugando' | 'explotado' | 'cobrado'

export function JuegoMinas({
  saldo,
  onCobrarApuesta,
  onPremio,
}: {
  saldo: number
  onCobrarApuesta: (monto: number) => void
  onPremio: (premio: number) => void
}) {
  const { agentes, roles } = useValorantMedia()
  const armas = useArmasValorant()

  const [apuesta, setApuesta] = useState(50)
  const [numMinas, setNumMinas] = useState(3)
  const [fase, setFase] = useState<FaseMinas>('configurando')
  const [apuestaActiva, setApuestaActiva] = useState(0)
  const [tablero, setTablero] = useState<boolean[]>(() => Array(TOTAL_CASILLAS_MINAS).fill(false))
  const [abiertas, setAbiertas] = useState<Set<number>>(new Set())
  const [minaDetonada, setMinaDetonada] = useState<number | null>(null)
  const [ultimoPremio, setUltimoPremio] = useState(0)

  const aciertos = abiertas.size
  const totalSeguras = TOTAL_CASILLAS_MINAS - numMinas
  const multActual = aciertos > 0 ? multiplicadorMinas(numMinas, aciertos) : 1
  const multSiguiente = aciertos < totalSeguras ? multiplicadorMinas(numMinas, aciertos + 1) : multActual
  const cobroActual = Math.floor(apuestaActiva * multActual)

  // Escalera visual de próximos multiplicadores
  const escalera = useMemo(() => {
    const inicio = Math.max(1, aciertos)
    const pasos: { k: number; m: number }[] = []
    for (let k = inicio; k <= Math.min(totalSeguras, inicio + 4); k++) {
      pasos.push({ k, m: multiplicadorMinas(numMinas, k) })
    }
    return pasos
  }, [numMinas, aciertos, totalSeguras])

  const iniciarPartida = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (fase === 'jugando' || monto < 10 || monto > saldo) return
    onCobrarApuesta(monto)
    sonidoTick()
    setApuestaActiva(monto)
    setTablero(generarTableroMinas(numMinas))
    setAbiertas(new Set())
    setMinaDetonada(null)
    setUltimoPremio(0)
    setFase('jugando')
  }

  const cobrar = (forzarAciertos?: number, conjuntoFinal?: Set<number>) => {
    if (fase !== 'jugando' && forzarAciertos === undefined) return
    const k = forzarAciertos ?? aciertos
    if (k <= 0) return
    const m = multiplicadorMinas(numMinas, k)
    const premio = Math.floor(apuestaActiva * m)
    if (conjuntoFinal) setAbiertas(conjuntoFinal)
    setUltimoPremio(premio)
    setFase('cobrado')
    if (m >= 8) sonidoRareza('reliquia')
    else sonidoVictoria()
    onPremio(premio)
  }

  const destaparCasilla = (idx: number) => {
    if (fase !== 'jugando' || abiertas.has(idx)) return
    if (tablero[idx]) {
      setMinaDetonada(idx)
      setFase('explotado')
      sonidoCrash()
      return
    }

    const siguientes = new Set(abiertas)
    siguientes.add(idx)
    const nuevosAciertos = siguientes.size

    if (nuevosAciertos >= totalSeguras) {
      // ¡Tablero perfecto completado! Auto-cobro inmediato.
      cobrar(nuevosAciertos, siguientes)
    } else {
      sonidoMoneda()
      setAbiertas(siguientes)
    }
  }

  const elegirAlAzar = () => {
    if (fase !== 'jugando') return
    const libres: number[] = []
    for (let i = 0; i < TOTAL_CASILLAS_MINAS; i++) {
      if (!abiertas.has(i)) libres.push(i)
    }
    if (libres.length === 0) return
    const azar = libres[Math.floor(Math.random() * libres.length)]
    destaparCasilla(azar)
  }

  const revelarTodo = fase === 'explotado' || fase === 'cobrado'

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Tablero Táctico 5×5 de Minas de Radianita */}
      <div className="relative grid gap-4 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#211d15_0%,#101116_58%,#070709_100%)] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.25)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-oro-brillo to-transparent"
        />

        {/* Cabecera + escalera de multiplicadores */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-oro/20 pb-3">
          <div className="flex items-center gap-2.5">
            {roles.Centinela ? (
              <img src={roles.Centinela} alt="" className="size-5 opacity-80" />
            ) : (
              <ShieldCheck size={18} className="text-oro-brillo" aria-hidden />
            )}
            <div>
              <h3 className="font-titulo text-2xl leading-none font-bold tracking-wider text-oro-brillo uppercase">
                MINAS DE RADIANITA · 5×5
              </h3>
              <p className="text-[11px] text-gris">
                Descubre cristales y agentes sin pisar las {numMinas} {numMinas === 1 ? 'Spike oculta' : 'Spikes ocultas'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {escalera.map((p) => {
              const actual = aciertos === p.k && fase === 'jugando'
              const siguiente = aciertos + 1 === p.k && fase === 'jugando'
              return (
                <span
                  key={p.k}
                  className={`border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                    actual
                      ? 'border-verde bg-verde/20 text-verde'
                      : siguiente
                        ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                        : 'border-linea/50 bg-fondo/75 text-gris'
                  }`}
                >
                  {p.k}💎 {p.m.toFixed(2)}x
                </span>
              )
            })}
          </div>
        </div>

        {/* Parrilla 5×5 */}
        <div
          role="grid"
          aria-label="Tablero de 25 casillas de Minas de Radianita"
          className="mx-auto grid w-full max-w-[440px] grid-cols-5 gap-2 sm:gap-2.5"
        >
          {Array.from({ length: TOTAL_CASILLAS_MINAS }, (_, idx) => {
            const fila = Math.floor(idx / 5) + 1
            const col = (idx % 5) + 1
            const abierta = abiertas.has(idx)
            const esMina = tablero[idx]
            const fueLaQueExploto = minaDetonada === idx
            const mostrarRevelada = revelarTodo && !abierta
            const nombreAgente = AGENTES_RADIANITA[idx % AGENTES_RADIANITA.length]
            const iconoAgente = agentes[claveValorant(nombreAgente)]?.icono

            return (
              <button
                key={idx}
                type="button"
                disabled={fase !== 'jugando' || abierta}
                onClick={() => destaparCasilla(idx)}
                aria-label={
                  abierta
                    ? `Fila ${fila} columna ${col}: Radianita segura`
                    : fueLaQueExploto
                      ? `Fila ${fila} columna ${col}: Spike detonada`
                      : `Destapar casilla fila ${fila} columna ${col}`
                }
                className={`group relative grid aspect-square place-items-center overflow-hidden rounded-sm border-2 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                  fueLaQueExploto
                    ? 'premio-vip-pop border-derrota bg-gradient-to-b from-red-600/45 to-red-950/90 shadow-[0_0_28px_rgba(240,84,96,0.75)]'
                    : abierta
                      ? 'premio-vip-pop border-oro-brillo bg-gradient-to-b from-emerald-500/25 via-oro/15 to-fondo shadow-[0_0_22px_rgba(61,214,140,0.3)]'
                      : mostrarRevelada
                        ? esMina
                          ? 'border-derrota/40 bg-red-950/30 opacity-65'
                          : 'border-linea/40 bg-fondo/50 opacity-45'
                        : fase === 'jugando'
                          ? 'cursor-pointer border-oro/35 bg-gradient-to-b from-[#1e1d24] to-[#101015] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_14px_rgba(0,0,0,0.5)] hover:-translate-y-0.5 hover:border-oro-brillo hover:from-[#29251d]'
                          : 'border-linea/45 bg-[#121217] opacity-80'
                }`}
              >
                {fueLaQueExploto || (mostrarRevelada && esMina) ? (
                  <div className="flex flex-col items-center gap-0.5 text-derrota">
                    <Bomb size={fueLaQueExploto ? 28 : 22} className={fueLaQueExploto ? 'animate-bounce' : ''} aria-hidden />
                    <span className="text-[8px] font-black tracking-widest uppercase">SPIKE</span>
                  </div>
                ) : abierta || (mostrarRevelada && !esMina) ? (
                  <div className="flex flex-col items-center gap-0.5">
                    {iconoAgente ? (
                      <img
                        src={iconoAgente}
                        alt=""
                        draggable={false}
                        className="size-10 rounded-xs border border-oro/50 bg-fondo/80 object-cover sm:size-11"
                      />
                    ) : (
                      <Gem size={24} className="text-emerald-300" aria-hidden />
                    )}
                    <span className="text-[8px] font-black tracking-wider text-oro-brillo uppercase">
                      {abierta ? 'SEGURA' : nombreAgente}
                    </span>
                  </div>
                ) : (
                  <div className="grid place-items-center opacity-35 transition-opacity group-hover:opacity-80">
                    <div className="size-2.5 rotate-45 border border-oro-brillo bg-oro/30" />
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Estado inferior accesible */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-oro/20 pt-3" aria-live="polite">
          <p className="font-titulo text-xl font-bold text-hueso sm:text-2xl">
            {fase === 'jugando'
              ? aciertos === 0
                ? `Elige una casilla · Próximo acierto paga ${multSiguiente.toFixed(2)}x`
                : `${aciertos} ${aciertos === 1 ? 'cristal seguro' : 'cristales seguros'} (${multActual.toFixed(2)}x) → Siguiente: ${multSiguiente.toFixed(2)}x`
              : fase === 'cobrado'
                ? `¡Retirada táctica con éxito! Cobras +${ultimoPremio.toLocaleString('es-ES')} MC (${multActual.toFixed(2)}x)`
                : fase === 'explotado'
                  ? `¡SPIKE DETONADA! Perdiste la incursión de ${apuestaActiva.toLocaleString('es-ES')} MC`
                  : 'Configura tu apuesta y el número de Spikes para iniciar la incursión.'}
          </p>
          {armas.operator && (
            <img src={armas.operator} alt="" aria-hidden className="hidden h-5 object-contain opacity-30 sm:block" />
          )}
        </div>
      </div>

      {/* Panel de configuración y cobro */}
      <div className="grid content-between gap-4 border border-oro/30 bg-fondo/75 p-5">
        <div className="grid gap-4">
          <div>
            <label className="grid gap-1 text-xs font-semibold tracking-wider text-gris uppercase">
              1. Apuesta (MC)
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

          <div>
            <div className="flex items-center justify-between text-xs font-semibold tracking-wider uppercase">
              <label htmlFor="selector-minas" className="text-gris">
                2. Spikes ocultas (1–24)
              </label>
              <span className="font-bold text-oro-brillo tabular-nums">
                {numMinas} Spikes · {25 - numMinas} Seguras
              </span>
            </div>
            <input
              id="selector-minas"
              type="range"
              min={1}
              max={24}
              value={numMinas}
              disabled={fase === 'jugando'}
              onChange={(e) => setNumMinas(Number(e.target.value))}
              className="mt-2 w-full accent-oro"
            />
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {PRESETS_MINAS.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={fase === 'jugando'}
                  onClick={() => {
                    sonidoTick()
                    setNumMinas(m)
                  }}
                  className={`btn-sm border font-bold tabular-nums ${
                    numMinas === m
                      ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                      : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Tarjeta informativa de ganancia actual y siguiente */}
          <div className="grid grid-cols-2 gap-2 border border-oro/25 bg-alza/45 p-3 text-xs">
            <div>
              <p className="text-[10px] tracking-wider text-gris uppercase">Multiplicador</p>
              <p className="mt-0.5 font-titulo text-2xl font-bold text-oro-brillo tabular-nums">
                {multActual.toFixed(2)}x
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider text-gris uppercase">Siguiente casilla</p>
              <p className="mt-0.5 font-titulo text-2xl font-bold text-verde tabular-nums">
                {multSiguiente.toFixed(2)}x
              </p>
            </div>
          </div>
        </div>

        {fase === 'jugando' ? (
          <div className="grid gap-2">
            <button
              type="button"
              onClick={elegirAlAzar}
              className="btn-gris w-full border-oro/40 py-2.5 font-bold text-hueso"
            >
              <Dices size={15} aria-hidden />
              Abrir casilla al azar
            </button>
            <button
              type="button"
              disabled={aciertos === 0}
              onClick={() => cobrar()}
              className="btn-verde w-full py-3.5 text-base font-extrabold shadow-[0_0_24px_rgba(61,214,140,0.35)] disabled:opacity-45"
            >
              <Flame size={16} aria-hidden />
              {aciertos > 0
                ? `COBRAR +${cobroActual.toLocaleString('es-ES')} MC`
                : 'Abre al menos 1 casilla'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={apuesta < 10 || apuesta > saldo}
            onClick={iniciarPartida}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_24px_rgba(242,193,78,0.28)]"
          >
            <Sparkles size={16} aria-hidden />
            <Logo alto={16} />
            EMPEZAR MINAS ({Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)
          </button>
        )}
      </div>
    </div>
  )
}
