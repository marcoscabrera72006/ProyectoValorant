import { useEffect, useMemo, useRef, useState } from 'react'
import { Coins, Crown, Shield, Sparkles, Swords, Trash2, Trophy, X } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  SOBRES_CASINO,
  type CartaColeccionable,
} from '../../data/cartasCasino'
import { generarBoteRival, sortearCartaSobre } from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'
import { Vacio } from '../ui'
import { IconoCarta, TarjetaCarta } from './SobreCartas'

type ModoDuelo = 'coinflip' | 'guerra'

interface ResultadoDuelo {
  modo: ModoDuelo
  gana: boolean
  apostadas: CartaColeccionable[]
  boteRival: CartaColeccionable[]
  valorMio: number
  valorRival: number
  rondas?: { mia: CartaColeccionable; rival: CartaColeccionable }[]
  totalMio?: number
  totalRival?: number
}

export function DueloCartas({
  inventario,
  onResolverDuelo,
}: {
  inventario: Record<string, number>
  onResolverDuelo: (apostadas: string[], ganadas: string[]) => void
}) {
  const [modo, setModo] = useState<ModoDuelo>('coinflip')
  const [seleccion, setSeleccion] = useState<string[]>([])
  const [jugando, setJugando] = useState(false)
  const [boteRivalVivo, setBoteRivalVivo] = useState<CartaColeccionable[]>([])
  const [resultado, setResultado] = useState<ResultadoDuelo | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const cartasDisponibles = useMemo(
    () =>
      CARTAS_CASINO.filter((c) => (inventario[c.id] ?? 0) > 0).sort(
        (a, b) => ORDEN_RAREZAS.indexOf(a.rareza) - ORDEN_RAREZAS.indexOf(b.rareza),
      ),
    [inventario],
  )

  const conteoSel = useMemo(() => {
    const m: Record<string, number> = {}
    for (const id of seleccion) m[id] = (m[id] ?? 0) + 1
    return m
  }, [seleccion])

  const cartasSeleccionadas = useMemo(
    () =>
      seleccion
        .map((id) => CARTAS_CASINO.find((c) => c.id === id))
        .filter((c): c is CartaColeccionable => Boolean(c)),
    [seleccion],
  )

  const valorApostado = useMemo(
    () => cartasSeleccionadas.reduce((acc, c) => acc + c.valorVenta, 0),
    [cartasSeleccionadas],
  )

  const toggleCarta = (carta: CartaColeccionable) => {
    if (jugando) return
    sonidoTick()
    const tengo = inventario[carta.id] ?? 0
    const puestas = conteoSel[carta.id] ?? 0
    if (puestas < tengo) {
      setSeleccion((prev) => [...prev, carta.id])
    } else {
      setSeleccion((prev) => prev.filter((id) => id !== carta.id))
    }
  }

  const quitarUna = (index: number) => {
    if (jugando) return
    sonidoTick()
    setSeleccion((prev) => prev.filter((_, i) => i !== index))
  }

  const lanzarDuelo = () => {
    if (jugando || seleccion.length === 0) return
    const apostadasIds = [...seleccion]
    const apostadasCartas = [...cartasSeleccionadas]
    const valorMio = valorApostado
    const boteRival = generarBoteRival(valorMio)
    const valorRival = boteRival.reduce((acc, c) => acc + c.valorVenta, 0)

    sonidoMoneda()
    setJugando(true)
    setResultado(null)
    setBoteRivalVivo(boteRival)

    timerRef.current = window.setTimeout(() => {
      if (modo === 'coinflip') {
        const gana = Math.random() < 0.5
        if (gana) sonidoVictoria()
        else sonidoCrash()
        setResultado({
          modo: 'coinflip',
          gana,
          apostadas: apostadasCartas,
          boteRival,
          valorMio,
          valorRival,
        })
        onResolverDuelo(apostadasIds, gana ? [...apostadasIds, ...boteRival.map((c) => c.id)] : [])
      } else {
        const rondas = Array.from({ length: 3 }, () => ({
          mia: sortearCartaSobre(SOBRES_CASINO[0]),
          rival: sortearCartaSobre(SOBRES_CASINO[0]),
        }))
        const totalMio = rondas.reduce((a, r) => a + r.mia.valorVenta, 0)
        const totalRival = rondas.reduce((a, r) => a + r.rival.valorVenta, 0)
        const gana = totalMio >= totalRival
        if (gana) sonidoVictoria()
        else sonidoCrash()
        setResultado({
          modo: 'guerra',
          gana,
          apostadas: apostadasCartas,
          boteRival,
          valorMio,
          valorRival,
          rondas,
          totalMio,
          totalRival,
        })
        onResolverDuelo(apostadasIds, gana ? [...apostadasIds, ...boteRival.map((c) => c.id)] : [])
      }
      setSeleccion([])
      setJugando(false)
    }, 1400)
  }

  if (cartasDisponibles.length === 0) {
    return (
      <Vacio>
        Necesitas al menos una carta en tu colección para jugártela en Coinflip o Guerra de Cartas. Abre un sobre primero.
      </Vacio>
    )
  }

  const cartasIzq = jugando || seleccion.length > 0 ? cartasSeleccionadas : resultado?.apostadas ?? []
  const valorIzq = jugando || seleccion.length > 0 ? valorApostado : resultado?.valorMio ?? 0
  const cartasDer = jugando ? boteRivalVivo : resultado?.boteRival ?? []
  const valorDer = jugando
    ? boteRivalVivo.reduce((a, c) => a + c.valorVenta, 0)
    : resultado?.valorRival ?? valorApostado

  return (
    <div className="grid gap-6">
      {/* Arena VIP de Duelo */}
      <div
        className="relative overflow-hidden border-2 border-oro/40 p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(242,193,78,0.14) 0%, rgba(16,15,12,0.97) 58%, #070706 100%)',
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-oro-brillo/70 to-transparent"
        />

        {/* Cabecera: Selector de modo + Acciones */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-oro/20 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={jugando}
              onClick={() => {
                setModo('coinflip')
                setResultado(null)
              }}
              className={`btn border transition-all ${
                modo === 'coinflip'
                  ? 'border-oro-brillo bg-oro/20 text-oro-brillo shadow-[0_0_16px_rgba(242,193,78,0.2)]'
                  : 'border-linea/60 bg-fondo/70 text-gris hover:border-oro/40 hover:text-hueso'
              }`}
            >
              <Coins size={15} aria-hidden />
              Coinflip (50/50)
            </button>
            <button
              type="button"
              disabled={jugando}
              onClick={() => {
                setModo('guerra')
                setResultado(null)
              }}
              className={`btn border transition-all ${
                modo === 'guerra'
                  ? 'border-oro-brillo bg-oro/20 text-oro-brillo shadow-[0_0_16px_rgba(242,193,78,0.2)]'
                  : 'border-linea/60 bg-fondo/70 text-gris hover:border-oro/40 hover:text-hueso'
              }`}
            >
              <Swords size={15} aria-hidden />
              Guerra (3 Rondas)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {seleccion.length > 0 && (
              <button
                type="button"
                disabled={jugando}
                onClick={() => setSeleccion([])}
                className="btn-gris btn-sm"
              >
                <Trash2 size={13} aria-hidden />
                Limpiar ({seleccion.length})
              </button>
            )}
            <button
              type="button"
              disabled={jugando || seleccion.length === 0}
              onClick={lanzarDuelo}
              className="btn-rojo px-5 font-bold shadow-[0_0_20px_rgba(242,193,78,0.25)]"
            >
              {jugando ? (
                <>
                  <Sparkles size={15} className="animate-spin" aria-hidden />
                  Resolviendo…
                </>
              ) : modo === 'coinflip' ? (
                <>
                  <Coins size={15} aria-hidden />
                  Lanzar Coinflip
                </>
              ) : (
                <>
                  <Swords size={15} aria-hidden />
                  Iniciar Guerra
                </>
              )}
            </button>
          </div>
        </div>

        {/* Escenario VS: TU BOTE vs CENTRO vs RIVAL */}
        <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_160px_1fr]">
          {/* Lado Izquierdo: TU BOTE */}
          <div
            className={`flex flex-col justify-between border p-4 transition-colors ${
              resultado && !jugando
                ? resultado.gana
                  ? 'border-verde/70 bg-verde/10 shadow-[0_0_24px_rgba(61,214,140,0.12)]'
                  : 'border-derrota/40 bg-fondo/60 opacity-80'
                : 'border-oro/30 bg-fondo/65'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold tracking-widest text-oro-brillo uppercase">
                <Crown size={14} aria-hidden />
                Tu bote
              </span>
              <span className="font-titulo text-2xl font-bold text-oro-brillo tabular-nums">
                {valorIzq.toLocaleString('es-ES')} MC
              </span>
            </div>

            {cartasIzq.length === 0 ? (
              <div className="flex min-h-20 items-center justify-center border border-dashed border-oro/25 bg-fondo/40 px-3 text-center text-xs text-gris">
                Pulsa en tus cartas de abajo para meterlas al bote
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {cartasIzq.map((c, idx) => (
                  <span
                    key={`${c.id}-${idx}`}
                    className={`inline-flex items-center gap-1.5 border bg-fondo/90 px-2 py-1 text-xs font-medium ${RAREZAS_CARTA[c.rareza].colorBorde} ${RAREZAS_CARTA[c.rareza].colorTexto}`}
                  >
                    <IconoCarta icono={c.icono} size={12} />
                    <span className="max-w-[110px] truncate">{c.nombre}</span>
                    <span className="text-[10px] text-gris tabular-nums">{c.valorVenta}</span>
                    {!jugando && seleccion.length > 0 && (
                      <button
                        type="button"
                        onClick={() => quitarUna(idx)}
                        className="ml-0.5 text-gris hover:text-hueso"
                        aria-label={`Quitar ${c.nombre}`}
                      >
                        <X size={11} />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Centro: Emblema VS / Moneda / Espadas */}
          <div className="flex flex-col items-center justify-center gap-2 py-2">
            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 shadow-[0_0_30px_rgba(242,193,78,0.22)] transition-all ${
                jugando
                  ? 'animate-pulse border-oro-brillo bg-gradient-to-b from-oro/30 to-fondo'
                  : resultado
                    ? resultado.gana
                      ? 'border-verde bg-verde/15'
                      : 'border-derrota bg-derrota/15'
                    : 'border-oro/50 bg-fondo/90'
              }`}
            >
              {jugando ? (
                modo === 'coinflip' ? (
                  <div className="flex h-16 w-16 animate-spin items-center justify-center rounded-full border-2 border-oro-brillo bg-oro/20">
                    <Logo alto={34} />
                  </div>
                ) : (
                  <Swords size={38} className="animate-bounce text-oro-brillo" aria-hidden />
                )
              ) : resultado ? (
                resultado.gana ? (
                  <Trophy size={38} className="text-verde" aria-hidden />
                ) : (
                  <X size={40} className="text-derrota" aria-hidden />
                )
              ) : (
                <span className="font-titulo text-4xl font-bold tracking-wider text-oro-brillo">
                  VS
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold tracking-widest text-gris uppercase">
              {jugando
                ? modo === 'coinflip'
                  ? 'Girando moneda…'
                  : 'Combatiendo…'
                : modo === 'coinflip'
                  ? '50% · 50%'
                  : '3 Rondas CS2'}
            </span>
          </div>

          {/* Lado Derecho: BOTE DEL RIVAL */}
          <div
            className={`flex flex-col justify-between border p-4 transition-colors ${
              resultado && !jugando
                ? !resultado.gana
                  ? 'border-derrota/70 bg-derrota/10 shadow-[0_0_24px_rgba(240,84,96,0.12)]'
                  : 'border-linea/50 bg-fondo/60 opacity-80'
                : 'border-linea/60 bg-fondo/65'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold tracking-widest text-gris uppercase">
                <Shield size={14} aria-hidden />
                Bote del rival
              </span>
              <span className="font-titulo text-2xl font-bold text-hueso tabular-nums">
                {cartasDer.length > 0
                  ? `${valorDer.toLocaleString('es-ES')} MC`
                  : valorApostado > 0
                    ? `≈ ${valorApostado.toLocaleString('es-ES')} MC`
                    : '0 MC'}
              </span>
            </div>

            {cartasDer.length === 0 ? (
              <div className="flex min-h-20 items-center justify-center border border-dashed border-linea/50 bg-fondo/40 px-3 text-center text-xs text-gris">
                {valorApostado > 0
                  ? 'El rival igualará tu apuesta con cartas reales al lanzar'
                  : 'Esperando tu apuesta…'}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {cartasDer.map((c, idx) => (
                  <span
                    key={`${c.id}-${idx}`}
                    className={`inline-flex items-center gap-1.5 border bg-fondo/90 px-2 py-1 text-xs font-medium ${RAREZAS_CARTA[c.rareza].colorBorde} ${RAREZAS_CARTA[c.rareza].colorTexto}`}
                  >
                    <IconoCarta icono={c.icono} size={12} />
                    <span className="max-w-[110px] truncate">{c.nombre}</span>
                    <span className="text-[10px] text-gris tabular-nums">{c.valorVenta}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Banner de resultado + Rondas de Guerra */}
        {resultado && !jugando && (
          <div
            className={`mt-5 grid gap-4 border p-4 ${
              resultado.gana
                ? 'border-verde/60 bg-verde/10'
                : 'border-derrota/60 bg-derrota/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={`font-titulo text-3xl font-bold tracking-wide ${
                  resultado.gana ? 'text-verde' : 'text-derrota'
                }`}
              >
                {resultado.gana
                  ? `¡VICTORIA! Te llevas +${resultado.valorRival.toLocaleString('es-ES')} MC en cartas`
                  : `DERROTA — Pierdes ${resultado.valorMio.toLocaleString('es-ES')} MC en cartas`}
              </p>
              {resultado.rondas && (
                <span className="ficha border-oro/40 bg-fondo/80 font-bold text-oro-brillo tabular-nums">
                  Marcador: Tú {resultado.totalMio?.toLocaleString('es-ES')} MC vs Rival{' '}
                  {resultado.totalRival?.toLocaleString('es-ES')} MC
                </span>
              )}
            </div>

            {resultado.rondas && (
              <div className="grid gap-3 sm:grid-cols-3">
                {resultado.rondas.map((r, idx) => {
                  const ganoRonda = r.mia.valorVenta >= r.rival.valorVenta
                  return (
                    <div
                      key={idx}
                      className="grid gap-2 border border-oro/25 bg-fondo/85 p-3"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold tracking-widest uppercase">
                        <span className="text-gris">Ronda {idx + 1}</span>
                        <span className={ganoRonda ? 'text-verde' : 'text-derrota'}>
                          {ganoRonda ? 'Ganas' : 'Pierdes'}
                        </span>
                      </div>

                      <div
                        className={`flex items-center justify-between gap-2 border px-2.5 py-2 text-xs ${
                          ganoRonda
                            ? 'border-verde/50 bg-verde/10'
                            : 'border-linea/50 bg-alza/40'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="text-[10px] font-bold text-gris uppercase">Tú</span>
                          <IconoCarta icono={r.mia.icono} size={13} />
                          <span
                            className={`truncate font-semibold ${RAREZAS_CARTA[r.mia.rareza].colorTexto}`}
                          >
                            {r.mia.nombre}
                          </span>
                        </div>
                        <span className="shrink-0 font-bold text-oro-brillo tabular-nums">
                          {r.mia.valorVenta}
                        </span>
                      </div>

                      <div
                        className={`flex items-center justify-between gap-2 border px-2.5 py-2 text-xs ${
                          !ganoRonda
                            ? 'border-derrota/50 bg-derrota/10'
                            : 'border-linea/50 bg-alza/40'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="text-[10px] font-bold text-gris uppercase">Rival</span>
                          <IconoCarta icono={r.rival.icono} size={13} />
                          <span
                            className={`truncate font-semibold ${RAREZAS_CARTA[r.rival.rareza].colorTexto}`}
                          >
                            {r.rival.nombre}
                          </span>
                        </div>
                        <span className="shrink-0 font-bold text-hueso tabular-nums">
                          {r.rival.valorVenta}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selector de cartas del inventario */}
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-titulo text-2xl font-bold text-hueso">
            Elige tus cartas para el bote
          </h3>
          <span className="text-xs text-gris">
            Pulsa varias veces si tienes copias repetidas · {cartasDisponibles.length} distintas disponibles
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cartasDisponibles.map((carta) => {
            const elegidas = conteoSel[carta.id] ?? 0
            return (
              <div key={carta.id} className="relative">
                <TarjetaCarta
                  carta={carta}
                  cantidad={inventario[carta.id]}
                  seleccionada={elegidas > 0}
                  onClick={() => toggleCarta(carta)}
                />
                {elegidas > 0 && (
                  <span className="pointer-events-none absolute -top-2 -right-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-full border border-oro-brillo bg-fondo px-1.5 text-xs font-extrabold text-oro-brillo shadow-[0_0_12px_rgba(242,193,78,0.45)] tabular-nums">
                    {elegidas}x
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
