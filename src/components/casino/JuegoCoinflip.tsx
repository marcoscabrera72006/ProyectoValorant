import { useEffect, useRef, useState } from 'react'
import { Flame, Sparkles } from 'lucide-react'
import { resolverCoinflip, type LadoMoneda } from '../../lib/casino'
import { sonidoMoneda, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'

const FICHAS_RAPIDAS = [
  { valor: 25, estilo: 'border-emerald-300 bg-emerald-600 text-white' },
  { valor: 50, estilo: 'border-derrota bg-red-700 text-white' },
  { valor: 100, estilo: 'border-gris bg-zinc-900 text-hueso' },
  { valor: 250, estilo: 'border-fuchsia-300 bg-fuchsia-700 text-white' },
  { valor: 500, estilo: 'border-oro-brillo bg-oro text-fondo' },
] as const

export function JuegoCoinflip({
  saldo,
  onResultado,
}: {
  saldo: number
  onResultado: (apuesta: number, premio: number) => void
}) {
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
    if (girando || monto <= 0 || monto > saldo) return
    const res = resolverCoinflip(monto, eleccion)
    setGirando(true)
    sonidoMoneda()
    const base = anguloMoneda - (anguloMoneda % 360)
    // 0deg = cara Lince Oro, 180deg = cara Obsidiana
    const destino = base + 360 * 6 + (res.resultado === 'oro' ? 0 : 180)
    setAnguloMoneda(destino)

    timerRef.current = window.setTimeout(() => {
      setGirando(false)
      setUltimo(res)
      setRacha((r) => (res.gana ? r + 1 : 0))
      setHistorial((prev) => [res.resultado, ...prev].slice(0, 14))
      if (res.gana) sonidoVictoria()
      onResultado(monto, res.premio)
    }, 1250)
  }

  return (
    <div className="carta grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* Mesa VIP de Coinflip */}
      <div className="relative flex flex-col items-center justify-between gap-6 overflow-hidden border border-oro/35 bg-gradient-to-b from-alza/60 via-fondo to-fondo p-8 text-center">
        {/* Halo ambiental reactivo */}
        <div
          className={`pointer-events-none absolute top-1/2 left-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500 ${
            girando
              ? 'bg-oro-brillo/20'
              : ultimo?.gana
                ? 'bg-emerald-500/20'
                : ultimo && !ultimo.gana
                  ? 'bg-derrota/18'
                  : 'bg-oro/12'
          }`}
          aria-hidden
        />

        {/* Barra superior de mesa */}
        <div className="relative z-10 flex w-full items-center justify-between text-xs">
          <span className="border border-oro/40 bg-oro/10 px-2.5 py-1 font-bold tracking-widest text-oro-brillo uppercase">
            Pago x2.00
          </span>
          {racha >= 2 && (
            <span className="inline-flex items-center gap-1 border border-oro/50 bg-fondo/80 px-2.5 py-1 font-bold text-oro-brillo">
              <Flame size={13} aria-hidden />Racha x{racha}
            </span>
          )}
        </div>

        {/* Moneda metálica 3D real de doble cara */}
        <div className="relative z-10 flex flex-col items-center gap-4 py-2" style={{ perspective: '1000px' }}>
          <div
            className="relative size-48"
            style={{
              transformStyle: 'preserve-3d',
              transform: `translateY(${girando ? '-16px' : '0px'}) rotateY(${anguloMoneda}deg) scale(${girando ? 1.09 : 1})`,
              transition: 'transform 1.2s cubic-bezier(0.16, 0.88, 0.24, 1)',
            }}
          >
            {/* Cara A: LINCE ORO (0deg) */}
            <div
              className="absolute inset-0 grid place-items-center rounded-full border-[6px] border-oro-brillo shadow-[0_0_55px_-6px_rgba(246,209,106,0.8),inset_0_4px_14px_rgba(255,255,255,0.65),inset_0_-6px_14px_rgba(120,70,10,0.65)]"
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
                  <Logo alto={80} />
                </div>
                <span className="text-[10px] font-black tracking-[0.28em] text-fondo/90 uppercase">
                  LINCE ORO
                </span>
              </div>
            </div>

            {/* Cara B: OBSIDIANA (180deg) */}
            <div
              className="absolute inset-0 grid place-items-center rounded-full border-[6px] border-oro/85 shadow-[0_0_45px_-6px_rgba(0,0,0,0.95),inset_0_4px_14px_rgba(246,209,106,0.28),inset_0_-6px_14px_rgba(0,0,0,0.85)]"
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
                <div className="drop-shadow-[0_0_16px_rgba(246,209,106,0.55)]">
                  <Logo alto={80} />
                </div>
                <span className="text-[10px] font-black tracking-[0.28em] text-oro-brillo uppercase">
                  OBSIDIANA
                </span>
              </div>
            </div>
          </div>

          {/* Sombra proyectada en la mesa */}
          <div
            className={`h-3 rounded-full bg-black/70 blur-md transition-all duration-700 ${
              girando ? 'w-24 opacity-40' : 'w-36 opacity-80'
            }`}
            aria-hidden
          />
        </div>

        {/* Mensaje de resultado */}
        <div className="relative z-10 min-h-14">
          {girando ? (
            <p className="font-titulo text-3xl tracking-wide text-oro-brillo">Moneda girando…</p>
          ) : ultimo ? (
            <>
              <p className={`font-titulo text-3xl font-bold ${ultimo.gana ? 'text-verde' : 'text-derrota'}`}>
                {ultimo.gana ? `¡PREMIO +${ultimo.premio.toLocaleString('es-ES')} MC!` : 'Salió la otra cara'}
              </p>
              <p className="text-xs text-gris">
                Resultado:{' '}
                <b className="text-hueso">{ultimo.resultado === 'oro' ? 'Lince Oro' : 'Obsidiana'}</b>
              </p>
            </>
          ) : (
            <p className="text-sm text-gris">Elige cara, fija tu ficha y dobla tus Melocoins al instante.</p>
          )}
        </div>

        {/* Historial visual */}
        {historial.length > 0 && (
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 border-t border-linea/40 pt-3">
            <span className="mr-1 text-[10px] font-semibold tracking-wider text-gris uppercase">Últimas:</span>
            {historial.map((h, i) => (
              <span
                key={i}
                className={`grid size-6 place-items-center rounded-full border text-[10px] font-bold ${
                  h === 'oro'
                    ? 'border-oro-brillo bg-oro text-fondo'
                    : 'border-linea bg-zinc-900 text-oro'
                }`}
                title={h === 'oro' ? 'Lince Oro' : 'Obsidiana'}
              >
                {h === 'oro' ? 'O' : 'N'}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Panel de apuesta */}
      <div className="grid content-between gap-5 border border-linea/50 bg-fondo/60 p-5">
        <div className="grid gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">1. Elige tu cara</p>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={girando}
                onClick={() => setEleccion('oro')}
                className={`flex flex-col items-center gap-1.5 border p-3 transition-all ${
                  eleccion === 'oro'
                    ? 'border-oro-brillo bg-oro/20 text-oro-brillo shadow-[0_0_20px_-8px_rgba(246,209,106,0.6)]'
                    : 'border-linea/60 bg-carta text-gris hover:border-oro/40'
                }`}
              >
                <span className="size-6 rounded-full border-2 border-oro-brillo bg-oro" />
                <span className="text-xs font-bold uppercase">Lince Oro</span>
              </button>
              <button
                type="button"
                disabled={girando}
                onClick={() => setEleccion('negro')}
                className={`flex flex-col items-center gap-1.5 border p-3 transition-all ${
                  eleccion === 'negro'
                    ? 'border-hueso bg-alza text-hueso shadow-[0_0_20px_-8px_rgba(255,255,255,0.2)]'
                    : 'border-linea/60 bg-carta text-gris hover:border-linea'
                }`}
              >
                <span className="size-6 rounded-full border-2 border-oro/60 bg-zinc-950" />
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
                  onClick={() => setApuesta(f.valor)}
                  className={`grid size-10 place-items-center rounded-full border-2 border-dashed text-[11px] font-extrabold transition-transform hover:scale-105 disabled:opacity-40 tabular-nums ${f.estilo}`}
                >
                  {f.valor}
                </button>
              ))}
              <button
                type="button"
                disabled={girando || saldo <= 0}
                onClick={() => setApuesta(saldo)}
                className="btn-gris btn-sm"
              >
                All-in
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 border-t border-linea/50 pt-4">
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
            className="btn-rojo w-full py-3"
          >
            <Sparkles size={15} aria-hidden />
            {girando ? 'Lanzando moneda…' : `Lanzar (${Math.min(saldo, apuesta).toLocaleString('es-ES')} MC)`}
          </button>
        </div>
      </div>
    </div>
  )
}
