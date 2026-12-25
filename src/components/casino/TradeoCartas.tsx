import { useMemo, useState } from 'react'
import { ArrowLeftRight, Check, Flame, RefreshCw, X } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  type CartaColeccionable,
  type RarezaCarta,
} from '../../data/cartasCasino'
import {
  ejecutarContratoMejora,
  siguienteRareza,
  type OfertaTradeo,
} from '../../lib/casino'
import type { Perfil } from '../../types'
import { TarjetaCarta } from './SobreCartas'

export function TradeoCartas({
  yo,
  perfiles,
  inventario,
  miSaldo,
  ofertas,
  onGuardarOferta,
  onRefrescar,
  onContratoMejora,
  onIntercambioAceptado,
}: {
  yo: Perfil | null
  perfiles: Perfil[]
  inventario: Record<string, number>
  miSaldo: number
  ofertas: OfertaTradeo[]
  onGuardarOferta: (oferta: OfertaTradeo) => void
  onRefrescar: () => void
  onContratoMejora: (entregadas: string[], recibida: CartaColeccionable) => void
  onIntercambioAceptado: (oferta: OfertaTradeo) => void
}) {
  const [rarezaContrato, setRarezaContrato] = useState<RarezaCarta>('comun')
  const [ultimaMejora, setUltimaMejora] = useState<CartaColeccionable | null>(null)

  // Formulario de oferta P2P
  const [paraPerfilId, setParaPerfilId] = useState<string>(
    () => perfiles.find((p) => p.id !== yo?.id)?.id ?? '',
  )
  const [ofreceCartaId, setOfreceCartaId] = useState<string>('')
  const [tipoPedido, setTipoPedido] = useState<'carta' | 'monedas'>('carta')
  const [pideCartaId, setPideCartaId] = useState<string>(CARTAS_CASINO[5]?.id ?? CARTAS_CASINO[0].id)
  const [pideMonedas, setPideMonedas] = useState<number>(200)

  const misCartas = useMemo(
    () =>
      CARTAS_CASINO.filter((c) => (inventario[c.id] ?? 0) > 0).sort(
        (a, b) => ORDEN_RAREZAS.indexOf(a.rareza) - ORDEN_RAREZAS.indexOf(b.rareza),
      ),
    [inventario],
  )

  const cartasDeRareza = useMemo(() => {
    const lista: string[] = []
    for (const c of CARTAS_CASINO) {
      if (c.rareza !== rarezaContrato) continue
      const cant = inventario[c.id] ?? 0
      for (let i = 0; i < cant; i++) lista.push(c.id)
    }
    return lista
  }, [inventario, rarezaContrato])

  const destinoContrato = siguienteRareza(rarezaContrato)
  const puedeFundir = cartasDeRareza.length >= 3 && destinoContrato !== null

  const fundirTres = () => {
    if (!puedeFundir) return
    const recibida = ejecutarContratoMejora(rarezaContrato)
    if (!recibida) return
    const entregadas = cartasDeRareza.slice(0, 3)
    onContratoMejora(entregadas, recibida)
    setUltimaMejora(recibida)
  }

  const enviarOferta = () => {
    const pedidoFinal = tipoPedido === 'monedas' ? `mc:${Math.max(10, Math.floor(pideMonedas))}` : pideCartaId
    if (!yo || !paraPerfilId || !ofreceCartaId || !pedidoFinal) return
    if ((inventario[ofreceCartaId] ?? 0) <= 0) return
    const destino = perfiles.find((p) => p.id === paraPerfilId)
    if (!destino) return
    const nueva: OfertaTradeo = {
      id: `tr-${Date.now()}`,
      dePerfilId: yo.id,
      deNombre: yo.nombre,
      paraPerfilId: destino.id,
      paraNombre: destino.nombre,
      ofreceCartaId,
      pideCartaId: pedidoFinal,
      creado: new Date().toISOString(),
      estado: 'pendiente',
    }
    onGuardarOferta(nueva)
    setOfreceCartaId('')
  }

  const actualizarOferta = (id: string, estado: 'aceptada' | 'rechazada') => {
    const oferta = ofertas.find((o) => o.id === id)
    if (!oferta || oferta.estado !== 'pendiente' || !yo) return
    // Solo el destinatario puede aceptar; el remitente solo puede cancelar (rechazar)
    if (estado === 'aceptada') {
      if (oferta.paraPerfilId !== yo.id) return
      if (oferta.pideCartaId.startsWith('mc:')) {
        const precio = Number(oferta.pideCartaId.slice(3))
        if (!Number.isFinite(precio) || miSaldo < precio) return
      } else if ((inventario[oferta.pideCartaId] ?? 0) <= 0) {
        return
      }
    } else if (oferta.paraPerfilId !== yo.id && oferta.dePerfilId !== yo.id) {
      return
    }
    const actualizada: OfertaTradeo = { ...oferta, estado }
    onGuardarOferta(actualizada)
    if (estado === 'aceptada') onIntercambioAceptado(actualizada)
  }

  const nombrePedido = (id: string) => {
    if (id.startsWith('mc:')) return `${Number(id.slice(3)).toLocaleString('es-ES')} MC`
    return CARTAS_CASINO.find((c) => c.id === id)?.nombre ?? id
  }
  const nombreCarta = (id: string) => CARTAS_CASINO.find((c) => c.id === id)?.nombre ?? id

  return (
    <div className="grid gap-6">
      {/* 1. Contrato de Mejora estilo CS2 (Trade-Up) */}
      <div className="carta grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-titulo text-2xl font-bold text-oro-brillo">
              Contrato de Mejora (Trade-Up 3 → 1)
            </h3>
            <p className="text-xs text-gris">
              Funde 3 cartas de la misma rareza para forjar 1 carta garantizada de la rareza superior.
            </p>
          </div>
          <button type="button" disabled={!puedeFundir} onClick={fundirTres} className="btn-rojo">
            <Flame size={15} aria-hidden />
            Fundir 3 → {destinoContrato ? RAREZAS_CARTA[destinoContrato].nombre : 'Máx.'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['comun', 'rara', 'epica', 'legendaria', 'mitica'] as const).map((r) => {
            const total = CARTAS_CASINO.filter((c) => c.rareza === r).reduce(
              (acc, c) => acc + (inventario[c.id] ?? 0),
              0,
            )
            const activa = rarezaContrato === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRarezaContrato(r)}
                className={`btn-sm border px-3 py-1.5 text-xs font-semibold ${
                  activa ? 'border-oro-brillo bg-oro/15 text-oro-brillo' : 'border-linea/60 bg-fondo text-gris'
                }`}
              >
                {RAREZAS_CARTA[r].nombre} ({total}/3)
              </button>
            )
          })}
        </div>

        {ultimaMejora && (
          <div className="grid items-center gap-4 border border-oro/50 bg-alza/60 p-4 sm:grid-cols-[220px_1fr]">
            <TarjetaCarta carta={ultimaMejora} />
            <div>
              <p className="text-xs font-bold tracking-widest text-oro-brillo uppercase">
                ¡Contrato completado!
              </p>
              <h4 className="mt-1 font-titulo text-3xl font-bold text-hueso">{ultimaMejora.nombre}</h4>
              <p className="text-sm text-gris">{ultimaMejora.frase}</p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Intercambio entre compañeros del equipo */}
      <div className="carta grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-titulo text-2xl font-bold">Intercambio con compañeros</h3>
            <p className="text-xs text-gris">
              Envía una oferta de cambio a otro jugador de Er Melo. Las ofertas pendientes se pueden aceptar o rechazar aquí mismo.
            </p>
          </div>
          <button type="button" onClick={onRefrescar} className="btn-gris btn-sm">
            <RefreshCw size={13} aria-hidden />Actualizar ofertas
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <label className="grid gap-1 text-xs text-gris">
            Compañero
            <select
              value={paraPerfilId}
              onChange={(e) => setParaPerfilId(e.target.value)}
              className="campo"
            >
              {perfiles
                .filter((p) => p.id !== yo?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs text-gris">
            Carta que ofreces
            <select
              value={ofreceCartaId}
              onChange={(e) => setOfreceCartaId(e.target.value)}
              className="campo"
            >
              <option value="">Elige una carta tuya…</option>
              {misCartas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} (x{inventario[c.id]})
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-1 text-xs text-gris">
            <div className="flex items-center justify-between">
              <span>Qué pides a cambio</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setTipoPedido('carta')}
                  className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    tipoPedido === 'carta' ? 'bg-oro/25 text-oro-brillo' : 'text-gris hover:text-hueso'
                  }`}
                >
                  Carta
                </button>
                <button
                  type="button"
                  onClick={() => setTipoPedido('monedas')}
                  className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    tipoPedido === 'monedas' ? 'bg-oro/25 text-oro-brillo' : 'text-gris hover:text-hueso'
                  }`}
                >
                  Monedas
                </button>
              </div>
            </div>
            {tipoPedido === 'carta' ? (
              <select
                value={pideCartaId}
                onChange={(e) => setPideCartaId(e.target.value)}
                className="campo"
              >
                {CARTAS_CASINO.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({RAREZAS_CARTA[c.rareza].nombre})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="number"
                min={10}
                max={50000}
                value={pideMonedas}
                onChange={(e) => setPideMonedas(Math.max(10, Number(e.target.value)))}
                className="campo tabular-nums"
                placeholder="Cantidad en MC"
              />
            )}
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={!paraPerfilId || !ofreceCartaId || !pideCartaId}
              onClick={enviarOferta}
              className="btn-rojo w-full"
            >
              <ArrowLeftRight size={15} aria-hidden />Proponer tradeo
            </button>
          </div>
        </div>

        {ofertas.length > 0 && (
          <div className="grid gap-2 border-t border-linea/50 pt-3">
            <p className="text-xs font-semibold tracking-wider text-gris uppercase">Ofertas recientes</p>
            {ofertas.slice(0, 8).map((o) => {
              const soyDestinatario = yo?.id === o.paraPerfilId
              const soyRemitente = yo?.id === o.dePerfilId
              const esPorMonedas = o.pideCartaId.startsWith('mc:')
              const precioMc = esPorMonedas ? Number(o.pideCartaId.slice(3)) : 0
              const puedeAceptar = esPorMonedas ? miSaldo >= precioMc : (inventario[o.pideCartaId] ?? 0) > 0
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-linea/50 bg-fondo/70 px-3 py-2 text-xs"
                >
                  <span>
                    <b className="text-hueso">{o.deNombre}</b> ofrece{' '}
                    <b className="text-oro">{nombreCarta(o.ofreceCartaId)}</b> a{' '}
                    <b className="text-hueso">{o.paraNombre}</b> por{' '}
                    <b className="text-oro-brillo">{nombrePedido(o.pideCartaId)}</b>
                  </span>
                  {o.estado === 'pendiente' ? (
                    soyDestinatario ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!puedeAceptar}
                          title={
                            puedeAceptar
                              ? 'Aceptar intercambio'
                              : esPorMonedas
                                ? 'No tienes suficientes Melocoins'
                                : 'No tienes esa carta en tu colección'
                          }
                          onClick={() => actualizarOferta(o.id, 'aceptada')}
                          className="btn-verde btn-sm"
                        >
                          <Check size={13} aria-hidden />Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => actualizarOferta(o.id, 'rechazada')}
                          className="btn-gris btn-sm"
                        >
                          <X size={13} aria-hidden />Rechazar
                        </button>
                      </div>
                    ) : soyRemitente ? (
                      <div className="flex items-center gap-2">
                        <span className="text-gris">Esperando a {o.paraNombre}…</span>
                        <button
                          type="button"
                          onClick={() => actualizarOferta(o.id, 'rechazada')}
                          className="btn-gris btn-sm"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <span className="ficha text-gris">Pendiente</span>
                    )
                  ) : (
                    <span className={`ficha ${o.estado === 'aceptada' ? 'text-verde' : 'text-gris'}`}>
                      {o.estado === 'aceptada' ? 'Completado' : 'Cancelado / Rechazado'}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
