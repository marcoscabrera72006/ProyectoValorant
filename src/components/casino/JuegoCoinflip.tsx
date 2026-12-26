import { useEffect, useRef, useState } from 'react'
import { Flame, Sparkles } from 'lucide-react'
import { resolverCoinflip, type LadoMoneda } from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { useArmasValorant, useValorantMedia } from '../../lib/valorantApi'
import { Logo } from '../Logo'

const FICHAS_RAPIDAS = [
  { valor: 25, estilo: 'border-emerald-300 bg-gradient-to-b from-emerald-500 to-emerald-800 text-white' },
  { valor: 50, estilo: 'border-rose-300 bg-gradient-to-b from-rose-600 to-rose-900 text-white' },
  { valor: 100, estilo: 'border-zinc-300 bg-gradient-to-b from-zinc-700 to-zinc-950 text-hueso' },
  { valor: 250, estilo: 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-600 to-fuchsia-900 text-white' },
  { valor: 500, estilo: 'border-oro-brillo bg-gradient-to-b from-oro-brillo via-oro to-amber-800 text-fondo' },
] as const

export function JuegoCoinflip({
  saldo,
  onResultado,
}: {
  saldo: number
  onResultado: (apuesta: number, premio: number) => void
}) {
  const { agentes } = useValorantMedia()
  const armas = useArmasValorant()
  const [apuesta, setApuesta] = useState(50)
  const [eleccion, setEleccion] = useState<LadoMoneda>('oro')
  const [girando, setGirando] = useState(false)
  const [anguloMoneda, setAnguloMoneda] = useState(0)
  const [racha, setRacha] = useState(0)
  const [ultimo, setUltimo] = useState<{ resultado: LadoMoneda; gana: boolean; premio: number } | null>(null)
  const [historial, setHistorial] = useState<LadoMoneda[]>([])
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const lanzar = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuesta)))
    if (girando || monto < 10 || monto > saldo) return
    const res = resolverCoinflip(monto, eleccion)
    setGirando(true)
    sonidoMoneda()
    const base = anguloMoneda - (anguloMoneda % 360)
    const destino = base + 360 * 6 + (res.resultado === 'oro' ? 0 : 180)
    setAnguloMoneda(destino)

    timerRef.current = window.setTimeout(() => {
      setGirando(false)
      setUltimo(res)
      setRacha((r) => (res.gana ? r + 1 : 0))
      setHistorial((prev) => [res.resultado, ...prev].slice(0, 16))
      if (res.gana) sonidoVictoria()
      else sonidoCrash()
      onResultado(monto, res.premio)
    }, 1250)
  }

  const arteOro = agentes.chamber?.completo ?? agentes.jett?.completo
  const arteNegro = agentes.omen?.completo ?? agentes.reyna?.completo
  const totalOro = historial.filter((h) => h === 'oro').length
  const pctOro = historial.length > 0 ? Math.round((totalOro / historial.length) * 100) : 50

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* Arena VIP de Coinflip con agentes Valorant enfrentados */}
      <div className="relative flex flex-col items-center justify-between gap-6 overflow-hidden border-2 border-oro/40 bg-[radial-gradient(ellipse_at_top,#231e16_0%,#111115_56%,#070709_100%)] p-6 sm:p-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.24)]">
        {/* Retratos oficiales sutiles a izquierda (Oro/Chamber) y derecha (Obsidiana/Omen) */}
        {arteOro && (
          <img
            src={arteOro}
            alt=""
            aria-hidden
            className={`pointer-events-none absolute -bottom-10 -left-10 h-80 object-contain transition-opacity duration-500 select-none ${
              eleccion === 'oro' ? 'opacity-20' : 'opacity-8'
            }`}
          />
        )}
        {arteNegro && (
          <img
            src={arteNegro}
            alt=""
            aria-hidden
            className={`pointer-events-none absolute -right-10 -bottom-10 h-80 -scale-x-100 object-contain transition-opacity duration-500 select-none ${
              eleccion === 'negro' ? 'opacity-22' : 'opacity-8'
            }`}
          />
        )}

        {/* Halo reactivo central */}
        <div
          className={`pointer-events-none absolute top-1/2 left-1/2 size-76 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500 ${
            girando
              ? 'bg-oro-brillo/25'
              : ultimo?.gana
                ? 'bg-emerald-500/22'
                : ultimo && !ultimo.gana
                  ? 'bg-derrota/20'
                  : 'bg-oro/12'
          }`}
          aria-hidden
        />

        {/* Cabecera superior */}
        <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="border border-oro/45 bg-oro/12 px-2.5 py-1 font-bold tracking-widest text-oro-brillo uppercase">
              DUELO 50/50 · PAGO x2.00
            </span>
            {armas.sheriff && (
              <img
                src={armas.sheriff}
                alt=""
                aria-hidden
                className="hidden h-5 object-contain opacity-45 sm:block"
              />
            )}
          </div>
          {racha >= 2 && (
            <span className="inline-flex items-center gap-1 border border-oro-brillo bg-oro/20 px-2.5 py-1 font-bold text-oro-brillo shadow-[0_0_16px_rgba(246,209,106,0.3)]">
              <Flame size={13} aria-hidden />Racha x{racha}
            </span>
          )}
        </div>

        {/* Moneda metálica 3D real de doble cara */}
        <div className="relative z-10 flex flex-col items-center gap-4 py-2" style={{ perspective: '1100px' }}>
          <div
            className="relative size-48 sm:size-52"
            style={{
              transformStyle: 'preserve-3d',
              transform: `translateY(${girando ? '-22px' : '0px'}) rotateY(${anguloMoneda}deg) rotateX(${girando ? '14deg' : '0deg'}) scale(${girando ? 1.1 : 1})`,
              transition: 'transform 1.22s cubic-bezier(0.16, 0.88, 0.24, 1)',
            }}
          >
            {/* Cara A: LINCE ORO (0deg) */}
            <div
              className="absolute inset-0 grid place-items-center rounded-full border-[6px] border-oro-brillo shadow-[0_0_60px_-6px_rgba(246,209,106,0.85),inset_0_4px_14px_rgba(255,255,255,0.7),inset_0_-6px_14px_rgba(120,70,10,0.7)]"
              style={{
                backfaceVisibility: 'hidden',
                background:
                  'conic-gradient(from 35deg, #b87d1b, #fce38a 18%, #e5b442 36%, #fff4c2 52%, #c98c20 70%, #f6d16a 86%, #b87d1b)',
              }}
            >
              <div className="pointer-events-none absolute inset-2.5 rounded-full border-2 border-dashed border-fondo/35" />
              <div className="pointer-events-none absolute inset-4 rounded-full border border-white/45" />
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="brightness-0 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]">
                  <Logo alto={82} />
                </div>
                <span className="text-[10px] font-black tracking-[0.28em] text-fondo/90 uppercase">
                  LINCE ORO
                </span>
              </div>
            </div>

            {/* Cara B: OBSIDIANA (180deg) */}
            <div
              className="absolute inset-0 grid place-items-center rounded-full border-[6px] border-oro/85 shadow-[0_0_50px_-6px_rgba(0,0,0,0.95),inset_0_4px_14px_rgba(246,209,106,0.3),inset_0_-6px_14px_rgba(0,0,0,0.85)]"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                background:
                  'conic-gradient(from 215deg, #09090b, #27272f 20%, #121216 40%, #34343f 56%, #0c0c0f 76%, #23232b 90%, #09090b)',
              }}
            >
              <div className="pointer-events-none absolute inset-2.5 rounded-full border-2 border-dashed border-oro/45" />
              <div className="pointer-events-none absolute inset-4 rounded-full border border-oro/25" />
              <div className="relative z-10 flex flex-col items-center gap-1">
                <div className="drop-shadow-[0_0_18px_rgba(246,209,106,0.6)]">
                  <Logo alto={82} />
                </div>
                <span className="text-[10px] font-black tracking-[0.28em] text-oro-brillo uppercase">
                  OBSIDIANA
                </span>
              </div>
            </div>
          </div>

          <div
            className={`h-3 rounded-full bg-black/80 blur-md transition-all duration-700 ${
              girando ? 'w-20 opacity-35' : 'w-38 opacity-85'
            }`}
            aria-hidden
          />
        </div>

        {/* Estado en vivo accesible */}
        <div className="relative z-10 min-h-14" aria-live="polite">
          {girando ? (
            <p className="font-titulo text-3xl tracking-wide text-oro-brillo">Moneda en el aire…</p>
          ) : ultimo ? (
            <div className="premio-vip-pop">
              <p className={`font-titulo text-3xl font-bold ${ultimo.gana ? 'text-verde' : 'text-derrota'}`}>
                {ultimo.gana ? `¡GANAS +${ultimo.premio.toLocaleString('es-ES')} MC!` : 'Salió la cara contraria'}
              </p>
              <p className="text-xs text-gris">
                Cayó en <b className="text-hueso">{ultimo.resultado === 'oro' ? 'Lince Oro' : 'Obsidiana'}</b>
              </p>
            </div>
          ) : (
            <p className="text-sm text-gris">Elige facción, ajusta tu ficha y dobla tus Melocoins al instante.</p>
          )}
        </div>

        {/* Historial + termómetro de proporción */}
        {historial.length > 0 && (
          <div className="relative z-10 grid w-full max-w-md gap-2 border-t border-oro/20 pt-3">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
              <span className="text-oro-brillo">Oro {pctOro}%</span>
              <span className="text-gris">Últimas {historial.length}</span>
              <span className="text-hueso/80">Obsidiana {100 - pctOro}%</span>
            </div>
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div className="bg-oro-brillo transition-all" style={{ width: `${pctOro}%` }} />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {historial.map((h, i) => (
                <span
                  key={i}
                  className={`grid size-6 place-items-center rounded-full border text-[10px] font-black ${
                    h === 'oro'
                      ? 'border-oro-brillo bg-oro text-fondo'
                      : 'border-oro/40 bg-zinc-950 text-oro-brillo'
                  }`}
                  title={h === 'oro' ? 'Lince Oro' : 'Obsidiana'}
                >
                  {h === 'oro' ? 'O' : 'N'}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Panel lateral de controles */}
      <div className="grid content-between gap-5 border border-oro/30 bg-fondo/75 p-5">
        <div className="grid gap-4">
          <div role="radiogroup" aria-label="Elige cara de la moneda">
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">1. Elige tu facción</p>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                role="radio"
                aria-checked={eleccion === 'oro'}
                disabled={girando}
                onClick={() => {
                  sonidoTick()
                  setEleccion('oro')
                }}
                className={`flex flex-col items-center gap-1.5 border p-3 transition-all ${
                  eleccion === 'oro'
                    ? 'border-oro-brillo bg-oro/20 text-oro-brillo shadow-[0_0_22px_-6px_rgba(246,209,106,0.65)]'
                    : 'border-linea/60 bg-carta text-gris hover:border-oro/40'
                }`}
              >
                {agentes.chamber?.icono ? (
                  <img src={agentes.chamber.icono} alt="" className="size-8 rounded-full border border-oro-brillo object-cover" />
                ) : (
                  <span className="size-7 rounded-full border-2 border-oro-brillo bg-oro" />
                )}
                <span className="text-xs font-bold uppercase">Lince Oro</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={eleccion === 'negro'}
                disabled={girando}
                onClick={() => {
                  sonidoTick()
                  setEleccion('negro')
                }}
                className={`flex flex-col items-center gap-1.5 border p-3 transition-all ${
                  eleccion === 'negro'
                    ? 'border-oro/80 bg-alza text-hueso shadow-[0_0_22px_-6px_rgba(255,255,255,0.22)]'
                    : 'border-linea/60 bg-carta text-gris hover:border-linea'
                }`}
              >
                {agentes.omen?.icono ? (
                  <img src={agentes.omen.icono} alt="" className="size-8 rounded-full border border-oro/60 object-cover" />
                ) : (
                  <span className="size-7 rounded-full border-2 border-oro/60 bg-zinc-950" />
                )}
                <span className="text-xs font-bold uppercase">Obsidiana</span>
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold tracking-wider text-gris uppercase" htmlFor="apuesta-coinflip">
              2. Tu apuesta (MC)
            </label>
            <input
              id="apuesta-coinflip"
              type="number"
              min={10}
              max={Math.max(10, saldo)}
              value={apuesta}
              disabled={girando}
              onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
              className="campo mt-1.5 font-titulo text-2xl font-bold tabular-nums"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {FICHAS_RAPIDAS.map((f) => (
                <button
                  key={f.valor}
                  type="button"
                  disabled={girando || saldo < f.valor}
                  onClick={() => {
                    sonidoTick()
                    setApuesta(f.valor)
                  }}
                  className={`grid size-10 place-items-center rounded-full border-2 border-dashed text-[11px] font-black shadow transition-transform hover:scale-105 disabled:opacity-35 tabular-nums ${f.estilo}`}
                >
                  {f.valor}
                </button>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={girando}
                onClick={() => setApuesta((a) => Math.max(10, Math.floor(a / 2)))}
                className="btn-gris btn-sm font-bold"
              >
                ½
              </button>
              <button
                type="button"
                disabled={girando || saldo < 20}
                onClick={() => setApuesta((a) => Math.min(saldo, Math.max(10, a * 2)))}
                className="btn-gris btn-sm font-bold"
              >
                2×
              </button>
              <button
                type="button"
                disabled={girando || saldo < 10}
                onClick={() => setApuesta(saldo)}
                className="btn-gris btn-sm font-bold text-oro-brillo"
              >
                MAX
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 border-t border-oro/25 pt-4">
          <div className="flex items-center justify-between text-xs text-gris">
            <span>Premio potencial</span>
            <span className="font-titulo text-2xl font-bold text-oro-brillo tabular-nums">
              {(Math.min(saldo, Math.max(0, apuesta)) * 2).toLocaleString('es-ES')} MC
            </span>
          </div>
          <button
            type="button"
            disabled={girando || apuesta < 10 || apuesta > saldo}
            onClick={lanzar}
            className="btn-rojo w-full py-3.5 text-base font-bold shadow-[0_0_24px_rgba(242,193,78,0.28)]"
          >
            <Sparkles size={16} className={girando ? 'animate-spin' : ''} aria-hidden />
            {girando ? 'Lanzando…' : `LANZAR MONEDA (${Math.min(saldo, Math.max(10, apuesta)).toLocaleString('es-ES')} MC)`}
          </button>
        </div>
      </div>
    </div>
  )
}
