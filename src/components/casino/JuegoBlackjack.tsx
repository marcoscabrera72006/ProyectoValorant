import { useState } from 'react'
import {
  crearBarajaMezclada,
  esBlackjackNatural,
  puntosManoBlackjack,
  resolverManoBlackjack,
  type CartaBaraja,
} from '../../lib/casino'

const FICHAS_BJ = [
  { valor: 25, estilo: 'border-emerald-300 bg-emerald-600 text-white' },
  { valor: 50, estilo: 'border-derrota bg-red-700 text-white' },
  { valor: 100, estilo: 'border-gris bg-zinc-900 text-hueso' },
  { valor: 250, estilo: 'border-fuchsia-300 bg-fuchsia-700 text-white' },
  { valor: 500, estilo: 'border-oro-brillo bg-oro text-fondo' },
] as const

function Naipe({ carta, oculta = false, indice = 0 }: { carta: CartaBaraja; oculta?: boolean; indice?: number }) {
  const solape = indice > 0 ? '-ml-5' : ''
  if (oculta) {
    return (
      <div
        className={`relative grid h-28 w-20 place-items-center rounded-md border-2 border-oro/70 bg-gradient-to-br from-zinc-900 via-carta to-black shadow-[0_8px_20px_rgba(0,0,0,0.65)] select-none ${solape}`}
      >
        <div className="pointer-events-none absolute inset-1.5 rounded-sm border border-oro/35" aria-hidden />
        <span className="font-titulo text-2xl font-bold tracking-wider text-oro-brillo">EM</span>
      </div>
    )
  }
  const esRoja = carta.palo === '♥' || carta.palo === '♦'
  return (
    <div
      className={`relative flex h-28 w-20 flex-col justify-between rounded-md border border-zinc-300 bg-gradient-to-b from-white to-stone-100 p-2 font-bold shadow-[0_10px_24px_rgba(0,0,0,0.55)] transition-transform duration-200 hover:-translate-y-1 select-none ${solape} ${
        esRoja ? 'text-red-600' : 'text-zinc-950'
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
  const [apuestaActiva, setApuestaActiva] = useState(0)
  const [baraja, setBaraja] = useState<CartaBaraja[]>([])
  const [jugador, setJugador] = useState<CartaBaraja[]>([])
  const [crupier, setCrupier] = useState<CartaBaraja[]>([])
  const [fase, setFase] = useState<'apostar' | 'jugando' | 'fin'>('apostar')
  const [mensaje, setMensaje] = useState<string>('Coloca tu ficha y reparte. Blackjack natural paga 3:2.')
  const [estadoFin, setEstadoFin] = useState<'blackjack' | 'gana' | 'empate' | 'pierde' | null>(null)

  const cerrarMano = (manoJ: CartaBaraja[], manoC: CartaBaraja[], mazo: CartaBaraja[], apuesta: number) => {
    const cFinal = [...manoC]
    const resto = [...mazo]
    if (puntosManoBlackjack(manoJ) <= 21 && !esBlackjackNatural(manoJ)) {
      while (puntosManoBlackjack(cFinal) < 17 && resto.length > 0) {
        cFinal.push(resto.pop()!)
      }
    }
    const res = resolverManoBlackjack(manoJ, cFinal, apuesta)
    setCrupier(cFinal)
    setBaraja(resto)
    setFase('fin')
    setEstadoFin(res.estado)
    setMensaje(res.texto)
    if (res.premio > 0) onPremio(res.premio)
  }

  const repartir = () => {
    const monto = Math.max(10, Math.min(saldo, Math.floor(apuestaInput)))
    if (monto < 10 || monto > saldo) return
    const mazo = crearBarajaMezclada()
    const j = [mazo.pop()!, mazo.pop()!]
    const c = [mazo.pop()!, mazo.pop()!]
    onCobrarApuesta(monto)
    setApuestaActiva(monto)
    setJugador(j)
    setCrupier(c)
    setBaraja(mazo)
    setEstadoFin(null)

    if (esBlackjackNatural(j) || esBlackjackNatural(c)) {
      cerrarMano(j, c, mazo, monto)
    } else {
      setFase('jugando')
      setMensaje('Tu turno: pide carta, plántate o dobla la apuesta.')
    }
  }

  const pedir = () => {
    if (fase !== 'jugando' || baraja.length === 0) return
    const resto = [...baraja]
    const j = [...jugador, resto.pop()!]
    setJugador(j)
    setBaraja(resto)
    if (puntosManoBlackjack(j) >= 21) {
      cerrarMano(j, crupier, resto, apuestaActiva)
    }
  }

  const doblar = () => {
    if (fase !== 'jugando' || jugador.length !== 2 || saldo < apuestaActiva || baraja.length === 0) return
    onCobrarApuesta(apuestaActiva)
    const nuevaApuesta = apuestaActiva * 2
    setApuestaActiva(nuevaApuesta)
    const resto = [...baraja]
    const j = [...jugador, resto.pop()!]
    setJugador(j)
    setBaraja(resto)
    cerrarMano(j, crupier, resto, nuevaApuesta)
  }

  const plantarse = () => {
    if (fase !== 'jugando') return
    cerrarMano(jugador, crupier, baraja, apuestaActiva)
  }

  const puntosJ = puntosManoBlackjack(jugador)
  const puntosC = fase === 'jugando' && crupier.length > 0 ? puntosManoBlackjack([crupier[0]]) : puntosManoBlackjack(crupier)

  return (
    <div className="carta grid gap-5">
      {/* Tapete real de Blackjack */}
      <div className="relative grid gap-6 overflow-hidden border-2 border-oro/45 bg-[radial-gradient(ellipse_at_top,#0f3d2e_0%,#08221a_55%,#09090b_100%)] p-6 shadow-[inset_0_0_60px_rgba(0,0,0,0.65)]">
        {/* Inscripción clásica del tapete */}
        <div className="pointer-events-none flex flex-col items-center gap-0.5 text-center opacity-55 select-none">
          <p className="font-titulo text-lg tracking-[0.28em] text-oro-brillo uppercase">
            BLACKJACK PAGA 3 A 2
          </p>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-hueso/80 uppercase">
            El crupier se planta en 17 · Mesa VIP Er Melo
          </p>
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
              {(fase === 'jugando' ? apuestaActiva : apuestaInput).toLocaleString('es-ES')} MC
            </b>
          </div>
          <div className="h-px flex-1 bg-oro/25" />
        </div>

        {/* Mano del Jugador */}
        <div className="grid justify-items-center gap-2.5">
          <div className="flex min-h-28 items-center justify-center">
            {jugador.length === 0 ? (
              <div className="grid h-28 w-20 place-items-center rounded-md border border-dashed border-oro/30 text-[10px] text-oro/45 uppercase">
                Tú
              </div>
            ) : (
              jugador.map((c, i) => <Naipe key={i} carta={c} indice={i} />)
            )}
          </div>
          <div className="flex items-center gap-2 text-xs uppercase">
            <span className="font-semibold tracking-wider text-oro-brillo">Tu mano</span>
            {jugador.length > 0 && (
              <span
                className={`border px-2.5 py-0.5 font-bold tabular-nums ${
                  puntosJ === 21
                    ? 'border-oro-brillo bg-oro/25 text-oro-brillo'
                    : puntosJ > 21
                      ? 'border-derrota bg-derrota/20 text-derrota'
                      : 'border-oro/40 bg-fondo/85 text-hueso'
                }`}
              >
                {puntosJ}
              </span>
            )}
          </div>
        </div>

        {/* Banner de estado */}
        <div className="text-center">
          <p
            className={`inline-block border px-4 py-1.5 font-titulo text-xl font-bold ${
              estadoFin === 'blackjack'
                ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                : estadoFin === 'gana'
                  ? 'border-verde/60 bg-verde/15 text-verde'
                  : estadoFin === 'pierde'
                    ? 'border-derrota/60 bg-derrota/15 text-derrota'
                    : 'border-linea/50 bg-fondo/70 text-hueso/90'
            }`}
          >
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
            disabled={jugador.length !== 2 || saldo < apuestaActiva}
            onClick={doblar}
            className="btn-gris px-5"
          >
            Doblar (+{apuestaActiva} MC)
          </button>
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
            Repartir mano
          </button>
        </div>
      )}
    </div>
  )
}
