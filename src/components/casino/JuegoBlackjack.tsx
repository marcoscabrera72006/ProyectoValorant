import { useState } from 'react'
import { Flame } from 'lucide-react'
import {
  crearBarajaMezclada,
  esBlackjackNatural,
  puntosManoBlackjack,
  resolverManoBlackjack,
  type CartaBaraja,
} from '../../lib/casino'
import { sonidoCrash, sonidoRareza, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'

const FICHAS_BJ = [
  { valor: 25, estilo: 'border-emerald-300 bg-emerald-600 text-white' },
  { valor: 50, estilo: 'border-derrota bg-red-700 text-white' },
  { valor: 100, estilo: 'border-gris bg-zinc-900 text-hueso' },
  { valor: 250, estilo: 'border-fuchsia-300 bg-fuchsia-700 text-white' },
  { valor: 500, estilo: 'border-oro-brillo bg-oro text-fondo' },
] as const

function valorCartaSplit(c: CartaBaraja): number {
  if (c.valor === 'A') return 11
  if (c.valor === 'K' || c.valor === 'Q' || c.valor === 'J') return 10
  return Number(c.valor)
}

function Naipe({ carta, oculta = false, indice = 0 }: { carta: CartaBaraja; oculta?: boolean; indice?: number }) {
  const solape = indice > 0 ? '-ml-5' : ''
  if (oculta) {
    return (
      <div
        className={`relative grid h-30 w-21 place-items-center rounded-md border-2 border-oro/80 bg-gradient-to-br from-[#1b1b22] via-[#101015] to-[#09090b] shadow-[0_12px_26px_rgba(0,0,0,0.75)] select-none ${solape}`}
      >
        <div className="pointer-events-none absolute inset-1.5 rounded-sm border border-oro/35" aria-hidden />
        <Logo alto={40} />
      </div>
    )
  }
  const esRoja = carta.palo === '♥' || carta.palo === '♦'
  return (
    <div
      className={`relative flex h-30 w-21 flex-col justify-between rounded-md border border-oro/35 bg-gradient-to-b from-[#faf7f0] to-[#ece5d8] p-2 font-bold shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition-transform duration-200 hover:-translate-y-1 select-none ${solape} ${
        esRoja ? 'text-[#b91c1c]' : 'text-[#121216]'
      }`}
    >
      <div className="flex flex-col leading-none">
        <span className="text-base font-extrabold">{carta.valor}</span>
        <span className="text-xs">{carta.palo}</span>
      </div>
      <span className="self-center text-3xl leading-none">{carta.palo}</span>
      <div className="flex rotate-180 flex-col leading-none">
        <span className="text-base font-extrabold">{carta.valor}</span>
        <span className="text-xs">{carta.palo}</span>
      </div>
    </div>
  )
}

interface ManoJugador {
  cartas: CartaBaraja[]
  apuesta: number
  resultado?: { estado: 'blackjack' | 'gana' | 'empate' | 'pierde'; premio: number; texto: string }
}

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
  const [crupier, setCrupier] = useState<CartaBaraja[]>([])
  const [fase, setFase] = useState<'apostar' | 'jugando' | 'fin'>('apostar')
  const [racha, setRacha] = useState(0)
  const [mensaje, setMensaje] = useState<string>('Coloca tu ficha y reparte. Blackjack natural paga 3:2.')

  const cerrarRonda = (manosFinales: ManoJugador[], manoC: CartaBaraja[], mazo: CartaBaraja[]) => {
    const cFinal = [...manoC]
    const resto = [...mazo]
    const algunaViva = manosFinales.some((m) => puntosManoBlackjack(m.cartas) <= 21 && !esBlackjackNatural(m.cartas))
    if (algunaViva) {
      while (puntosManoBlackjack(cFinal) < 17 && resto.length > 0) {
        cFinal.push(resto.pop()!)
      }
    }

    let premioTotal = 0
    let huboBlackjack = false
    let huboVictoria = false
    let todasPerdidas = true

    const resueltas = manosFinales.map((m) => {
      const res = resolverManoBlackjack(m.cartas, cFinal, m.apuesta)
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
          : 'Split finalizado: gana la mesa.',
      )
    }
  }

  const avanzarOFinalizar = (manosAct: ManoJugador[], idx: number, mazo: CartaBaraja[]) => {
    if (idx + 1 < manosAct.length) {
      setManos(manosAct)
      setBaraja(mazo)
      setManoActiva(idx + 1)
      setMensaje(`Turno de tu Mano ${idx + 2}: pide, plántate o dobla.`)
    } else {
      cerrarRonda(manosAct, crupier, mazo)
    }
  }

  const repartir = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuestaInput)))
    if (monto < 10 || monto > saldo) return
    const mazo = crearBarajaMezclada()
    const j = [mazo.pop()!, mazo.pop()!]
    const c = [mazo.pop()!, mazo.pop()!]
    onCobrarApuesta(monto)
    sonidoTick()

    const inicial: ManoJugador[] = [{ cartas: j, apuesta: monto }]
    setManos(inicial)
    setManoActiva(0)
    setCrupier(c)
    setBaraja(mazo)

    if (esBlackjackNatural(j) || esBlackjackNatural(c)) {
      cerrarRonda(inicial, c, mazo)
    } else {
      setFase('jugando')
      setMensaje('Tu turno: pide carta, plántate, dobla o divide si tienes pareja.')
    }
  }

  const pedir = () => {
    if (fase !== 'jugando' || baraja.length === 0) return
    const resto = [...baraja]
    const nuevaCarta = resto.pop()!
    sonidoTick()
    const nuevas = manos.map((m, i) => (i === manoActiva ? { ...m, cartas: [...m.cartas, nuevaCarta] } : m))
    const puntos = puntosManoBlackjack(nuevas[manoActiva].cartas)
    if (puntos >= 21) {
      avanzarOFinalizar(nuevas, manoActiva, resto)
    } else {
      setManos(nuevas)
      setBaraja(resto)
    }
  }

  const doblar = () => {
    const actual = manos[manoActiva]
    if (fase !== 'jugando' || !actual || actual.cartas.length !== 2 || saldo < actual.apuesta || baraja.length === 0) return
    onCobrarApuesta(actual.apuesta)
    sonidoTick()
    const resto = [...baraja]
    const nuevaCarta = resto.pop()!
    const nuevas = manos.map((m, i) =>
      i === manoActiva ? { ...m, apuesta: m.apuesta * 2, cartas: [...m.cartas, nuevaCarta] } : m,
    )
    avanzarOFinalizar(nuevas, manoActiva, resto)
  }

  const dividir = () => {
    const actual = manos[0]
    if (
      fase !== 'jugando' ||
      manos.length !== 1 ||
      !actual ||
      actual.cartas.length !== 2 ||
      valorCartaSplit(actual.cartas[0]) !== valorCartaSplit(actual.cartas[1]) ||
      saldo < actual.apuesta ||
      baraja.length < 2
    ) {
      return
    }
    onCobrarApuesta(actual.apuesta)
    sonidoTick()
    const resto = [...baraja]
    const m1: ManoJugador = { cartas: [actual.cartas[0], resto.pop()!], apuesta: actual.apuesta }
    const m2: ManoJugador = { cartas: [actual.cartas[1], resto.pop()!], apuesta: actual.apuesta }
    setManos([m1, m2])
    setManoActiva(0)
    setBaraja(resto)
    setMensaje('¡Mano dividida! Jugando primero tu Mano 1.')
  }

  const plantarse = () => {
    if (fase !== 'jugando') return
    avanzarOFinalizar(manos, manoActiva, baraja)
  }

  const actual = manos[manoActiva]
  const puedeDividir =
    fase === 'jugando' &&
    manos.length === 1 &&
    actual?.cartas.length === 2 &&
    valorCartaSplit(actual.cartas[0]) === valorCartaSplit(actual.cartas[1]) &&
    saldo >= actual.apuesta

  const totalEnMesa = fase === 'jugando' ? manos.reduce((a, m) => a + m.apuesta, 0) : apuestaInput
  const puntosC = fase === 'jugando' && crupier.length > 0 ? puntosManoBlackjack([crupier[0]]) : puntosManoBlackjack(crupier)

  return (
    <div className="carta grid gap-5">
      {/* Tapete VIP obsidiana y oro de Blackjack */}
      <div className="relative grid gap-6 overflow-hidden border border-oro/45 bg-[radial-gradient(ellipse_at_top,#1f1c18_0%,#121216_52%,#09090b_100%)] p-6 shadow-[inset_0_1px_0_rgba(246,209,106,0.2),inset_0_0_70px_rgba(0,0,0,0.85)]">
        {/* Marca de agua sutil del Lince en el centro de la mesa */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.045]" aria-hidden>
          <Logo alto={210} />
        </div>
        {/* Borde interior fino dorado */}
        <div className="pointer-events-none absolute inset-2 border border-oro/15" aria-hidden />
        <div className="flex items-center justify-between text-xs">
          <span className="font-titulo text-base tracking-[0.22em] text-oro-brillo/80 uppercase">
            BLACKJACK 3:2 · MESA VIP
          </span>
          {racha >= 2 && (
            <span className="inline-flex items-center gap-1 border border-oro/50 bg-fondo/80 px-2.5 py-0.5 font-bold text-oro-brillo">
              <Flame size={12} aria-hidden />Racha x{racha}
            </span>
          )}
        </div>

        {/* Mano del Crupier */}
        <div className="grid justify-items-center gap-2.5">
          <div className="flex items-center gap-2 text-xs uppercase">
            <span className="font-semibold tracking-wider text-hueso/80">Crupier</span>
            {crupier.length > 0 && (
              <span className="border border-oro/40 bg-fondo/85 px-2 py-0.5 font-bold text-hueso tabular-nums">
                {fase === 'jugando' ? `${puntosC} + ?` : puntosC}
              </span>
            )}
          </div>
          <div className="flex min-h-28 items-center justify-center">
            {crupier.length === 0 ? (
              <div className="grid h-28 w-20 place-items-center rounded-md border border-dashed border-oro/30 text-[10px] text-oro/45 uppercase">
                Mesa
              </div>
            ) : (
              crupier.map((c, i) => (
                <Naipe key={i} carta={c} indice={i} oculta={fase === 'jugando' && i === 1} />
              ))
            )}
          </div>
        </div>

        {/* Ficha en juego en el centro */}
        <div className="flex items-center justify-center gap-3">
          <div className="h-px flex-1 bg-oro/25" />
          <div className="flex items-center gap-2 rounded-full border border-oro/55 bg-fondo/80 px-4 py-1.5 text-xs">
            <span className="size-3 rounded-full border border-dashed border-oro-brillo bg-oro" />
            <span className="text-gris">En mesa:</span>
            <b className="font-titulo text-lg leading-none text-oro-brillo tabular-nums">
              {totalEnMesa.toLocaleString('es-ES')} MC
            </b>
          </div>
          <div className="h-px flex-1 bg-oro/25" />
        </div>

        {/* Manos del Jugador (1 o 2 si hace Split) */}
        <div className={`grid gap-6 ${manos.length > 1 ? 'sm:grid-cols-2' : ''}`}>
          {manos.length === 0 ? (
            <div className="grid justify-items-center gap-2">
              <div className="grid h-28 w-20 place-items-center rounded-md border border-dashed border-oro/30 text-[10px] text-oro/45 uppercase">
                Tú
              </div>
            </div>
          ) : (
            manos.map((m, idx) => {
              const pts = puntosManoBlackjack(m.cartas)
              const esActiva = fase === 'jugando' && idx === manoActiva
              return (
                <div
                  key={idx}
                  className={`grid justify-items-center gap-2.5 rounded-md p-2 transition-all ${
                    esActiva && manos.length > 1 ? 'ring-2 ring-oro-brillo bg-oro/8' : ''
                  }`}
                >
                  <div className="flex min-h-28 items-center justify-center">
                    {m.cartas.map((c, i) => (
                      <Naipe key={i} carta={c} indice={i} />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs uppercase">
                    <span className="font-semibold tracking-wider text-oro-brillo">
                      {manos.length > 1 ? `Mano ${idx + 1}` : 'Tu mano'}
                    </span>
                    <span
                      className={`border px-2.5 py-0.5 font-bold tabular-nums ${
                        pts === 21
                          ? 'border-oro-brillo bg-oro/25 text-oro-brillo'
                          : pts > 21
                            ? 'border-derrota bg-derrota/20 text-derrota'
                            : 'border-oro/40 bg-fondo/85 text-hueso'
                      }`}
                    >
                      {pts}
                    </span>
                    {m.resultado && (
                      <span
                        className={`text-[11px] font-bold ${
                          m.resultado.estado === 'pierde' ? 'text-derrota' : 'text-verde'
                        }`}
                      >
                        {m.resultado.estado === 'blackjack'
                          ? 'BJ 3:2'
                          : m.resultado.estado === 'gana'
                            ? `+${m.resultado.premio}`
                            : m.resultado.estado === 'empate'
                              ? 'Empate'
                              : 'Pierde'}
                      </span>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Banner de estado */}
        <div className="text-center">
          <p className="inline-block border border-linea/50 bg-fondo/75 px-4 py-1.5 font-titulo text-xl font-bold text-hueso">
            {mensaje}
          </p>
        </div>
      </div>

      {/* Controles */}
      {fase === 'jugando' ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={pedir} className="btn-rojo px-6">
            Pedir carta
          </button>
          <button type="button" onClick={plantarse} className="btn-gris px-6">
            Plantarse
          </button>
          <button
            type="button"
            disabled={!actual || actual.cartas.length !== 2 || saldo < actual.apuesta}
            onClick={doblar}
            className="btn-gris px-5"
          >
            Doblar (+{actual?.apuesta ?? 0} MC)
          </button>
          {puedeDividir && (
            <button type="button" onClick={dividir} className="btn-gris border-oro/60 text-oro-brillo px-5">
              Dividir pareja (+{actual.apuesta} MC)
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={10}
              max={Math.max(10, saldo)}
              value={apuestaInput}
              onChange={(e) => setApuestaInput(Math.max(0, Number(e.target.value)))}
              className="campo w-28 font-titulo text-xl font-bold tabular-nums"
              aria-label="Apuesta de Blackjack"
            />
            {FICHAS_BJ.map((f) => (
              <button
                key={f.valor}
                type="button"
                disabled={saldo < f.valor}
                onClick={() => setApuestaInput(f.valor)}
                className={`grid size-10 place-items-center rounded-full border-2 border-dashed text-[11px] font-extrabold transition-transform hover:scale-105 disabled:opacity-40 tabular-nums ${f.estilo}`}
              >
                {f.valor}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={apuestaInput < 10 || apuestaInput > saldo}
            onClick={repartir}
            className="btn-rojo px-7"
          >
            {fase === 'fin' ? 'Repartir otra mano' : 'Repartir mano'}
          </button>
        </div>
      )}
    </div>
  )
}
