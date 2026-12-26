import { useEffect, useRef, useState } from 'react'
import { Crown, Flame, RotateCcw, ShieldAlert, Sparkles } from 'lucide-react'
import {
  crearBarajaMezclada,
  esBlackjackNatural,
  puntosManoBlackjack,
  resolverManoBlackjack,
  type CartaBaraja,
} from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'

const FICHAS_BJ = [
  { valor: 25, anillo: 'border-emerald-300 bg-gradient-to-b from-emerald-500 to-emerald-800 text-white' },
  { valor: 50, anillo: 'border-rose-300 bg-gradient-to-b from-rose-600 to-rose-900 text-white' },
  { valor: 100, anillo: 'border-zinc-300 bg-gradient-to-b from-zinc-700 to-zinc-950 text-hueso' },
  { valor: 250, anillo: 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-600 to-fuchsia-900 text-white' },
  { valor: 500, anillo: 'border-oro-brillo bg-gradient-to-b from-oro-brillo via-oro to-amber-800 text-fondo' },
] as const

interface CartaAnimada {
  uid: string
  carta: CartaBaraja
  oculta?: boolean
}

function valorCartaSplit(c: CartaBaraja): number {
  if (c.valor === 'A') return 11
  if (c.valor === 'K' || c.valor === 'Q' || c.valor === 'J') return 10
  return Number(c.valor)
}

function NaipeVIP({
  item,
  indice,
  total,
}: {
  item: CartaAnimada
  indice: number
  total: number
}) {
  const { carta, oculta = false } = item
  const esRoja = carta.palo === '♥' || carta.palo === '♦'
  const esFigura = carta.valor === 'J' || carta.valor === 'Q' || carta.valor === 'K'
  const esAs = carta.valor === 'A'
  // Abanico sutil de casino real
  const rotDeg = total > 1 ? (indice - (total - 1) / 2) * 3.2 : 0
  const solape = indice > 0 ? '-ml-6 sm:-ml-7' : ''

  return (
    <div
      style={{ '--naipe-rot': `${rotDeg}deg`, transform: `rotate(${rotDeg}deg)` } as React.CSSProperties}
      className={`naipe-entrada naipe-escena relative h-32 w-22 sm:h-36 sm:w-25 select-none ${solape}`}
    >
      <div className={`naipe-cuerpo ${oculta ? 'volteada' : ''}`}>
        {/* Cara frontal de marfil satinado */}
        <div
          className={`naipe-cara flex flex-col justify-between rounded-lg border border-oro/45 bg-gradient-to-br from-[#fffdf8] via-[#f6f0e4] to-[#e7decb] p-2 shadow-[0_14px_30px_rgba(0,0,0,0.75)] ${
            esRoja ? 'text-[#b91c1c]' : 'text-[#141419]'
          }`}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-1.5 rounded-md border border-[#d6c7ab]/70"
          />

          <div className="relative z-10 flex flex-col leading-none">
            <span className="font-titulo text-xl leading-none font-extrabold tracking-tight">
              {carta.valor}
            </span>
            <span className="text-xs leading-none">{carta.palo}</span>
          </div>

          {/* Arte central */}
          <div className="relative z-10 grid place-items-center">
            {esAs ? (
              <div className="grid size-12 place-items-center rounded-full border border-oro/60 bg-oro/15 shadow-inner">
                <span className="text-3xl leading-none">{carta.palo}</span>
              </div>
            ) : esFigura ? (
              <div className="flex flex-col items-center gap-0.5 rounded-md border border-oro/55 bg-oro/12 px-2.5 py-1">
                <Crown size={18} className="text-amber-600" aria-hidden />
                <span className="font-titulo text-xl leading-none font-black">{carta.valor}</span>
              </div>
            ) : (
              <span className="text-4xl leading-none drop-shadow-xs">{carta.palo}</span>
            )}
          </div>

          <div className="relative z-10 flex rotate-180 flex-col leading-none">
            <span className="font-titulo text-xl leading-none font-extrabold tracking-tight">
              {carta.valor}
            </span>
            <span className="text-xs leading-none">{carta.palo}</span>
          </div>
        </div>

        {/* Dorso obsidiana y oro Er Melo */}
        <div className="naipe-cara naipe-dorso grid place-items-center overflow-hidden rounded-lg border-2 border-oro/85 bg-gradient-to-br from-[#1f1c16] via-[#101014] to-[#070709] shadow-[0_14px_30px_rgba(0,0,0,0.8)]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-1.5 rounded-md border border-oro/40"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(242,193,78,0.07) 0 4px, transparent 4px 9px), repeating-linear-gradient(-45deg, rgba(242,193,78,0.07) 0 4px, transparent 4px 9px)',
            }}
          />
          <div className="relative z-10 rounded-full border border-oro/45 bg-fondo/85 p-2 shadow-[0_0_20px_rgba(242,193,78,0.28)]">
            <Logo alto={36} />
          </div>
        </div>
      </div>
    </div>
  )
}

