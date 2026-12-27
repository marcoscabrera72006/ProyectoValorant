import { useEffect, useMemo, useRef, useState } from 'react'
import { Bot, Eye, Flame, Play, Plus, ShieldCheck, Swords, Trash2, Trophy, Users } from 'lucide-react'
import type { LadoMoneda, SalaPvpCasino } from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'

const FICHAS_RAPIDAS = [
  { valor: 25, estilo: 'border-emerald-300 bg-gradient-to-b from-emerald-500 to-emerald-800 text-white' },
  { valor: 50, estilo: 'border-rose-300 bg-gradient-to-b from-rose-600 to-rose-900 text-white' },
  { valor: 100, estilo: 'border-zinc-300 bg-gradient-to-b from-zinc-700 to-zinc-950 text-hueso' },
  { valor: 250, estilo: 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-600 to-fuchsia-900 text-white' },
  { valor: 500, estilo: 'border-oro-brillo bg-gradient-to-b from-oro-brillo via-oro to-amber-800 text-fondo' },
] as const

function BadgeMoneda({ lado, size = 'sm' }: { lado: LadoMoneda; size?: 'xs' | 'sm' | 'md' }) {
  const dim = size === 'xs' ? 'size-5 text-[9px]' : size === 'md' ? 'size-9 text-xs' : 'size-7 text-[10px]'
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full border-2 font-black ${dim} ${
        lado === 'oro'
          ? 'border-oro-brillo bg-gradient-to-br from-oro-brillo via-oro to-oro-oscuro text-fondo'
          : 'border-oro/70 bg-gradient-to-br from-zinc-800 via-zinc-950 to-black text-oro-brillo'
      }`}
      title={lado === 'oro' ? 'Lince Oro' : 'Obsidiana'}
    >
      {lado === 'oro' ? 'O' : 'N'}
    </span>
  )
}

function InicialJugador({ nombre, lado }: { nombre: string; lado: LadoMoneda }) {
  const inicial = (nombre.trim()[0] ?? '?').toUpperCase()
  return (
    <span
      aria-hidden
      className={`grid size-11 shrink-0 place-items-center rounded-full border-2 font-titulo text-xl font-bold ${
        lado === 'oro'
          ? 'border-oro-brillo bg-oro/15 text-oro-brillo'
          : 'border-linea bg-alza text-hueso'
      }`}
    >
      {inicial}
    </span>
  )
}

export function JuegoCoinflip({
  saldo,
  yoId,
  yoNombre,
  salas,
  onCrearSala,
  onUnirseSala,
  onLlamarBot,
  onCancelarSala,
  onJugarVsBot,
}: {
  saldo: number
  yoId: string
  yoNombre: string
  salas: SalaPvpCasino[]
  onCrearSala: (lado: LadoMoneda, apuesta: number) => Promise<void>
  onUnirseSala: (sala: SalaPvpCasino) => Promise<SalaPvpCasino | null>
  onLlamarBot: (sala: SalaPvpCasino) => Promise<SalaPvpCasino | null>
  onCancelarSala: (sala: SalaPvpCasino) => Promise<void>
  onJugarVsBot: (lado: LadoMoneda, apuesta: number) => SalaPvpCasino | null
}) {
  const [apuesta, setApuesta] = useState(100)
  const [eleccion, setEleccion] = useState<LadoMoneda>('oro')
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [salaActiva, setSalaActiva] = useState<SalaPvpCasino | null>(null)
  const [girando, setGirando] = useState(false)
  const [anguloMoneda, setAnguloMoneda] = useState(0)
  const [mostrarResultado, setMostrarResultado] = useState(false)
  const [racha, setRacha] = useState(0)
  const animadasRef = useRef<Set<string>>(new Set())
  const timerRef = useRef<number | null>(null)
  const prevResueltasRef = useRef<Set<string> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const salasCoinflip = useMemo(
    () => salas.filter((s) => s.tipo === 'coinflip_mc' && s.estado !== 'cancelada'),
    [salas],
  )
  const salasAbiertas = useMemo(() => salasCoinflip.filter((s) => s.estado === 'abierta'), [salasCoinflip])
  const historialSalas = useMemo(
    () => salasCoinflip.filter((s) => s.estado === 'resuelta').slice(0, 16),
    [salasCoinflip],
  )

  const reproducirAnimacion = (sala: SalaPvpCasino, contarRacha: boolean) => {
    if (!sala.ladoGanador) return
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    animadasRef.current.add(sala.id)
    setSalaActiva(sala)
    setMostrarResultado(false)
    setGirando(true)
    sonidoMoneda()

    setAnguloMoneda((prev) => {
      const base = prev - (prev % 360)
      return base + 360 * 6 + (sala.ladoGanador === 'oro' ? 0 : 180)
    })

    timerRef.current = window.setTimeout(() => {
      setGirando(false)
      setMostrarResultado(true)
      const participo = sala.creadorId === yoId || sala.rivalId === yoId
      const gane = sala.ganadorId === yoId
      if (participo) {
        if (gane) sonidoVictoria()
        else sonidoCrash()
        if (contarRacha) setRacha((r) => (gane ? r + 1 : 0))
      } else {
        sonidoTick()
      }
    }, 1750)
  }

  // Detecta automáticamente cuando una sala en la que participo se resuelve en directo
  useEffect(() => {
    const resueltasIds = new Set(historialSalas.map((s) => s.id))
    if (prevResueltasRef.current === null) {
      prevResueltasRef.current = resueltasIds
      return
    }
    const nueva = historialSalas.find(
      (s) =>
        !prevResueltasRef.current!.has(s.id) &&
        !animadasRef.current.has(s.id) &&
        (s.creadorId === yoId || s.rivalId === yoId),
    )
    prevResueltasRef.current = resueltasIds
    if (nueva) reproducirAnimacion(nueva, true)
  }, [historialSalas, yoId])

  const montoValido = Math.max(10, Math.min(saldo, Math.floor(apuesta || 0)))
  const puedeApostar = montoValido >= 10 && montoValido <= saldo && !girando && ocupadoId === null

  const lanzarVsBot = () => {
    if (!puedeApostar) return
    const sala = onJugarVsBot(eleccion, montoValido)
    if (sala) reproducirAnimacion(sala, true)
  }

  const crearSala = async () => {
    if (!puedeApostar) return
    setOcupadoId('crear')
    try {
      await onCrearSala(eleccion, montoValido)
      sonidoTick()
    } finally {
      setOcupadoId(null)
    }
  }

  const unirse = async (sala: SalaPvpCasino) => {
    if (ocupadoId !== null || saldo < sala.apuestaMc) return
    setOcupadoId(sala.id)
    try {
      const resuelta = await onUnirseSala(sala)
      if (resuelta) reproducirAnimacion(resuelta, true)
    } finally {
      setOcupadoId(null)
    }
  }

  const llamarBot = async (sala: SalaPvpCasino) => {
    if (ocupadoId !== null) return
    setOcupadoId(sala.id)
    try {
      const resuelta = await onLlamarBot(sala)
      if (resuelta) reproducirAnimacion(resuelta, true)
    } finally {
      setOcupadoId(null)
    }
  }

  const cancelar = async (sala: SalaPvpCasino) => {
    if (ocupadoId !== null) return
    setOcupadoId(sala.id)
    try {
      await onCancelarSala(sala)
      sonidoTick()
    } finally {
      setOcupadoId(null)
    }
  }

  const ladoCreadorVista: LadoMoneda = salaActiva?.creadorLado ?? eleccion
  const ladoRivalVista: LadoMoneda = ladoCreadorVista === 'oro' ? 'negro' : 'oro'
  const nombreCreadorVista = salaActiva?.creadorNombre ?? yoNombre
  const nombreRivalVista = salaActiva?.rivalNombre ?? 'Esperando rival…'
  const apuestaVista = salaActiva?.apuestaMc ?? montoValido
  const ganoCreador = mostrarResultado && salaActiva?.ladoGanador === ladoCreadorVista
  const ganoRival = mostrarResultado && salaActiva?.ladoGanador === ladoRivalVista

  const totalOro = historialSalas.filter((h) => h.ladoGanador === 'oro').length
  const pctOro = historialSalas.length > 0 ? Math.round((totalOro / historialSalas.length) * 100) : 50

  return (
    <div className="grid gap-5">
      {/* Barra superior estilo CS: Crear sala PVP o jugar instantáneo */}
      <div className="carta grid gap-4 border-oro/35">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-oro/20 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-oro/45 bg-oro/12 px-2.5 py-1 text-[11px] font-bold tracking-wider text-oro-brillo uppercase">
              Coinflip CS · 50/50
            </span>
            <span className="inline-flex items-center gap-1.5 border border-linea bg-fondo/70 px-2.5 py-1 text-[11px] font-semibold text-hueso tabular-nums">
              <Users size={12} className="text-oro-brillo" aria-hidden />
              {salasAbiertas.length} {salasAbiertas.length === 1 ? 'sala abierta' : 'salas abiertas'}
            </span>
            {racha >= 2 && (
              <span className="inline-flex items-center gap-1 border border-oro-brillo bg-oro/20 px-2.5 py-1 text-[11px] font-bold text-oro-brillo">
                <Flame size={12} aria-hidden />
                Racha ×{racha}
              </span>
            )}
          </div>

          {/* Selector compacto de facción */}
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Elige cara de la moneda">
            <button
              type="button"
              role="radio"
              aria-checked={eleccion === 'oro'}
              onClick={() => {
                sonidoTick()
                setEleccion('oro')
              }}
              className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-bold transition-colors ${
                eleccion === 'oro'
                  ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                  : 'border-linea bg-fondo/60 text-gris hover:border-oro/40'
              }`}
            >
              <BadgeMoneda lado="oro" size="xs" />
              Lince Oro
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={eleccion === 'negro'}
              onClick={() => {
                sonidoTick()
                setEleccion('negro')
              }}
              className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-bold transition-colors ${
                eleccion === 'negro'
                  ? 'border-oro/80 bg-alza text-hueso'
                  : 'border-linea bg-fondo/60 text-gris hover:border-linea'
              }`}
            >
              <BadgeMoneda lado="negro" size="xs" />
              Obsidiana
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-2">
            <label className="text-xs font-semibold text-gris" htmlFor="apuesta-coinflip-cs">
              Tu apuesta (MC)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="apuesta-coinflip-cs"
                type="number"
                min={10}
                max={Math.max(10, saldo)}
                value={apuesta}
                onChange={(e) => setApuesta(Math.max(0, Number(e.target.value)))}
                className="campo w-32 font-titulo text-2xl font-bold tabular-nums"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {FICHAS_RAPIDAS.map((f) => (
                  <button
                    key={f.valor}
                    type="button"
                    disabled={saldo < f.valor}
                    onClick={() => {
                      sonidoTick()
                      setApuesta(f.valor)
                    }}
                    className={`grid size-9 place-items-center rounded-full border-2 border-dashed text-[10px] font-black shadow disabled:opacity-30 tabular-nums ${f.estilo}`}
                  >
                    {f.valor}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setApuesta((a) => Math.max(10, Math.floor(a / 2)))}
                  className="btn-gris btn-sm font-bold"
                >
                  ½
                </button>
                <button
                  type="button"
                  disabled={saldo < 20}
                  onClick={() => setApuesta((a) => Math.min(saldo, Math.max(10, a * 2)))}
                  className="btn-gris btn-sm font-bold"
                >
                  2×
                </button>
                <button
                  type="button"
                  disabled={saldo < 10}
                  onClick={() => setApuesta(saldo)}
                  className="btn-gris btn-sm font-bold text-oro-brillo"
                >
                  MAX
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!puedeApostar}
              onClick={crearSala}
              className="btn-rojo px-4 py-2.5 font-bold"
            >
              <Plus size={15} aria-hidden />
              {ocupadoId === 'crear' ? 'Creando…' : `Crear Sala PVP (${montoValido.toLocaleString('es-ES')} MC)`}
            </button>
            <button
              type="button"
              disabled={!puedeApostar}
              onClick={lanzarVsBot}
              className="btn-gris border border-oro/40 px-4 py-2.5 font-bold text-oro-brillo hover:bg-oro/15"
            >
              <Bot size={15} aria-hidden />
              Rápido vs Bot
            </button>
          </div>
        </div>
      </div>

      {/* Arena 1v1 en directo estilo CS */}
      <div className="relative overflow-hidden border-2 border-oro/40 bg-[radial-gradient(ellipse_at_top,#231e16_0%,#111115_56%,#070709_100%)] p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.22)]">
        <div
          className={`pointer-events-none absolute top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500 ${
            girando
              ? 'bg-oro-brillo/25'
              : mostrarResultado
                ? salaActiva?.ganadorId === yoId
                  ? 'bg-emerald-500/20'
                  : 'bg-oro/15'
                : 'bg-oro/10'
          }`}
          aria-hidden
        />

        {/* Cabecera del duelo */}
        <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-oro-brillo tabular-nums">
            <Trophy size={13} aria-hidden />
            BOTE TOTAL: {(apuestaVista * 2).toLocaleString('es-ES')} MC
          </span>
          {salaActiva?.resultado?.hash && (
            <span className="inline-flex items-center gap-1 border border-linea/70 bg-fondo/70 px-2 py-0.5 font-mono text-[10px] text-gris">
              <ShieldCheck size={11} className="text-verde" aria-hidden />
              Hash: {salaActiva.resultado.hash}
            </span>
          )}
        </div>

        {/* Escenario Jugador A — Moneda 3D — Jugador B */}
        <div className="relative z-10 grid items-center gap-5 lg:grid-cols-[1fr_210px_1fr]">
          {/* Lado A: Creador */}
          <div
            className={`flex items-center justify-between gap-3 border p-4 transition-all duration-300 ${
              ganoCreador
                ? 'border-verde bg-verde/12 shadow-[0_0_24px_rgba(34,197,94,0.2)]'
                : ganoRival
                  ? 'border-linea/50 bg-fondo/50 opacity-55'
                  : 'border-oro/30 bg-fondo/70'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <InicialJugador nombre={nombreCreadorVista} lado={ladoCreadorVista} />
              <div className="min-w-0">
                <p className="truncate font-titulo text-2xl leading-none font-bold text-hueso">
                  {nombreCreadorVista}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-gris">
                  <BadgeMoneda lado={ladoCreadorVista} size="xs" />
                  <span>{ladoCreadorVista === 'oro' ? 'Lince Oro' : 'Obsidiana'}</span>
                  <span>· 50%</span>
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-titulo text-2xl font-bold text-oro-brillo tabular-nums">
                {apuestaVista.toLocaleString('es-ES')}
              </p>
              <p className="text-[10px] font-bold text-gris uppercase">
                {ganoCreador ? <span className="text-verde">GANADOR</span> : 'MC'}
              </p>
            </div>
          </div>

          {/* Centro: Moneda metálica 3D real */}
          <div className="flex flex-col items-center gap-3" style={{ perspective: '1100px' }}>
            <div
              className="relative size-40 sm:size-44"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateY(${girando ? '-18px' : '0px'}) rotateY(${anguloMoneda}deg) rotateX(${girando ? '14deg' : '0deg'}) scale(${girando ? 1.08 : 1})`,
                transition: 'transform 1.7s cubic-bezier(0.14, 0.9, 0.2, 1)',
              }}
            >
              {/* Cara Oro (0deg) */}
              <div
                className="absolute inset-0 grid place-items-center rounded-full border-[6px] border-oro-brillo"
                style={{
                  backfaceVisibility: 'hidden',
                  background:
                    'conic-gradient(from 35deg, #b87d1b, #fce38a 18%, #e5b442 36%, #fff4c2 52%, #c98c20 70%, #f6d16a 86%, #b87d1b)',
                }}
              >
                <div className="pointer-events-none absolute inset-2.5 rounded-full border-2 border-dashed border-fondo/35" />
                <div className="relative z-10 flex flex-col items-center gap-0.5">
                  <div className="brightness-0 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]">
                    <Logo alto={68} />
                  </div>
                  <span className="text-[9px] font-black text-fondo/90">LINCE ORO</span>
                </div>
              </div>

              {/* Cara Obsidiana (180deg) */}
              <div
                className="absolute inset-0 grid place-items-center rounded-full border-[6px] border-oro/85"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  background:
                    'conic-gradient(from 215deg, #09090b, #27272f 20%, #121216 40%, #34343f 56%, #0c0c0f 76%, #23232b 90%, #09090b)',
                }}
              >
                <div className="pointer-events-none absolute inset-2.5 rounded-full border-2 border-dashed border-oro/45" />
                <div className="relative z-10 flex flex-col items-center gap-0.5">
                  <Logo alto={68} />
                  <span className="text-[9px] font-black text-oro-brillo">OBSIDIANA</span>
                </div>
              </div>
            </div>

            <div className="min-h-8 text-center" aria-live="polite">
              {girando ? (
                <p className="font-titulo text-xl tracking-wide text-oro-brillo">Moneda en el aire…</p>
              ) : mostrarResultado && salaActiva ? (
                <p className="premio-vip-pop font-titulo text-xl font-bold text-verde">
                  Gana {salaActiva.ladoGanador === ladoCreadorVista ? salaActiva.creadorNombre : salaActiva.rivalNombre}
                </p>
              ) : (
                <p className="text-[11px] font-bold tracking-wider text-gris uppercase">Duelo 1 vs 1</p>
              )}
            </div>
          </div>

          {/* Lado B: Rival */}
          <div
            className={`flex items-center justify-between gap-3 border p-4 transition-all duration-300 ${
              ganoRival
                ? 'border-verde bg-verde/12 shadow-[0_0_24px_rgba(34,197,94,0.2)]'
                : ganoCreador
                  ? 'border-linea/50 bg-fondo/50 opacity-55'
                  : 'border-linea/70 bg-fondo/70'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <InicialJugador nombre={salaActiva?.rivalNombre ?? '?'} lado={ladoRivalVista} />
              <div className="min-w-0">
                <p className="truncate font-titulo text-2xl leading-none font-bold text-hueso">
                  {nombreRivalVista}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-gris">
                  <BadgeMoneda lado={ladoRivalVista} size="xs" />
                  <span>{ladoRivalVista === 'oro' ? 'Lince Oro' : 'Obsidiana'}</span>
                  <span>· 50%</span>
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-titulo text-2xl font-bold text-hueso tabular-nums">
                {apuestaVista.toLocaleString('es-ES')}
              </p>
              <p className="text-[10px] font-bold text-gris uppercase">
                {ganoRival ? <span className="text-verde">GANADOR</span> : 'MC'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Salas abiertas estilo CS2 Coinflip */}
      <div className="carta grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-titulo text-2xl font-bold text-hueso">
            <Swords size={18} className="text-oro-brillo" aria-hidden />
            Salas abiertas en directo
          </h3>
          <span className="text-xs text-gris">Actualización en tiempo real entre todo el equipo</span>
        </div>

        {salasAbiertas.length === 0 ? (
          <p className="border border-dashed border-oro/25 bg-fondo/50 p-4 text-center text-xs text-gris">
            No hay salas abiertas ahora mismo. Crea una arriba para retar a tus compañeros o juega rápido contra el bot.
          </p>
        ) : (
          <div className="grid gap-2.5">
            {salasAbiertas.map((sala) => {
              const esMia = sala.creadorId === yoId
              const ladoRival: LadoMoneda = sala.creadorLado === 'oro' ? 'negro' : 'oro'
              const ocupado = ocupadoId === sala.id
              return (
                <div
                  key={sala.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-oro/30 bg-fondo/80 p-3.5 transition-colors hover:border-oro/60"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <BadgeMoneda lado={sala.creadorLado} size="sm" />
                      <span className="font-bold text-hueso">{sala.creadorNombre}</span>
                    </div>
                    <span className="font-titulo text-lg font-bold text-oro-brillo">VS</span>
                    <div className="flex items-center gap-2 text-gris">
                      <BadgeMoneda lado={ladoRival} size="sm" />
                      <span className="text-xs">Hueco libre</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-right">
                      <p className="font-titulo text-2xl leading-none font-bold text-oro-brillo tabular-nums">
                        {(sala.apuestaMc * 2).toLocaleString('es-ES')} MC
                      </p>
                      <p className="text-[10px] text-gris tabular-nums">
                        Entrada: {sala.apuestaMc.toLocaleString('es-ES')} MC
                      </p>
                    </div>

                    {esMia ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => void llamarBot(sala)}
                          className="btn-gris btn-sm border border-oro/40 font-bold text-oro-brillo hover:bg-oro/15"
                        >
                          <Bot size={13} aria-hidden />
                          Llamar Bot
                        </button>
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => void cancelar(sala)}
                          className="btn-gris btn-sm text-derrota hover:border-derrota/50"
                          title="Cancelar sala y recuperar tus monedas"
                        >
                          <Trash2 size={13} aria-hidden />
                          <span className="hidden sm:inline">Cancelar</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={ocupado || saldo < sala.apuestaMc}
                        onClick={() => void unirse(sala)}
                        className="btn-rojo btn-sm font-bold"
                      >
                        <Play size={13} aria-hidden />
                        {ocupado ? 'Entrando…' : `Unirse (${sala.apuestaMc.toLocaleString('es-ES')} MC)`}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Historial + termómetro de proporción */}
      {historialSalas.length > 0 && (
        <div className="carta grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <h3 className="font-titulo text-xl font-bold text-hueso">Últimos coinflips</h3>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="text-oro-brillo">Oro {pctOro}%</span>
              <div className="flex h-2 w-28 overflow-hidden rounded-full bg-zinc-800">
                <div className="bg-oro-brillo transition-all" style={{ width: `${pctOro}%` }} />
              </div>
              <span className="text-hueso/80">Obsidiana {100 - pctOro}%</span>
            </div>
          </div>

          <div className="grid gap-1.5">
            {historialSalas.slice(0, 8).map((sala) => {
              const ganoC = sala.ladoGanador === sala.creadorLado
              return (
                <div
                  key={sala.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-linea/50 bg-fondo/60 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {sala.ladoGanador && <BadgeMoneda lado={sala.ladoGanador} size="xs" />}
                    <span className={ganoC ? 'font-bold text-verde' : 'text-gris'}>{sala.creadorNombre}</span>
                    <span className="text-[10px] text-gris">vs</span>
                    <span className={!ganoC ? 'font-bold text-verde' : 'text-gris'}>{sala.rivalNombre}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-oro-brillo tabular-nums">
                      {(sala.apuestaMc * 2).toLocaleString('es-ES')} MC
                    </span>
                    <button
                      type="button"
                      onClick={() => reproducirAnimacion(sala, false)}
                      className="btn-gris btn-sm py-1 text-[11px]"
                      title="Ver repetición"
                    >
                      <Eye size={12} aria-hidden />
                      Ver
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
