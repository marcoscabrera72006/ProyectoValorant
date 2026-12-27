import { useEffect, useMemo, useRef, useState } from 'react'
import { Bot, Coins, Crown, Eye, Plus, Shield, ShieldCheck, Swords, Trash2, Trophy, Users, X } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  type CartaColeccionable,
} from '../../data/cartasCasino'
import {
  calcularValorCartas,
  rangoValorDuelo,
  type SalaPvpCasino,
  type TipoSalaPvp,
} from '../../lib/casino'
import { sonidoCrash, sonidoMoneda, sonidoTick, sonidoVictoria } from '../../lib/sonidoCasino'
import { Logo } from '../Logo'
import { Vacio } from '../ui'
import { IconoCarta, TarjetaCarta } from './SobreCartas'

type ModoDuelo = 'coinflip' | 'guerra'

function cartasDeIds(ids: readonly string[]): CartaColeccionable[] {
  return ids
    .map((id) => CARTAS_CASINO.find((c) => c.id === id))
    .filter((c): c is CartaColeccionable => Boolean(c))
}

function ChipsCartas({
  cartas,
  onQuitar,
}: {
  cartas: CartaColeccionable[]
  onQuitar?: (index: number) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {cartas.map((c, idx) => (
        <span
          key={`${c.id}-${idx}`}
          className={`inline-flex items-center gap-1.5 border bg-fondo/90 px-2 py-1 text-xs font-medium ${RAREZAS_CARTA[c.rareza].colorBorde} ${RAREZAS_CARTA[c.rareza].colorTexto}`}
        >
          <IconoCarta icono={c.icono} size={12} />
          <span className="max-w-[110px] truncate">{c.nombre}</span>
          <span className="text-[10px] text-gris tabular-nums">{c.valorVenta}</span>
          {onQuitar && (
            <button
              type="button"
              onClick={() => onQuitar(idx)}
              className="ml-0.5 text-gris hover:text-hueso"
              aria-label={`Quitar ${c.nombre}`}
            >
              <X size={11} />
            </button>
          )}
        </span>
      ))}
    </div>
  )
}

