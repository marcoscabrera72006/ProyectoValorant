import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, Check, Flame, X } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  type CartaColeccionable,
  type RarezaCarta,
} from '../../data/cartasCasino'
import {
  cargarOfertasTradeo,
  ejecutarContratoMejora,
  guardarOfertasTradeo,
  siguienteRareza,
  type OfertaTradeo,
} from '../../lib/casino'
import type { Perfil } from '../../types'
import { TarjetaCarta } from './SobreCartas'

export function TradeoCartas({
  yo,
  perfiles,
  inventario,
  ofertasIniciales,
  onGuardarOferta,
  onContratoMejora,
  onIntercambioAceptado,
}: {
  yo: Perfil | null
  perfiles: Perfil[]
  inventario: Record<string, number>
  ofertasIniciales?: OfertaTradeo[] | null
  onGuardarOferta?: (oferta: OfertaTradeo) => void
  onContratoMejora: (entregadas: string[], recibida: CartaColeccionable) => void
  onIntercambioAceptado: (oferta: OfertaTradeo) => void
}) {
  const [rarezaContrato, setRarezaContrato] = useState<RarezaCarta>('comun')
  const [ultimaMejora, setUltimaMejora] = useState<CartaColeccionable | null>(null)
  const [ofertas, setOfertas] = useState<OfertaTradeo[]>(() => cargarOfertasTradeo())

  useEffect(() => {
    if (ofertasIniciales) setOfertas(ofertasIniciales)
  }, [ofertasIniciales])

  // Formulario de oferta P2P
  const [paraPerfilId, setParaPerfilId] = useState<string>(
    () => perfiles.find((p) => p.id !== yo?.id)?.id ?? '',
  )
  const [ofreceCartaId, setOfreceCartaId] = useState<string>('')
  const [pideCartaId, setPideCartaId] = useState<string>(CARTAS_CASINO[5]?.id ?? CARTAS_CASINO[0].id)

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
    if (!yo || !paraPerfilId || !ofreceCartaId || !pideCartaId) return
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
      pideCartaId,
      creado: new Date().toISOString(),
      estado: 'pendiente',
    }
    const siguientes = [nueva, ...ofertas]
    setOfertas(siguientes)
    guardarOfertasTradeo(siguientes)
    onGuardarOferta?.(nueva)
  }

  const actualizarOferta = (id: string, estado: 'aceptada' | 'rechazada') => {
    const oferta = ofertas.find((o) => o.id === id)
    if (!oferta || oferta.estado !== 'pendiente' || !yo) return
    // Solo el destinatario puede aceptar; el remitente solo puede cancelar (rechazar)
    if (estado === 'aceptada') {
      if (oferta.paraPerfilId !== yo.id) return
      if ((inventario[oferta.pideCartaId] ?? 0) <= 0) return
    } else if (oferta.paraPerfilId !== yo.id && oferta.dePerfilId !== yo.id) {
      return
    }
    const actualizada: OfertaTradeo = { ...oferta, estado }
    const siguientes = ofertas.map((o) => (o.id === id ? actualizada : o))
    setOfertas(siguientes)
    guardarOfertasTradeo(siguientes)
    onGuardarOferta?.(actualizada)
    if (estado === 'aceptada') onIntercambioAceptado(actualizada)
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
        <div>
          <h3 className="font-titulo text-2xl font-bold">Intercambio con compañeros</h3>
          <p className="text-xs text-gris">
            Envía una oferta de cambio a otro jugador de Er Melo. Las ofertas pendientes se pueden aceptar o rechazar aquí mismo.
          </p>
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

          <label className="grid gap-1 text-xs text-gris">
            Carta que pides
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
          </label>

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
              const tengoCartaPedida = (inventario[o.pideCartaId] ?? 0) > 0
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-linea/50 bg-fondo/70 px-3 py-2 text-xs"
                >
                  <span>
                    <b className="text-hueso">{o.deNombre}</b> ofrece{' '}
                    <b className="text-oro">{nombreCarta(o.ofreceCartaId)}</b> a{' '}
                    <b className="text-hueso">{o.paraNombre}</b> por{' '}
                    <b className="text-oro">{nombreCarta(o.pideCartaId)}</b>
                  </span>
                  {o.estado === 'pendiente' ? (
                    soyDestinatario ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!tengoCartaPedida}
                          title={tengoCartaPedida ? 'Aceptar intercambio' : 'No tienes esa carta en tu colección'}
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