interface ManoJugador {
  cartas: CartaAnimada[]
  apuesta: number
  doblada?: boolean
  resultado?: { estado: 'blackjack' | 'gana' | 'empate' | 'pierde'; premio: number; texto: string }
}

type FaseMesa = 'apostar' | 'repartiendo' | 'jugando' | 'crupier' | 'fin'

export function JuegoBlackjack({
  saldo,
  onCobrarApuesta,
  onPremio,
}: {
  saldo: number
  onCobrarApuesta: (monto: number) => void
  onPremio: (premio: number) => void
}) {
  const [apuestaInput, setApuestaInput] = useState(50)
  const [baraja, setBaraja] = useState<CartaBaraja[]>([])
  const [manos, setManos] = useState<ManoJugador[]>([])
  const [manoActiva, setManoActiva] = useState(0)
  const [crupier, setCrupier] = useState<CartaAnimada[]>([])
  const [fase, setFase] = useState<FaseMesa>('apostar')
  const [racha, setRacha] = useState(0)
  const [mensaje, setMensaje] = useState<string>('Coloca tu ficha en el círculo y reparte · Blackjack natural paga 3:2.')

  const uidRef = useRef(0)
  const timersRef = useRef<number[]>([])

  const nuevoNaipe = (carta: CartaBaraja, oculta = false): CartaAnimada => {
    uidRef.current += 1
    return { uid: `bj-${uidRef.current}`, carta, oculta }
  }

  const limpiarTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
  }

  useEffect(() => limpiarTimers, [])

  const agendar = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timersRef.current.push(id)
  }

  const liquidarMesa = (manosFinales: ManoJugador[], cFinal: CartaAnimada[], resto: CartaBaraja[]) => {
    const cartasCrupier = cFinal.map((x) => x.carta)
    let premioTotal = 0
    let huboBlackjack = false
    let huboVictoria = false
    let todasPerdidas = true

    const resueltas = manosFinales.map((m) => {
      const res = resolverManoBlackjack(
        m.cartas.map((x) => x.carta),
        cartasCrupier,
        m.apuesta,
      )
      premioTotal += res.premio
      if (res.estado === 'blackjack') huboBlackjack = true
      if (res.estado === 'gana' || res.estado === 'blackjack') huboVictoria = true
      if (res.estado !== 'pierde') todasPerdidas = false
      return { ...m, resultado: res }
    })

    setManos(resueltas)
    setCrupier(cFinal)
    setBaraja(resto)
    setFase('fin')

    if (premioTotal > 0) onPremio(premioTotal)
    if (huboBlackjack) {
      sonidoRareza('reliquia')
      setRacha((r) => r + 1)
    } else if (huboVictoria) {
      sonidoVictoria()
      setRacha((r) => r + 1)
    } else if (todasPerdidas) {
      sonidoCrash()
      setRacha(0)
    }

    if (resueltas.length === 1) {
      setMensaje(resueltas[0].resultado?.texto ?? '')
    } else {
      setMensaje(
        premioTotal > 0
          ? `Split finalizado: cobras +${premioTotal.toLocaleString('es-ES')} MC entre tus ${resueltas.length} manos.`
          : 'Split finalizado: gana la banca.',
      )
    }
  }

  /** Voltea en 3D la carta oculta del crupier y pide cartas una a una cada 430 ms con suspense real. */
  const ejecutarTurnoCrupier = (manosFinales: ManoJugador[], manoCActual: CartaAnimada[], mazo: CartaBaraja[]) => {
    setFase('crupier')
    const destapada = manoCActual.map((c) => ({ ...c, oculta: false }))
    setCrupier(destapada)
    sonidoMoneda()

    const resto = [...mazo]
    const algunaViva = manosFinales.some((m) => {
      const cs = m.cartas.map((x) => x.carta)
      return puntosManoBlackjack(cs) <= 21 && !esBlackjackNatural(cs)
    })

    const robos: CartaAnimada[] = []
    const simulada = destapada.map((x) => x.carta)
    if (algunaViva) {
      while (puntosManoBlackjack(simulada) < 17 && resto.length > 0) {
        const sig = resto.pop()!
        simulada.push(sig)
        robos.push(nuevoNaipe(sig, false))
      }
    }

    if (robos.length === 0) {
      setMensaje('El crupier descubre su carta…')
      agendar(() => {
        liquidarMesa(manosFinales, destapada, resto)
      }, 480)
      return
    }

    setMensaje('Turno del crupier: pidiendo hasta 17…')
    robos.forEach((_, idx) => {
      agendar(() => {
        sonidoTick()
        const parcial = [...destapada, ...robos.slice(0, idx + 1)]
        setCrupier(parcial)
        if (idx === robos.length - 1) {
          agendar(() => {
            liquidarMesa(manosFinales, parcial, resto)
          }, 420)
        }
      }, 460 + idx * 430)
    })
  }

  const avanzarOFinalizar = (manosAct: ManoJugador[], idx: number, mazo: CartaBaraja[]) => {
    if (idx + 1 < manosAct.length) {
      setManos(manosAct)
      setBaraja(mazo)
      setManoActiva(idx + 1)
      setMensaje(`Turno de tu Mano ${idx + 2}: pide, plántate o dobla.`)
    } else {
      setManos(manosAct)
      ejecutarTurnoCrupier(manosAct, crupier, mazo)
    }
  }

  const repartir = () => {
    if (fase === 'repartiendo' || fase === 'crupier' || fase === 'jugando') return
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuestaInput)))
    if (monto < 10 || monto > saldo) return

    limpiarTimers()
    const mazo = crearBarajaMezclada()
    const j1 = nuevoNaipe(mazo.pop()!)
    const c1 = nuevoNaipe(mazo.pop()!)
    const j2 = nuevoNaipe(mazo.pop()!)
    const c2 = nuevoNaipe(mazo.pop()!, true)

    onCobrarApuesta(monto)
    setFase('repartiendo')
    setManoActiva(0)
    setBaraja(mazo)
    setCrupier([])
    setManos([{ cartas: [j1], apuesta: monto }])
    setMensaje('Repartiendo cartas…')
    sonidoTick()

    agendar(() => {
      sonidoTick()
      setCrupier([c1])
    }, 145)

    agendar(() => {
      sonidoTick()
      setManos([{ cartas: [j1, j2], apuesta: monto }])
    }, 290)

    agendar(() => {
      sonidoTick()
      const cInicial = [c1, c2]
      const mInicial: ManoJugador[] = [{ cartas: [j1, j2], apuesta: monto }]
      setCrupier(cInicial)

      agendar(() => {
        if (esBlackjackNatural([j1.carta, j2.carta]) || esBlackjackNatural([c1.carta, c2.carta])) {
          ejecutarTurnoCrupier(mInicial, cInicial, mazo)
        } else {
          setFase('jugando')
          setMensaje('Tu turno: pide carta, plántate, dobla o divide pareja.')
        }
      }, 240)
    }, 435)
  }

  const pedir = () => {
    if (fase !== 'jugando' || baraja.length === 0) return
    const resto = [...baraja]
    const nueva = nuevoNaipe(resto.pop()!)
    sonidoTick()
    const nuevas = manos.map((m, i) => (i === manoActiva ? { ...m, cartas: [...m.cartas, nueva] } : m))
    const puntos = puntosManoBlackjack(nuevas[manoActiva].cartas.map((x) => x.carta))
    if (puntos >= 21) {
      setManos(nuevas)
      setBaraja(resto)
      agendar(() => avanzarOFinalizar(nuevas, manoActiva, resto), 260)
    } else {
      setManos(nuevas)
      setBaraja(resto)
    }
  }

  const doblar = () => {
    const actual = manos[manoActiva]
    if (fase !== 'jugando' || !actual || actual.cartas.length !== 2 || saldo < actual.apuesta || baraja.length === 0) return
    onCobrarApuesta(actual.apuesta)
    sonidoMoneda()
    const resto = [...baraja]
    const nueva = nuevoNaipe(resto.pop()!)
    const nuevas = manos.map((m, i) =>
      i === manoActiva ? { ...m, apuesta: m.apuesta * 2, doblada: true, cartas: [...m.cartas, nueva] } : m,
    )
    setManos(nuevas)
    setBaraja(resto)
    agendar(() => avanzarOFinalizar(nuevas, manoActiva, resto), 320)
  }

  const dividir = () => {
    const actual = manos[0]
    if (
      fase !== 'jugando' ||
      manos.length !== 1 ||
      !actual ||
      actual.cartas.length !== 2 ||
      valorCartaSplit(actual.cartas[0].carta) !== valorCartaSplit(actual.cartas[1].carta) ||
      saldo < actual.apuesta ||
      baraja.length < 2
    ) {
      return
    }
    onCobrarApuesta(actual.apuesta)
    sonidoMoneda()
    const resto = [...baraja]
    const m1: ManoJugador = { cartas: [actual.cartas[0], nuevoNaipe(resto.pop()!)], apuesta: actual.apuesta }
    const m2: ManoJugador = { cartas: [actual.cartas[1], nuevoNaipe(resto.pop()!)], apuesta: actual.apuesta }
    setManos([m1, m2])
    setManoActiva(0)
    setBaraja(resto)
    setMensaje('¡Pareja dividida! Jugando primero tu Mano 1.')
  }

  const plantarse = () => {
    if (fase !== 'jugando') return
    sonidoTick()
    avanzarOFinalizar(manos, manoActiva, baraja)
  }

  const actual = manos[manoActiva]
  const puedeDividir =
    fase === 'jugando' &&
    manos.length === 1 &&
    actual?.cartas.length === 2 &&
    valorCartaSplit(actual.cartas[0].carta) === valorCartaSplit(actual.cartas[1].carta) &&
    saldo >= actual.apuesta

  const enCurso = fase === 'repartiendo' || fase === 'jugando' || fase === 'crupier'
  const totalEnMesa = manos.length > 0 && enCurso ? manos.reduce((a, m) => a + m.apuesta, 0) : apuestaInput

  const cartasVisiblesCrupier = crupier.filter((c) => !c.oculta).map((c) => c.carta)
  const hayOcultaCrupier = crupier.some((c) => c.oculta)
  const puntosC = puntosManoBlackjack(cartasVisiblesCrupier)

  return (
    <div className="carta grid gap-5">
      {/* Tapete semicircular VIP Monte Carlo en obsidiana y oro */}
      <div className="relative grid gap-6 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_85%_70%_at_50%_15%,#262118_0%,#121216_56%,#070709_100%)] p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(246,209,106,0.25),inset_0_0_80px_rgba(0,0,0,0.88)]">
        {/* Arco clásico de mesa de Blackjack grabado en el paño */}
        <svg
          viewBox="0 0 800 320"
          className="pointer-events-none absolute inset-x-0 top-6 mx-auto w-full max-w-3xl opacity-25"
          aria-hidden
        >
          <path
            d="M 70 60 Q 400 290 730 60"
            fill="none"
            stroke="#f2c14e"
            strokeWidth="2"
          />
          <path
            d="M 105 55 Q 400 255 695 55"
            fill="none"
            stroke="#f2c14e"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
        </svg>

        {/* Marca de agua imperial del Lince */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.05]" aria-hidden>
          <Logo alto={230} />
        </div>

        {/* Marco interior fino dorado */}
        <div className="pointer-events-none absolute inset-2.5 border border-oro/18" aria-hidden />

        {/* Cabecera de la mesa + Zapato de reparto (Shoe) */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="font-titulo text-lg font-bold tracking-[0.2em] text-oro-brillo uppercase">
              BLACKJACK VIP · PAGA 3 A 2
            </span>
            <span className="hidden sm:inline text-[11px] text-gris">
              · El crupier se planta en 17
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {racha >= 2 && (
              <span className="inline-flex items-center gap-1 border border-oro-brillo/70 bg-oro/15 px-2.5 py-0.5 font-bold text-oro-brillo shadow-[0_0_15px_rgba(246,209,106,0.25)]">
                <Flame size={12} aria-hidden />Racha x{racha}
              </span>
            )}
            {/* Zapato de cartas decorativo */}
            <div
              className="hidden sm:flex items-center gap-1.5 rounded-xs border border-oro/40 bg-fondo/85 px-2.5 py-1 text-[10px] font-bold tracking-wider text-oro/85 uppercase"
              title="Zapato de reparto"
            >
              <span className="inline-block h-3.5 w-2.5 rounded-[2px] border border-oro/70 bg-oro/25" />
              Shoe · 52
            </div>
          </div>
        </div>

        {/* Zona del Crupier */}
        <div className="relative z-10 grid justify-items-center gap-3">
          <div className="flex items-center gap-2 text-xs uppercase">
            <span className="font-semibold tracking-[0.18em] text-gris">Banca / Crupier</span>
            {crupier.length > 0 && (
              <span
                className={`border px-2.5 py-0.5 font-titulo text-base leading-none font-bold tabular-nums ${
                  !hayOcultaCrupier && puntosC > 21
                    ? 'border-verde bg-verde/20 text-verde'
                    : !hayOcultaCrupier && puntosC === 21
                      ? 'border-oro-brillo bg-oro/25 text-oro-brillo'
                      : 'border-oro/45 bg-fondo/90 text-hueso'
                }`}
              >
                {hayOcultaCrupier ? `${puntosC} + ?` : puntosC > 21 ? `${puntosC} · SE PASA` : puntosC}
              </span>
            )}
          </div>

          <div className="flex min-h-34 sm:min-h-38 items-center justify-center">
            {crupier.length === 0 ? (
              <div className="grid h-32 w-22 sm:h-36 sm:w-25 place-items-center rounded-lg border border-dashed border-oro/30 bg-fondo/30 text-[10px] tracking-widest text-oro/45 uppercase">
                Crupier
              </div>
            ) : (
              crupier.map((item, i) => (
                <NaipeVIP key={item.uid} item={item} indice={i} total={crupier.length} />
              ))
            )}
          </div>
        </div>

        {/* Círculo central de apuesta con pila 3D de fichas */}
        <div className="relative z-10 flex items-center justify-center gap-4">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-oro/35 to-oro/10" />
          <div className="ficha-entrada flex items-center gap-3 rounded-full border-2 border-oro/60 bg-fondo/90 px-5 py-1.5 shadow-[0_0_25px_rgba(242,193,78,0.2)]">
            <div className="relative flex items-center">
              <span className="size-5 rounded-full border-2 border-dashed border-oro-brillo bg-oro shadow" />
              <span className="-ml-2.5 -mt-1 size-5 rounded-full border-2 border-dashed border-amber-200 bg-amber-500 shadow" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-semibold tracking-wider text-gris uppercase">Apuesta</span>
              <b className="font-titulo text-2xl leading-none text-oro-brillo tabular-nums">
                {totalEnMesa.toLocaleString('es-ES')} MC
              </b>
            </div>
          </div>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-oro/35 to-oro/10" />
        </div>

        {/* Manos del Jugador (1 o 2 en Split) */}
        <div className={`relative z-10 grid gap-6 ${manos.length > 1 ? 'sm:grid-cols-2' : ''}`}>
          {manos.length === 0 ? (
            <div className="grid justify-items-center gap-2">
              <div className="grid h-32 w-22 sm:h-36 sm:w-25 place-items-center rounded-lg border border-dashed border-oro/35 bg-fondo/30 text-[10px] tracking-widest text-oro/50 uppercase">
                Tu mano
              </div>
            </div>
          ) : (
            manos.map((m, idx) => {
              const pts = puntosManoBlackjack(m.cartas.map((x) => x.carta))
              const esActiva = fase === 'jugando' && idx === manoActiva
              const gano = m.resultado && (m.resultado.estado === 'gana' || m.resultado.estado === 'blackjack')
              const perdio = m.resultado?.estado === 'pierde'

              return (
                <div
                  key={idx}
                  className={`relative grid justify-items-center gap-3 rounded-lg p-3 transition-all duration-300 ${
                    esActiva && manos.length > 1
                      ? 'border border-oro-brillo bg-oro/10 shadow-[0_0_24px_rgba(246,209,106,0.2)]'
                      : gano
                        ? 'border border-verde/50 bg-verde/8 shadow-[0_0_28px_rgba(61,214,140,0.16)]'
                        : perdio
                          ? 'border border-derrota/35 bg-derrota/5'
                          : ''
                  }`}
                >
                  <div className="relative flex min-h-34 sm:min-h-38 items-center justify-center">
                    {m.cartas.map((item, i) => (
                      <NaipeVIP key={item.uid} item={item} indice={i} total={m.cartas.length} />
                    ))}

                    {/* Sello flotante de resultado sobre las cartas */}
                    {m.resultado && (
                      <div className="premio-vip-pop pointer-events-none absolute -bottom-2 z-20">
                        <span
                          className={`inline-flex items-center gap-1 rounded-xs border-2 px-3 py-0.5 font-titulo text-lg leading-tight font-extrabold tracking-wider uppercase shadow-lg ${
                            m.resultado.estado === 'blackjack'
                              ? 'border-oro-brillo bg-fondo text-oro-brillo shadow-[0_0_20px_rgba(246,209,106,0.55)]'
                              : m.resultado.estado === 'gana'
                                ? 'border-verde bg-fondo text-verde'
                                : m.resultado.estado === 'empate'
                                  ? 'border-oro/60 bg-fondo text-hueso'
                                  : 'border-derrota bg-fondo text-derrota'
                          }`}
                        >
                          {m.resultado.estado === 'blackjack' && <Sparkles size={13} aria-hidden />}
                          {m.resultado.estado === 'pierde' && <ShieldAlert size={13} aria-hidden />}
                          {m.resultado.estado === 'blackjack'
                            ? `BLACKJACK · +${m.resultado.premio.toLocaleString('es-ES')} MC`
                            : m.resultado.estado === 'gana'
                              ? `¡GANAS +${m.resultado.premio.toLocaleString('es-ES')} MC!`
                              : m.resultado.estado === 'empate'
                                ? 'EMPATE · RECUPERAS'
                                : pts > 21
                                  ? 'TE PASAS'
                                  : 'GANA BANCA'}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs uppercase">
                    <span className="font-semibold tracking-[0.16em] text-oro-brillo">
                      {manos.length > 1 ? `Mano ${idx + 1}` : 'Tu mano'}
                    </span>
                    {m.doblada && (
                      <span className="border border-oro-brillo/60 bg-oro/20 px-1.5 py-0.5 text-[10px] font-black text-oro-brillo">
                        2X
                      </span>
                    )}
                    <span
                      className={`border px-2.5 py-0.5 font-titulo text-base leading-none font-bold tabular-nums ${
                        pts === 21
                          ? 'border-oro-brillo bg-oro/25 text-oro-brillo'
                          : pts > 21
                            ? 'border-derrota bg-derrota/20 text-derrota'
                            : 'border-oro/45 bg-fondo/90 text-hueso'
                      }`}
                    >
                      {pts}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Cinta de estado de la mesa */}
        <div className="relative z-10 text-center">
          <p className="inline-block border border-oro/30 bg-fondo/85 px-5 py-1.5 font-titulo text-xl font-bold tracking-wide text-hueso shadow">
            {mensaje}
          </p>
        </div>
      </div>

      {/* Controles tácticos de jugada o de selección de fichas */}
      {fase === 'jugando' ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={pedir}
            className="btn-rojo px-7 py-2.5 font-bold shadow-[0_0_20px_rgba(242,193,78,0.28)]"
          >
            Pedir carta
          </button>
          <button type="button" onClick={plantarse} className="btn-gris border-oro/45 px-7 py-2.5 font-bold text-hueso">
            Plantarse
          </button>
          <button
            type="button"
            disabled={!actual || actual.cartas.length !== 2 || saldo < actual.apuesta}
            onClick={doblar}
            className="btn-gris px-5 py-2.5"
          >
            Doblar (+{actual?.apuesta.toLocaleString('es-ES') ?? 0} MC)
          </button>
          {puedeDividir && (
            <button
              type="button"
              onClick={dividir}
              className="btn-gris border-oro-brillo bg-oro/15 px-5 py-2.5 font-bold text-oro-brillo"
            >
              Dividir pareja (+{actual.apuesta.toLocaleString('es-ES')} MC)
            </button>
          )}
        </div>
      ) : fase === 'repartiendo' || fase === 'crupier' ? (
        <div className="flex items-center justify-center py-2 text-xs font-bold tracking-widest text-oro-brillo uppercase">
          {fase === 'repartiendo' ? 'Repartiendo desde el zapato…' : 'Resolviendo mano del crupier…'}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-oro/25 bg-fondo/65 p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={10}
              max={Math.max(10, saldo)}
              value={apuestaInput}
              onChange={(e) => setApuestaInput(Math.max(0, Number(e.target.value)))}
              className="campo w-28 font-titulo text-2xl font-bold tabular-nums"
              aria-label="Apuesta de Blackjack"
            />
            {FICHAS_BJ.map((f) => {
              const seleccionada = apuestaInput === f.valor
              return (
                <button
                  key={f.valor}
                  type="button"
                  disabled={saldo < f.valor}
                  onClick={() => {
                    sonidoTick()
                    setApuestaInput(f.valor)
                  }}
                  className={`grid size-11 place-items-center rounded-full border-2 border-dashed text-[11px] font-black shadow-md transition-all hover:-translate-y-0.5 hover:scale-105 disabled:opacity-35 tabular-nums ${
                    f.anillo
                  } ${seleccionada ? 'ring-2 ring-oro-brillo ring-offset-2 ring-offset-fondo scale-105' : ''}`}
                >
                  {f.valor}
                </button>
              )
            })}
            <button
              type="button"
              disabled={apuestaInput * 2 > saldo || saldo < 20}
              onClick={() => {
                sonidoTick()
                setApuestaInput((a) => Math.min(saldo, Math.max(10, a * 2)))
              }}
              className="btn-gris btn-sm font-bold tabular-nums"
            >
              x2
            </button>
          </div>

          <button
            type="button"
            disabled={apuestaInput < 10 || apuestaInput > saldo}
            onClick={repartir}
            className="btn-rojo px-7 py-2.5 text-base font-bold shadow-[0_0_22px_rgba(242,193,78,0.28)]"
          >
            {fase === 'fin' && <RotateCcw size={15} aria-hidden />}
            {fase === 'fin' ? 'Repartir otra mano' : 'Repartir mano'}
          </button>
        </div>
      )}
    </div>
  )
}
