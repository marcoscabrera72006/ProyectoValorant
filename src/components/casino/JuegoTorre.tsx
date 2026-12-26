import { useState } from 'react'
import { Bomb, Crown, Dices, Flame, ShieldCheck, Sparkles } from 'lucide-react'
import {
  CONFIG_TORRE,
  PISOS_TORRE,
  generarMapaTorre,
  multiplicadorTorre,
  type DificultadTorre,
} from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { claveValorant, useValorantMedia } from '../../lib/valorantApi'

type FaseTorre = 'configurando' | 'subiendo' | 'explotado' | 'cobrado'

const AGENTES_PISO = ['Sova', 'Cypher', 'Omen', 'Killjoy', 'Fade', 'Chamber', 'Reyna', 'Raze', 'Jett'] as const

export function JuegoTorre({
  saldo,
  onCobrarApuesta,
  onPremio,
}: {
  saldo: number
  onCobrarApuesta: (monto: number) => void
  onPremio: (premio: number) => void
}) {
  const { agentes, mapas } = useValorantMedia()
  const [apuesta, setApuesta] = useState(50)
  const [dificultad, setDificultad] = useState<DificultadTorre>('media')
  const [fase, setFase] = useState<FaseTorre>('configurando')
  const [apuestaActiva, setApuestaActiva] = useState(0)
  const [mapaTorre, setMapaTorre] = useState<boolean[][]>(() => generarMapaTorre('media'))
  const [pisoActual, setPisoActual] = useState(0) // 0 = planta baja, 8 = cima
  const [elecciones, setElecciones] = useState<Record<number, number>>({})
  const [ultimoPremio, setUltimoPremio] = useState(0)

  const cfg = CONFIG_TORRE[dificultad]
  const multActual = pisoActual > 0 ? multiplicadorTorre(dificultad, pisoActual) : 1
  const multSiguiente = pisoActual < PISOS_TORRE ? multiplicadorTorre(dificultad, pisoActual + 1) : multActual
  const cobroActual = Math.floor(apuestaActiva * multActual)

  const cambiarDificultad = (nueva: DificultadTorre) => {
    if (fase === 'subiendo') return
    sonidoTick()
    setDificultad(nueva)
    setMapaTorre(generarMapaTorre(nueva))
    setElecciones({})
    setPisoActual(0)
    setFase('configurando')
  }

  const empezar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (fase === 'subiendo' || monto < 10 || monto > saldo) return
    onCobrarApuesta(monto)
    sonidoTick()
    setApuestaActiva(monto)
    setMapaTorre(generarMapaTorre(dificultad))
    setElecciones({})
    setPisoActual(0)
    setUltimoPremio(0)
    setFase('subiendo')
  }

  const cobrar = (pisosForzados?: number) => {
    const superados = pisosForzados ?? pisoActual
    if (superados <= 0) return
    const mult = multiplicadorTorre(dificultad, superados)
    const premio = Math.floor(apuestaActiva * mult)
    setUltimoPremio(premio)
    setFase('cobrado')
    if (superados >= 6 || mult >= 10) sonidoRareza('reliquia')
    else sonidoVictoria()
    onPremio(premio)
  }

  const elegirPuerta = (piso: number, col: number) => {
    if (fase !== 'subiendo' || piso !== pisoActual) return
    const nuevasElecciones = { ...elecciones, [piso]: col }
    setElecciones(nuevasElecciones)

    const esTrampa = mapaTorre[piso]?.[col] ?? false
    if (esTrampa) {
      setFase('explotado')
      sonidoCrash()
      return
    }

    const nuevoPiso = piso + 1
    setPisoActual(nuevoPiso)
    if (nuevoPiso >= PISOS_TORRE) {
      // ¡Llegó a la cima del piso 9!
      cobrar(PISOS_TORRE)
    } else {
      sonidoMoneda()
    }
  }

  const elegirAzarPiso = () => {
    if (fase !== 'subiendo') return
    const col = Math.floor(Math.random() * cfg.columnas)
    elegirPuerta(pisoActual, col)
  }

  const revelarTodo = fase === 'explotado' || fase === 'cobrado'
  const fondoMapa = mapas.abyss?.splash ?? mapas.bind?.splash

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Torre vertical de 9 pisos (renderizada de cima 9 arriba a planta 1 abajo) */}
      <div className="relative grid gap-3 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#231d14_0%,#101116_58%,#070709_100%)] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.25)]">
        {fondoMapa && (
          <img
            src={fondoMapa}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full object-cover opacity-[0.05] mix-blend-luminosity select-none"
          />
        )}

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-oro/20 pb-3">
          <div className="flex items-center gap-2">
            <Crown size={18} className="text-oro-brillo" aria-hidden />
            <div>
              <h3 className="font-titulo text-2xl leading-none font-bold tracking-wider text-oro-brillo uppercase">
                TORRE DE RADIANITA · 9 PISOS
              </h3>
              <p className="text-[11px] text-gris">
                Dificultad {cfg.nombre}: {cfg.columnas - cfg.trampas} seguras y {cfg.trampas}{' '}
                {cfg.trampas === 1 ? 'trampa' : 'trampas'} por planta
              </p>
            </div>
          </div>
          <span className="border border-oro/40 bg-fondo/85 px-2.5 py-1 font-mono text-xs font-bold text-oro-brillo tabular-nums">
            Cima: {multiplicadorTorre(dificultad, PISOS_TORRE).toLocaleString('es-ES')}x
          </span>
        </div>

        {/* Los 9 pisos, de arriba (piso 8) a abajo (piso 0) */}
        <div className="relative z-10 mx-auto grid w-full max-w-[480px] gap-1.5">
          {Array.from({ length: PISOS_TORRE }, (_, invIdx) => {
            const piso = PISOS_TORRE - 1 - invIdx
            const multPiso = multiplicadorTorre(dificultad, piso + 1)
            const esPisoActivo = fase === 'subiendo' && piso === pisoActual
            const pisoSuperado = piso < pisoActual
            const elegidaCol = elecciones[piso]
            const agenteNombre = AGENTES_PISO[piso % AGENTES_PISO.length]
            const iconoAg = agentes[claveValorant(agenteNombre)]?.icono

            return (
              <div
                key={piso}
                className={`grid grid-cols-[68px_1fr] items-center gap-2 rounded-xs border p-1.5 transition-all ${
                  esPisoActivo
                    ? 'border-oro-brillo bg-oro/14 shadow-[0_0_18px_rgba(246,209,106,0.22)]'
                    : pisoSuperado
                      ? 'border-verde/45 bg-verde/8'
                      : 'border-linea/40 bg-fondo/65'
                }`}
              >
                <div className="flex flex-col items-start px-1.5 leading-tight">
                  <span className="text-[9px] font-bold tracking-wider text-gris uppercase">
                    Piso {piso + 1}
                  </span>
                  <span
                    className={`font-mono text-xs font-extrabold tabular-nums ${
                      esPisoActivo ? 'text-oro-brillo' : pisoSuperado ? 'text-verde' : 'text-hueso/80'
                    }`}
                  >
                    {multPiso.toFixed(2)}x
                  </span>
                </div>

                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${cfg.columnas}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: cfg.columnas }, (__, col) => {
                    const esTrampa = mapaTorre[piso]?.[col] ?? false
                    const fueElegida = elegidaCol === col
                    const mostrarOculta = revelarTodo && !fueElegida

                    return (
                      <button
                        key={col}
                        type="button"
                        disabled={!esPisoActivo}
                        onClick={() => elegirPuerta(piso, col)}
                        aria-label={`Piso ${piso + 1}, puerta ${col + 1} (${multPiso.toFixed(2)}x)`}
                        className={`grid h-10 place-items-center rounded-xs border text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                          fueElegida && esTrampa
                            ? 'premio-vip-pop border-derrota bg-red-900/75 text-derrota shadow-[0_0_16px_rgba(240,84,96,0.65)]'
                            : fueElegida && !esTrampa
                              ? 'premio-vip-pop border-verde bg-emerald-900/55 text-verde'
                              : mostrarOculta
                                ? esTrampa
                                  ? 'border-derrota/35 bg-red-950/30 text-derrota/75 opacity-65'
                                  : 'border-linea/35 bg-fondo/45 opacity-45'
                                : esPisoActivo
                                  ? 'cursor-pointer border-oro/55 bg-gradient-to-b from-[#252017] to-[#131218] text-oro-brillo hover:-translate-y-0.5 hover:border-oro-brillo'
                                  : 'border-linea/40 bg-[#121217] text-gris/40'
                        }`}
                      >
                        {fueElegida && esTrampa ? (
                          <Bomb size={16} className="animate-bounce" aria-hidden />
                        ) : mostrarOculta && esTrampa ? (
                          <Bomb size={14} aria-hidden />
                        ) : (fueElegida && !esTrampa) || (mostrarOculta && !esTrampa) ? (
                          iconoAg ? (
                            <img src={iconoAg} alt="" className="size-7 rounded-xs object-cover" />
                          ) : (
                            <ShieldCheck size={16} aria-hidden />
                          )
                        ) : esPisoActivo ? (
                          <span className="text-[10px] tracking-widest uppercase">SUBIR</span>
                        ) : (
                          <span className="size-1.5 rotate-45 bg-oro/30" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        <div className="relative z-10 border-t border-oro/20 pt-2.5 text-center" aria-live="polite">
          <p className="font-titulo text-xl font-bold text-hueso sm:text-2xl">
            {fase === 'subiendo'
              ? pisoActual === 0
                ? `Elige una puerta en el Piso 1 para ganar ${multSiguiente.toFixed(2)}x`
                : `Piso ${pisoActual} superado (${multActual.toFixed(2)}x) · Siguiente planta: ${multSiguiente.toFixed(2)}x`
              : fase === 'cobrado'
                ? `¡Torre asegurada! Cobras +${ultimoPremio.toLocaleString('es-ES')} MC`
                : fase === 'explotado'
                  ? `¡Trampa activada en el Piso ${pisoActual + 1}! (−${apuestaActiva.toLocaleString('es-ES')} MC)`
                  : 'Escala piso a piso hacia la cima Radiante y cobra cuando quieras.'}
          </p>
        </div>
      </div>

      {/* Panel derecho de configuración */}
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
                  className="btn-gris btn-sm font-bold"
                >
                  {b.t}
                </button>
              ))}
            </div>
          </div>

          <div role="radiogroup" aria-label="Dificultad de la Torre">
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">
              2. Dificultad
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {(['facil', 'media', 'dificil', 'extrema'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={dificultad === d}
                  disabled={fase === 'subiendo'}
                  onClick={() => cambiarDificultad(d)}
                  className={`btn-sm border font-bold uppercase ${
                    dificultad === d
                      ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                      : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
                  }`}
                >
                  {CONFIG_TORRE[d].nombre}
                </button>
              ))}
            </div>
          </div>
        </div>

        {fase === 'subiendo' ? (
          <div className="grid gap-2">
            <button
              type="button"
              onClick={elegirAzarPiso}
              className="btn-gris w-full border-oro/40 py-2.5 font-bold text-hueso"
            >
              <Dices size={15} aria-hidden />
              Elegir puerta al azar
            </button>
            <button
              type="button"
              disabled={pisoActual === 0}
              onClick={() => cobrar()}
              className="btn-verde w-full py-3.5 text-base font-extrabold shadow-[0_0_24px_rgba(61,214,140,0.35)] disabled:opacity-45"
            >
              <Flame size={16} aria-hidden />
              {pisoActual > 0
                ? `COBRAR +${cobroActual.toLocaleString('es-ES')} MC`
                : 'Sube al menos 1 piso'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={apuesta < 10 || apuesta > saldo}
            onClick={empezar}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_24px_rgba(242,193,78,0.28)]"
          >
            <Sparkles size={16} aria-hidden />
            ESCALAR TORRE ({Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)
          </button>
        )}
      </div>
    </div>
  )
}
