import { useEffect, useState } from 'react'
import { ArrowLeftRight, Dices, Pause, Repeat, Sparkles } from 'lucide-react'
import {
  multiplicadorDados,
  probabilidadDados,
  resolverTiradaDados,
  type ModoDados,
} from '../../lib/casino'
import { sonidoCrash, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { useArmasValorant } from '../../lib/valorantApi'

export function JuegoDados({
  saldo,
  onResultado,
}: {
  saldo: number
  onResultado: (apuesta: number, premio: number) => void
}) {
  const armas = useArmasValorant()
  const [apuesta, setApuesta] = useState(50)
  const [modo, setModo] = useState<ModoDados>('over')
  const [umbral, setUmbral] = useState(50)
  const [autoOn, setAutoOn] = useState(false)
  const [rodando, setRodando] = useState(false)
  const [ultimo, setUltimo] = useState<{ tirada: number; gana: boolean; premio: number } | null>(null)
  const [historial, setHistorial] = useState<{ tirada: number; gana: boolean }[]>([])

  const probPct = probabilidadDados(umbral, modo)
  const umbralEfectivo = modo === 'under' ? probPct : 100 - probPct
  const mult = multiplicadorDados(probPct)
  const gananciaPotencial = Math.floor(Math.min(saldo, Math.max(0, apuesta)) * mult)

  const lanzar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (rodando || monto < 10 || monto > saldo) {
      setAutoOn(false)
      return
    }
    setRodando(true)
    sonidoTick()
    const res = resolverTiradaDados(umbral, modo)
    const premio = res.gana ? Math.floor(monto * res.multiplicador) : 0

    window.setTimeout(() => {
      setRodando(false)
      setUltimo({ tirada: res.tirada, gana: res.gana, premio })
      setHistorial((prev) => [{ tirada: res.tirada, gana: res.gana }, ...prev].slice(0, 12))
      if (res.gana) sonidoVictoria()
      else sonidoCrash()
      onResultado(monto, premio)
    }, 180)
  }

  useEffect(() => {
    if (!autoOn || rodando) return
    const monto = Math.max(10, Math.floor(apuesta))
    if (saldo < 10 || monto > saldo) {
      setAutoOn(false)
      return
    }
    const id = window.setTimeout(() => {
      lanzar()
    }, 340)
    return () => window.clearTimeout(id)
  }, [autoOn, rodando, saldo, apuesta, umbral, modo])

  const invertirModo = () => {
    sonidoTick()
    setModo((m) => (m === 'over' ? 'under' : 'over'))
    setUmbral((u) => 100 - u)
  }

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Mesa de Dados Tácticos 0.00 – 100.00 */}
      <div className="relative flex flex-col justify-between gap-6 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#221d14_0%,#101015_58%,#070709_100%)] p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.25)]">
        {/* Cabecera e historial */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-oro/20 pb-3 text-xs">
          <div className="flex items-center gap-2">
            <Dices size={18} className="text-oro-brillo" aria-hidden />
            <span className="font-titulo text-2xl leading-none font-bold tracking-wider text-oro-brillo uppercase">
              DADOS TÁCTICOS · OVER / UNDER
            </span>
            {armas.phantom && (
              <img src={armas.phantom} alt="" aria-hidden className="ml-2 hidden h-5 object-contain opacity-35 md:block" />
            )}
          </div>

          {historial.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {historial.map((h, i) => (
                <span
                  key={i}
                  className={`border px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                    h.gana
                      ? 'border-verde/60 bg-verde/15 text-verde'
                      : 'border-derrota/60 bg-derrota/15 text-derrota'
                  }`}
                >
                  {h.tirada.toFixed(2)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Visor central del número obtenido */}
        <div className="my-2 grid justify-items-center gap-1 text-center" aria-live="polite">
          <p
            className={`font-titulo text-7xl sm:text-8xl leading-none font-bold tabular-nums transition-colors ${
              ultimo
                ? ultimo.gana
                  ? 'text-verde drop-shadow-[0_0_24px_rgba(61,214,140,0.35)]'
                  : 'text-derrota drop-shadow-[0_0_24px_rgba(240,84,96,0.35)]'
                : 'text-oro-brillo'
            }`}
          >
            {ultimo ? ultimo.tirada.toFixed(2) : '50.00'}
          </p>
          <p className="text-xs text-gris">
            {ultimo
              ? ultimo.gana
                ? `¡Objetivo cumplido! Cobras +${ultimo.premio.toLocaleString('es-ES')} MC`
                : `Fuera de zona (${modo === 'over' ? `necesitabas ≥ ${umbralEfectivo}` : `necesitabas < ${umbralEfectivo}`})`
              : 'Desliza la barra para ajustar tu riesgo y multiplicador en tiempo real.'}
          </p>
        </div>

        {/* Barra cromática interactiva 0 – 100 con marcador animado */}
        <div className="mx-auto grid w-full max-w-2xl gap-2.5 py-2">
          <div className="flex justify-between font-mono text-[11px] font-bold text-gris tabular-nums">
            <span>0</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100</span>
          </div>

          <div className="relative flex h-8 items-center rounded-full border-2 border-oro/45 bg-fondo p-1 shadow-inner">
            {/* Pista bicolor verde (victoria) / roja (derrota) */}
            <div
              className="h-full w-full overflow-hidden rounded-full"
              style={{
                background:
                  modo === 'under'
                    ? `linear-gradient(90deg, #3dd68c 0%, #3dd68c ${umbralEfectivo}%, #e55353 ${umbralEfectivo}%, #e55353 100%)`
                    : `linear-gradient(90deg, #e55353 0%, #e55353 ${umbralEfectivo}%, #3dd68c ${umbralEfectivo}%, #3dd68c 100%)`,
              }}
            />

            {/* Aguja del último resultado */}
            {ultimo && (
              <div
                style={{ left: `calc(${ultimo.tirada}% )` }}
                className="pointer-events-none absolute -top-7 -translate-x-1/2 transition-all duration-200"
              >
                <span
                  className={`inline-block rounded-xs border px-1.5 py-0.5 font-mono text-[10px] font-black shadow ${
                    ultimo.gana
                      ? 'border-verde bg-fondo text-verde'
                      : 'border-derrota bg-fondo text-derrota'
                  }`}
                >
                  ▼ {ultimo.tirada.toFixed(2)}
                </span>
              </div>
            )}

            <input
              type="range"
              min={modo === 'under' ? 2 : 4}
              max={modo === 'under' ? 96 : 98}
              value={umbralEfectivo}
              onChange={(e) => setUmbral(Number(e.target.value))}
              aria-label="Umbral de victoria de los dados"
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />

            {/* Tirador visual dorado en el umbral */}
            <div
              style={{ left: `${umbralEfectivo}%` }}
              className="pointer-events-none absolute size-6 -translate-x-1/2 rounded-full border-2 border-fondo bg-oro-brillo shadow-[0_0_14px_rgba(246,209,106,0.9)]"
            />
          </div>
        </div>

        {/* 3 tarjetas inferiores sincronizadas estilo Stake */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="border border-oro/25 bg-fondo/80 p-3">
            <p className="text-[10px] font-bold tracking-wider text-gris uppercase">Multiplicador</p>
            <p className="mt-0.5 font-titulo text-2xl font-bold text-oro-brillo tabular-nums">
              {mult.toFixed(2)}x
            </p>
          </div>

          <button
            type="button"
            onClick={invertirModo}
            className="flex items-center justify-between border border-oro/35 bg-fondo/80 p-3 text-left transition-colors hover:border-oro-brillo"
          >
            <div>
              <p className="text-[10px] font-bold tracking-wider text-gris uppercase">
                {modo === 'over' ? 'Rodar Encima de' : 'Rodar Debajo de'}
              </p>
              <p className="mt-0.5 font-titulo text-2xl font-bold text-hueso tabular-nums">
                {modo === 'over' ? `≥ ${umbralEfectivo}` : `< ${umbralEfectivo}`}
              </p>
            </div>
            <ArrowLeftRight size={16} className="text-oro-brillo" aria-hidden />
          </button>

          <div className="border border-oro/25 bg-fondo/80 p-3">
            <p className="text-[10px] font-bold tracking-wider text-gris uppercase">Probabilidad</p>
            <p className="mt-0.5 font-titulo text-2xl font-bold text-verde tabular-nums">
              {probPct}%
            </p>
          </div>
        </div>
      </div>

      {/* Panel de apuesta y Auto-Roll */}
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

          <div>
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">Presets rápidos</p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
              {[
                { t: 'Seguro (75%)', m: 'under' as const, u: 75 },
                { t: '50 / 50 (1.94x)', m: 'over' as const, u: 50 },
                { t: 'Riesgo x4 (24%)', m: 'over' as const, u: 76 },
                { t: 'Sniper x19 (5%)', m: 'over' as const, u: 95 },
              ].map((p) => (
                <button
                  key={p.t}
                  type="button"
                  onClick={() => {
                    sonidoTick()
                    setModo(p.m)
                    setUmbral(p.u)
                  }}
                  className="btn-sm border border-linea/60 bg-fondo text-[11px] font-bold text-hueso/85 hover:border-oro/50"
                >
                  {p.t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border border-oro/25 bg-alza/45 p-3 text-xs">
            <span className="text-gris">Cobro si aciertas</span>
            <b className="font-titulo text-2xl text-oro-brillo tabular-nums">
              {gananciaPotencial.toLocaleString('es-ES')} MC
            </b>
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
            {autoOn ? 'PARAR AUTO-DADOS' : 'AUTO-TIRADA'}
          </button>

          <button
            type="button"
            disabled={rodando || apuesta < 10 || apuesta > saldo}
            onClick={lanzar}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_24px_rgba(242,193,78,0.28)]"
          >
            <Sparkles size={16} aria-hidden />
            TIRAR DADOS ({Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)
          </button>
        </div>
      </div>
    </div>
  )
}
