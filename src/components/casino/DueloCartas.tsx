import { useEffect, useMemo, useRef, useState } from 'react'
import { Coins, Swords } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  SOBRES_CASINO,
  type CartaColeccionable,
} from '../../data/cartasCasino'
import { generarBoteRival, sortearCartaSobre } from '../../lib/casino'
import { Vacio } from '../ui'
import { IconoCarta, TarjetaCarta } from './SobreCartas'

type ModoDuelo = 'coinflip' | 'guerra'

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
  const [resultado, setResultado] = useState<{
    gana: boolean
    boteRival: CartaColeccionable[]
    rondas?: { mia: CartaColeccionable; rival: CartaColeccionable }[]
    totalMio?: number
    totalRival?: number
  } | null>(null)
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

  const valorApostado = useMemo(
    () =>
      seleccion.reduce(
        (acc, id) => acc + (CARTAS_CASINO.find((c) => c.id === id)?.valorVenta ?? 0),
        0,
      ),
    [seleccion],
  )

  const toggleCarta = (carta: CartaColeccionable) => {
    if (jugando) return
    const tengo = inventario[carta.id] ?? 0
    const puestas = conteoSel[carta.id] ?? 0
    if (puestas < tengo) {
      setSeleccion((prev) => [...prev, carta.id])
    } else {
      setSeleccion((prev) => prev.filter((id) => id !== carta.id))
    }
  }

  const lanzarDuelo = () => {
    if (jugando || seleccion.length === 0) return
    const apostadas = [...seleccion]
    const boteRival = generarBoteRival(valorApostado)
    setJugando(true)
    setResultado(null)

    timerRef.current = window.setTimeout(() => {
      if (modo === 'coinflip') {
        const gana = Math.random() < 0.5
        setResultado({ gana, boteRival })
        onResolverDuelo(apostadas, gana ? [...apostadas, ...boteRival.map((c) => c.id)] : [])
      } else {
        // Guerra de 3 rondas estilo CS Case Battle
        const rondas = Array.from({ length: 3 }, () => ({
          mia: sortearCartaSobre(SOBRES_CASINO[0]),
          rival: sortearCartaSobre(SOBRES_CASINO[0]),
        }))
        const totalMio = rondas.reduce((a, r) => a + r.mia.valorVenta, 0)
        const totalRival = rondas.reduce((a, r) => a + r.rival.valorVenta, 0)
        const gana = totalMio >= totalRival
        setResultado({ gana, boteRival, rondas, totalMio, totalRival })
        onResolverDuelo(apostadas, gana ? [...apostadas, ...boteRival.map((c) => c.id)] : [])
      }
      setSeleccion([])
      setJugando(false)
    }, 1250)
  }

  if (cartasDisponibles.length === 0) {
    return (
      <Vacio>
        Necesitas al menos una carta en tu colección para jugártela en Coinflip o Guerra de Cartas. Abre un sobre primero.
      </Vacio>
    )
  }

  return (
    <div className="grid gap-6">
      <div className="carta grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={jugando}
              onClick={() => setModo('coinflip')}
              className={`btn border ${
                modo === 'coinflip' ? 'border-oro-brillo bg-oro/20 text-oro-brillo' : 'border-linea bg-fondo text-gris'
              }`}
            >
              <Coins size={15} aria-hidden />Coinflip de Cartas (50/50)
            </button>
            <button
              type="button"
              disabled={jugando}
              onClick={() => setModo('guerra')}
              className={`btn border ${
                modo === 'guerra' ? 'border-oro-brillo bg-oro/20 text-oro-brillo' : 'border-linea bg-fondo text-gris'
              }`}
            >
              <Swords size={15} aria-hidden />Guerra de Cartas (3 rondas)
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-gris">
              Apostado: <b className="text-oro-brillo tabular-nums">{valorApostado.toLocaleString('es-ES')} MC</b> ({seleccion.length})
            </span>
            {seleccion.length > 0 && (
              <button type="button" disabled={jugando} onClick={() => setSeleccion([])} className="btn-gris btn-sm">
                Limpiar
              </button>
            )}
            <button
              type="button"
              disabled={jugando || seleccion.length === 0}
              onClick={lanzarDuelo}
              className="btn-rojo"
            >
              {jugando ? 'Resolviendo duelo…' : modo === 'coinflip' ? 'Lanzar Coinflip' : 'Iniciar Guerra'}
            </button>
          </div>
        </div>

        <p className="text-xs text-gris">
          {modo === 'coinflip'
            ? 'Pulsa sobre tus cartas para meterlas al bote. El rival iguala tu valor con cartas reales y os lo jugáis todo al 50/50.'
            : 'Guerra estilo CS2: tú y el rival abrís 3 rondas cara a cara. Quien sume más valor se lleva TODAS las cartas del bote.'}
        </p>

        {/* Resultado del duelo */}
        {resultado && !jugando && (
          <div
            className={`grid gap-4 border p-4 ${
              resultado.gana ? 'border-verde/70 bg-verde/10' : 'border-derrota/70 bg-derrota/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`font-titulo text-3xl font-bold ${resultado.gana ? 'text-verde' : 'text-derrota'}`}>
                {resultado.gana
                  ? '¡VICTORIA! Te llevas todo el bote de cartas'
                  : 'DERROTA — El rival se queda tus cartas'}
              </p>
              {resultado.rondas && (
                <span className="ficha tabular-nums">
                  Tú {resultado.totalMio} MC vs Rival {resultado.totalRival} MC
                </span>
              )}
            </div>

            {resultado.rondas && (
              <div className="grid gap-2 sm:grid-cols-3">
                {resultado.rondas.map((r, idx) => (
                  <div key={idx} className="border border-linea/60 bg-fondo/80 p-2.5 text-xs">
                    <p className="mb-1.5 font-semibold text-gris uppercase">Ronda {idx + 1}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className={RAREZAS_CARTA[r.mia.rareza].colorTexto}>
                        Tú: {r.mia.nombre} ({r.mia.valorVenta})
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className={RAREZAS_CARTA[r.rival.rareza].colorTexto}>
                        Rival: {r.rival.nombre} ({r.rival.valorVenta})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-gris">
              <span>Bote del rival:</span>
              {resultado.boteRival.map((c, i) => (
                <span
                  key={`${c.id}-${i}`}
                  className={`inline-flex items-center gap-1.5 border bg-fondo/80 px-2 py-1 ${RAREZAS_CARTA[c.rareza].colorBorde} ${RAREZAS_CARTA[c.rareza].colorTexto}`}
                >
                  <IconoCarta icono={c.icono} size={13} />
                  {c.nombre} ({c.valorVenta} MC)
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Selector de cartas del inventario */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cartasDisponibles.map((carta) => {
          const elegidas = conteoSel[carta.id] ?? 0
          return (
            <TarjetaCarta
              key={carta.id}
              carta={carta}
              cantidad={inventario[carta.id]}
              seleccionada={elegidas > 0}
              onClick={() => toggleCarta(carta)}
            />
          )
        })}
      </div>
    </div>
  )
}