export function DueloCartas({
  yoId,
  inventario,
  salas,
  onCrearSalaDuelo,
  onUnirseSalaDuelo,
  onLlamarBotDuelo,
  onCancelarSalaDuelo,
  onDueloRapidoBot,
}: {
  yoId: string
  inventario: Record<string, number>
  salas: SalaPvpCasino[]
  onCrearSalaDuelo: (modo: ModoDuelo, cartasIds: string[]) => Promise<void>
  onUnirseSalaDuelo: (sala: SalaPvpCasino, cartasIds: string[]) => Promise<SalaPvpCasino | null>
  onLlamarBotDuelo: (sala: SalaPvpCasino) => Promise<SalaPvpCasino | null>
  onCancelarSalaDuelo: (sala: SalaPvpCasino) => Promise<void>
  onDueloRapidoBot: (modo: ModoDuelo, cartasIds: string[]) => SalaPvpCasino | null
}) {
  const [modo, setModo] = useState<ModoDuelo>('coinflip')
  const [seleccion, setSeleccion] = useState<string[]>([])
  const [uniendoseA, setUniendoseA] = useState<SalaPvpCasino | null>(null)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [salaVista, setSalaVista] = useState<SalaPvpCasino | null>(null)
  const [jugando, setJugando] = useState(false)
  const [mostrarRes, setMostrarRes] = useState(false)
  const animadasRef = useRef<Set<string>>(new Set())
  const prevResueltasRef = useRef<Set<string> | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const salasDuelo = useMemo(
    () =>
      salas.filter(
        (s) => (s.tipo === 'duelo_coinflip' || s.tipo === 'duelo_guerra') && s.estado !== 'cancelada',
      ),
    [salas],
  )
  const salasAbiertas = useMemo(() => salasDuelo.filter((s) => s.estado === 'abierta'), [salasDuelo])
  const historialDuelos = useMemo(
    () => salasDuelo.filter((s) => s.estado === 'resuelta').slice(0, 10),
    [salasDuelo],
  )

  const reproducirDuelo = (sala: SalaPvpCasino) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    animadasRef.current.add(sala.id)
    setSalaVista(sala)
    setMostrarRes(false)
    setJugando(true)
    sonidoMoneda()

    timerRef.current = window.setTimeout(() => {
      setJugando(false)
      setMostrarRes(true)
      const participo = sala.creadorId === yoId || sala.rivalId === yoId
      if (participo) {
        if (sala.ganadorId === yoId) sonidoVictoria()
        else sonidoCrash()
      } else {
        sonidoTick()
      }
    }, 1600)
  }

  // Reproduce automáticamente cuando otro jugador se une a una sala tuya en directo
  useEffect(() => {
    const resueltasIds = new Set(historialDuelos.map((s) => s.id))
    if (prevResueltasRef.current === null) {
      prevResueltasRef.current = resueltasIds
      return
    }
    const nueva = historialDuelos.find(
      (s) =>
        !prevResueltasRef.current!.has(s.id) &&
        !animadasRef.current.has(s.id) &&
        (s.creadorId === yoId || s.rivalId === yoId),
    )
    prevResueltasRef.current = resueltasIds
    if (nueva) reproducirDuelo(nueva)
  }, [historialDuelos, yoId])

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

  const cartasSeleccionadas = useMemo(() => cartasDeIds(seleccion), [seleccion])
  const valorApostado = useMemo(() => calcularValorCartas(seleccion), [seleccion])

  const rangoRequerido = useMemo(() => {
    if (!uniendoseA) return null
    return rangoValorDuelo(calcularValorCartas(uniendoseA.creadorCartas))
  }, [uniendoseA])

  const cumpleRangoUnion =
    !uniendoseA ||
    (seleccion.length > 0 &&
      rangoRequerido !== null &&
      valorApostado >= rangoRequerido.min &&
      valorApostado <= rangoRequerido.max)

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

  const crearSala = async () => {
    if (jugando || ocupadoId !== null || seleccion.length === 0) return
    setOcupadoId('crear')
    try {
      await onCrearSalaDuelo(modo, [...seleccion])
      setSeleccion([])
      sonidoTick()
    } finally {
      setOcupadoId(null)
    }
  }

  const lanzarVsBot = () => {
    if (jugando || ocupadoId !== null || seleccion.length === 0) return
    const res = onDueloRapidoBot(modo, [...seleccion])
    setSeleccion([])
    if (res) reproducirDuelo(res)
  }

  const confirmarUnion = async () => {
    if (!uniendoseA || !cumpleRangoUnion || ocupadoId !== null) return
    setOcupadoId(uniendoseA.id)
    try {
      const resuelta = await onUnirseSalaDuelo(uniendoseA, [...seleccion])
      setSeleccion([])
      setUniendoseA(null)
      if (resuelta) reproducirDuelo(resuelta)
    } finally {
      setOcupadoId(null)
    }
  }

  const llamarBot = async (sala: SalaPvpCasino) => {
    if (ocupadoId !== null) return
    setOcupadoId(sala.id)
    try {
      const resuelta = await onLlamarBotDuelo(sala)
      if (resuelta) reproducirDuelo(resuelta)
    } finally {
      setOcupadoId(null)
    }
  }

  const cancelarSala = async (sala: SalaPvpCasino) => {
    if (ocupadoId !== null) return
    setOcupadoId(sala.id)
    try {
      await onCancelarSalaDuelo(sala)
      sonidoTick()
    } finally {
      setOcupadoId(null)
    }
  }

  const tipoLabel = (t: TipoSalaPvp) => (t === 'duelo_guerra' ? 'Guerra 3 Rondas' : 'Coinflip 50/50')

  // Datos para la Arena VS
  const mostrandoSala = Boolean(salaVista && (jugando || mostrarRes))
  const cartasIzq = mostrandoSala
    ? cartasDeIds(salaVista!.creadorCartas)
    : uniendoseA
      ? cartasDeIds(uniendoseA.creadorCartas)
      : cartasSeleccionadas
  const cartasDer = mostrandoSala
    ? cartasDeIds(salaVista!.rivalCartas)
    : uniendoseA
      ? cartasSeleccionadas
      : []
  const valorIzq = cartasIzq.reduce((a, c) => a + c.valorVenta, 0)
  const valorDer = cartasDer.reduce((a, c) => a + c.valorVenta, 0)
  const ganoIzq = mostrandoSala && mostrarRes && salaVista?.ganadorId === salaVista?.creadorId
  const ganoDer = mostrandoSala && mostrarRes && salaVista?.ganadorId !== salaVista?.creadorId
  const modoVista: ModoDuelo = mostrandoSala
    ? salaVista?.tipo === 'duelo_guerra'
      ? 'guerra'
      : 'coinflip'
    : uniendoseA
      ? uniendoseA.tipo === 'duelo_guerra'
        ? 'guerra'
        : 'coinflip'
      : modo

  return (
    <div className="grid gap-5">
      {/* Salas de duelo en directo entre miembros del equipo */}
      <div className="carta grid gap-3 border-oro/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-titulo text-2xl font-bold text-hueso">
            <Users size={18} className="text-oro-brillo" aria-hidden />
            Duelos en directo del equipo ({salasAbiertas.length})
          </h3>
          <span className="text-xs text-gris">Retos de cartas sincronizados en tiempo real</span>
        </div>

        {salasAbiertas.length === 0 ? (
          <p className="border border-dashed border-oro/25 bg-fondo/50 p-4 text-center text-xs text-gris">
            No hay duelos de cartas abiertos. Elige tus cartas abajo y pulsa <b>Crear Sala PVP</b> para retar a alguien del equipo.
          </p>
        ) : (
          <div className="grid gap-2.5">
            {salasAbiertas.map((sala) => {
              const esMia = sala.creadorId === yoId
              const cs = cartasDeIds(sala.creadorCartas)
              const val = calcularValorCartas(sala.creadorCartas)
              const rango = rangoValorDuelo(val)
              const seleccionado = uniendoseA?.id === sala.id
              const ocupado = ocupadoId === sala.id
              return (
                <div
                  key={sala.id}
                  className={`flex flex-wrap items-center justify-between gap-3 border p-3.5 transition-colors ${
                    seleccionado
                      ? 'border-oro-brillo bg-oro/10'
                      : 'border-oro/30 bg-fondo/80 hover:border-oro/55'
                  }`}
                >
                  <div className="grid gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-hueso">{sala.creadorNombre}</span>
                      <span className="border border-oro/35 bg-oro/10 px-2 py-0.5 text-[10px] font-bold text-oro-brillo uppercase">
                        {tipoLabel(sala.tipo)}
                      </span>
                      <span className="text-xs text-gris tabular-nums">
                        Bote: <b className="text-oro-brillo">{val.toLocaleString('es-ES')} MC</b> · Rango rival:{' '}
                        {rango.min.toLocaleString('es-ES')}–{rango.max.toLocaleString('es-ES')} MC
                      </span>
                    </div>
                    <ChipsCartas cartas={cs} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {esMia ? (
                      <>
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => void llamarBot(sala)}
                          className="btn-gris btn-sm border border-oro/40 font-bold text-oro-brillo"
                        >
                          <Bot size={13} aria-hidden />
                          Llamar Bot
                        </button>
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => void cancelarSala(sala)}
                          className="btn-gris btn-sm text-derrota hover:border-derrota/50"
                          title="Cancelar y recuperar tus cartas"
                        >
                          <Trash2 size={13} aria-hidden />
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => {
                          setUniendoseA(seleccionado ? null : sala)
                          setSeleccion([])
                          setSalaVista(null)
                          setMostrarRes(false)
                        }}
                        className={seleccionado ? 'btn-gris btn-sm font-bold' : 'btn-rojo btn-sm font-bold'}
                      >
                        <Swords size={13} aria-hidden />
                        {seleccionado ? 'Cancelar unión' : 'Unirse al duelo'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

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
          {uniendoseA ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="border border-oro-brillo bg-oro/20 px-2.5 py-1 font-bold text-oro-brillo uppercase">
                Respondiendo a {uniendoseA.creadorNombre}
              </span>
              {rangoRequerido && (
                <span className="text-gris tabular-nums">
                  Elige cartas entre{' '}
                  <b className="text-hueso">{rangoRequerido.min.toLocaleString('es-ES')}</b> y{' '}
                  <b className="text-hueso">{rangoRequerido.max.toLocaleString('es-ES')} MC</b>
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={jugando}
                onClick={() => {
                  setModo('coinflip')
                  setMostrarRes(false)
                }}
                className={`btn border transition-colors ${
                  modo === 'coinflip'
                    ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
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
                  setMostrarRes(false)
                }}
                className={`btn border transition-colors ${
                  modo === 'guerra'
                    ? 'border-oro-brillo bg-oro/20 text-oro-brillo'
                    : 'border-linea/60 bg-fondo/70 text-gris hover:border-oro/40 hover:text-hueso'
                }`}
              >
                <Swords size={15} aria-hidden />
                Guerra (3 Rondas)
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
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
            {uniendoseA ? (
              <button
                type="button"
                disabled={!cumpleRangoUnion || ocupadoId !== null}
                onClick={() => void confirmarUnion()}
                className="btn-rojo px-5 font-bold"
              >
                <Swords size={15} aria-hidden />
                {ocupadoId === uniendoseA.id ? 'Entrando…' : 'Confirmar y duelar'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={jugando || ocupadoId !== null || seleccion.length === 0}
                  onClick={() => void crearSala()}
                  className="btn-rojo px-4 font-bold"
                >
                  <Plus size={15} aria-hidden />
                  {ocupadoId === 'crear' ? 'Publicando…' : 'Crear Sala PVP'}
                </button>
                <button
                  type="button"
                  disabled={jugando || ocupadoId !== null || seleccion.length === 0}
                  onClick={lanzarVsBot}
                  className="btn-gris border border-oro/40 px-4 font-bold text-oro-brillo hover:bg-oro/15"
                >
                  <Bot size={15} aria-hidden />
                  Duelo vs Bot
                </button>
              </>
            )}
          </div>
        </div>

        {/* Escenario VS */}
        <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_160px_1fr]">
          {/* Lado Izquierdo */}
          <div
            className={`flex flex-col justify-between border p-4 transition-colors ${
              ganoIzq
                ? 'border-verde/70 bg-verde/10'
                : ganoDer
                  ? 'border-derrota/40 bg-fondo/60 opacity-75'
                  : 'border-oro/30 bg-fondo/65'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-oro-brillo">
                <Crown size={14} aria-hidden />
                {mostrandoSala
                  ? salaVista!.creadorNombre
                  : uniendoseA
                    ? uniendoseA.creadorNombre
                    : 'Tu bote'}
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
              <ChipsCartas
                cartas={cartasIzq}
                onQuitar={!mostrandoSala && !uniendoseA && !jugando ? quitarUna : undefined}
              />
            )}
          </div>

          {/* Centro VS */}
          <div className="flex flex-col items-center justify-center gap-2 py-2">
            <div
              className={`relative flex size-24 items-center justify-center rounded-full border-2 transition-colors ${
                jugando
                  ? 'border-oro-brillo bg-gradient-to-b from-oro/30 to-fondo'
                  : mostrandoSala && mostrarRes
                    ? salaVista?.ganadorId === yoId
                      ? 'border-verde bg-verde/15'
                      : 'border-oro/70 bg-oro/10'
                    : 'border-oro/50 bg-fondo/90'
              }`}
            >
              {jugando ? (
                modoVista === 'coinflip' ? (
                  <div className="flex size-16 animate-spin items-center justify-center rounded-full border-2 border-oro-brillo bg-oro/20">
                    <Logo alto={34} />
                  </div>
                ) : (
                  <Swords size={38} className="animate-pulse text-oro-brillo" aria-hidden />
                )
              ) : mostrandoSala && mostrarRes ? (
                <Trophy size={38} className="text-verde" aria-hidden />
              ) : (
                <span className="font-titulo text-4xl font-bold tracking-wider text-oro-brillo">VS</span>
              )}
            </div>
            <span className="text-[11px] font-bold text-gris">
              {jugando
                ? modoVista === 'coinflip'
                  ? 'Girando moneda…'
                  : 'Combatiendo…'
                : modoVista === 'coinflip'
                  ? '50% · 50%'
                  : '3 Rondas'}
            </span>
          </div>

          {/* Lado Derecho */}
          <div
            className={`flex flex-col justify-between border p-4 transition-colors ${
              ganoDer
                ? 'border-verde/70 bg-verde/10'
                : ganoIzq
                  ? 'border-linea/50 bg-fondo/60 opacity-75'
                  : 'border-linea/60 bg-fondo/65'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-gris">
                <Shield size={14} aria-hidden />
                {mostrandoSala
                  ? salaVista!.rivalNombre ?? 'Rival'
                  : uniendoseA
                    ? 'Tu respuesta'
                    : 'Bote del rival'}
              </span>
              <span className="font-titulo text-2xl font-bold text-hueso tabular-nums">
                {cartasDer.length > 0
                  ? `${valorDer.toLocaleString('es-ES')} MC`
                  : valorIzq > 0
                    ? `≈ ${valorIzq.toLocaleString('es-ES')} MC`
                    : '0 MC'}
              </span>
            </div>

            {cartasDer.length === 0 ? (
              <div className="flex min-h-20 items-center justify-center border border-dashed border-linea/50 bg-fondo/40 px-3 text-center text-xs text-gris">
                {uniendoseA
                  ? 'Elige tus cartas de abajo dentro del rango'
                  : 'Esperando rival del equipo o bot…'}
              </div>
            ) : (
              <ChipsCartas
                cartas={cartasDer}
                onQuitar={uniendoseA && !jugando ? quitarUna : undefined}
              />
            )}
          </div>
        </div>

        {/* Banner de resultado + Rondas de Guerra */}
        {mostrandoSala && mostrarRes && salaVista && (
          <div className="mt-5 grid gap-4 border border-verde/50 bg-verde/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-titulo text-3xl font-bold tracking-wide text-verde">
                GANA {salaVista.ganadorId === salaVista.creadorId ? salaVista.creadorNombre : salaVista.rivalNombre} · Bote{' '}
                {(valorIzq + valorDer).toLocaleString('es-ES')} MC
              </p>
              {salaVista.resultado?.hash && (
                <span className="inline-flex items-center gap-1 border border-linea/70 bg-fondo/80 px-2 py-0.5 font-mono text-[10px] text-gris">
                  <ShieldCheck size={11} className="text-verde" aria-hidden />
                  Hash: {salaVista.resultado.hash}
                </span>
              )}
            </div>

            {salaVista.resultado?.rondas && (
              <div className="grid gap-3 sm:grid-cols-3">
                {salaVista.resultado.rondas.map((r, idx) => {
                  const cMia = CARTAS_CASINO.find((x) => x.id === r.creadorCartaId)
                  const cRiv = CARTAS_CASINO.find((x) => x.id === r.rivalCartaId)
                  if (!cMia || !cRiv) return null
                  const ganoC = cMia.valorVenta >= cRiv.valorVenta
                  return (
                    <div key={idx} className="grid gap-2 border border-oro/25 bg-fondo/85 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-gris">Ronda {idx + 1}</span>
                        <span className="text-oro-brillo">
                          {ganoC ? salaVista.creadorNombre : salaVista.rivalNombre}
                        </span>
                      </div>
                      <div
                        className={`flex items-center justify-between gap-2 border px-2.5 py-2 text-xs ${
                          ganoC ? 'border-verde/50 bg-verde/10' : 'border-linea/50 bg-alza/40'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <IconoCarta icono={cMia.icono} size={13} />
                          <span className={`truncate font-semibold ${RAREZAS_CARTA[cMia.rareza].colorTexto}`}>
                            {cMia.nombre}
                          </span>
                        </div>
                        <span className="shrink-0 font-bold text-oro-brillo tabular-nums">{cMia.valorVenta}</span>
                      </div>
                      <div
                        className={`flex items-center justify-between gap-2 border px-2.5 py-2 text-xs ${
                          !ganoC ? 'border-verde/50 bg-verde/10' : 'border-linea/50 bg-alza/40'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <IconoCarta icono={cRiv.icono} size={13} />
                          <span className={`truncate font-semibold ${RAREZAS_CARTA[cRiv.rareza].colorTexto}`}>
                            {cRiv.nombre}
                          </span>
                        </div>
                        <span className="shrink-0 font-bold text-hueso tabular-nums">{cRiv.valorVenta}</span>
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
      {cartasDisponibles.length === 0 ? (
        <Vacio>
          Necesitas al menos una carta en tu colección para crear o unirte a un duelo. Abre un sobre primero.
        </Vacio>
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-titulo text-2xl font-bold text-hueso">
              {uniendoseA ? 'Elige tus cartas para igualar el duelo' : 'Elige tus cartas para el bote'}
            </h3>
            <span className="text-xs text-gris">
              Pulsa varias veces para copias repetidas · {cartasDisponibles.length} distintas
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
                    <span className="pointer-events-none absolute -top-2 -right-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-full border border-oro-brillo bg-fondo px-1.5 text-xs font-extrabold text-oro-brillo tabular-nums">
                      {elegidas}×
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Historial de duelos del equipo */}
      {historialDuelos.length > 0 && (
        <div className="carta grid gap-2.5">
          <h3 className="font-titulo text-xl font-bold text-hueso">Últimos duelos del equipo</h3>
          <div className="grid gap-1.5">
            {historialDuelos.slice(0, 6).map((sala) => {
              const boteTotal =
                calcularValorCartas(sala.creadorCartas) + calcularValorCartas(sala.rivalCartas)
              const ganoC = sala.ganadorId === sala.creadorId
              return (
                <div
                  key={sala.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-linea/50 bg-fondo/60 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-oro/30 bg-oro/8 px-1.5 py-0.5 text-[10px] font-bold text-oro-brillo">
                      {sala.tipo === 'duelo_guerra' ? 'Guerra' : 'Coinflip'}
                    </span>
                    <span className={ganoC ? 'font-bold text-verde' : 'text-gris'}>{sala.creadorNombre}</span>
                    <span className="text-[10px] text-gris">vs</span>
                    <span className={!ganoC ? 'font-bold text-verde' : 'text-gris'}>{sala.rivalNombre}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-oro-brillo tabular-nums">
                      {boteTotal.toLocaleString('es-ES')} MC
                    </span>
                    <button
                      type="button"
                      onClick={() => reproducirDuelo(sala)}
                      className="btn-gris btn-sm py-1 text-[11px]"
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
