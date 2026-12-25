import { useMemo, useState } from 'react'
import { Search, Sparkles, Users } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  type CartaColeccionable,
  type ColeccionSobreId,
  type RarezaCarta,
} from '../../data/cartasCasino'
import { cargarEstadoCasino, type EstadoCasinoJugador } from '../../lib/casino'
import type { Perfil } from '../../types'
import { Vacio } from '../ui'
import { TarjetaCarta } from './SobreCartas'

type FiltroColeccion = 'todas' | 'reliquias' | ColeccionSobreId

const GRUPOS_COLECCION: { id: Exclude<FiltroColeccion, 'todas'>; titulo: string }[] = [
  { id: 'reliquias', titulo: 'Reliquias ★ (3 únicas)' },
  { id: 'agentes', titulo: 'Colección Agentes' },
  { id: 'mapas', titulo: 'Colección Mapas' },
  { id: 'vct', titulo: 'Colección Tarjetas VCT' },
]

function perteneceAGrupo(c: CartaColeccionable, grupo: Exclude<FiltroColeccion, 'todas'>): boolean {
  if (grupo === 'reliquias') return c.rareza === 'reliquia'
  return c.coleccion === grupo
}

export function ColeccionCartas({
  yo,
  perfiles,
  miInventario,
  miDestacadaId,
  estadosEquipo,
  onIrSobres,
  onDestacar,
  onVender,
}: {
  yo: Perfil | null
  perfiles: Perfil[]
  miInventario: Record<string, number>
  miDestacadaId: string | null
  estadosEquipo: Record<string, EstadoCasinoJugador>
  onIrSobres: () => void
  onDestacar: (cartaId: string) => void
  onVender: (carta: CartaColeccionable) => void
}) {
  const [perfilVistoId, setPerfilVistoId] = useState<string>(yo?.id ?? '')
  const [busqueda, setBusqueda] = useState('')
  const [filtroCol, setFiltroCol] = useState<FiltroColeccion>('todas')
  const [filtroRareza, setFiltroRareza] = useState<RarezaCarta | 'todas'>('todas')
  const [verFaltantes, setVerFaltantes] = useState(false)

  const esMio = !perfilVistoId || perfilVistoId === yo?.id
  const perfilVisto = perfiles.find((p) => p.id === perfilVistoId) ?? yo

  const { inventario, destacadaId } = useMemo(() => {
    if (esMio) return { inventario: miInventario, destacadaId: miDestacadaId }
    const est = estadosEquipo[perfilVistoId] ?? cargarEstadoCasino(perfilVistoId)
    return { inventario: est.cartas, destacadaId: est.cartaDestacadaId }
  }, [esMio, miInventario, miDestacadaId, estadosEquipo, perfilVistoId])

  const totalUnicas = useMemo(
    () => CARTAS_CASINO.filter((c) => (inventario[c.id] ?? 0) > 0).length,
    [inventario],
  )

  const valorTotal = useMemo(
    () => CARTAS_CASINO.reduce((acc, c) => acc + c.valorVenta * (inventario[c.id] ?? 0), 0),
    [inventario],
  )

  const q = busqueda.trim().toLowerCase()

  const gruposVisibles = useMemo(() => {
    const grupos =
      filtroCol === 'todas'
        ? GRUPOS_COLECCION
        : GRUPOS_COLECCION.filter((g) => g.id === filtroCol)

    return grupos
      .map((g) => {
        const todasGrupo = CARTAS_CASINO.filter((c) => perteneceAGrupo(c, g.id))
        const tenidasGrupo = todasGrupo.filter((c) => (inventario[c.id] ?? 0) > 0).length
        const filtradas = todasGrupo
          .filter((c) => {
            const tiene = (inventario[c.id] ?? 0) > 0
            if (!verFaltantes && !tiene) return false
            if (filtroRareza !== 'todas' && c.rareza !== filtroRareza) return false
            if (q && !c.nombre.toLowerCase().includes(q) && !c.subtitulo.toLowerCase().includes(q)) {
              return false
            }
            return true
          })
          .sort((a, b) => ORDEN_RAREZAS.indexOf(a.rareza) - ORDEN_RAREZAS.indexOf(b.rareza))

        return {
          ...g,
          totalGrupo: todasGrupo.length,
          tenidasGrupo,
          cartas: filtradas,
        }
      })
      .filter((g) => g.cartas.length > 0)
  }, [filtroCol, filtroRareza, inventario, q, verFaltantes])

  return (
    <div className="grid gap-5">
      {/* Barra de jugador + buscador + filtros */}
      <div className="carta grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Users size={16} className="text-oro" aria-hidden />
            <span className="text-xs font-semibold tracking-wider text-gris uppercase">Inventario de:</span>
            <select
              value={esMio ? yo?.id ?? '' : perfilVistoId}
              onChange={(e) => setPerfilVistoId(e.target.value)}
              className="campo w-auto min-w-44 py-1.5 text-sm"
              aria-label="Seleccionar inventario de jugador"
            >
              {yo && <option value={yo.id}>{yo.nombre} (Mi colección)</option>}
              {perfiles
                .filter((p) => p.id !== yo?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-gris">
            <span>
              Cartas: <b className="text-hueso tabular-nums">{totalUnicas}/{CARTAS_CASINO.length}</b>
            </span>
            <span>
              Valor: <b className="text-oro-brillo tabular-nums">{valorTotal.toLocaleString('es-ES')} MC</b>
            </span>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gris" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar carta (ej. Jett, Ascent, Heretics…)"
              className="campo pl-9 text-sm"
            />
          </div>

          <select
            value={filtroCol}
            onChange={(e) => setFiltroCol(e.target.value as FiltroColeccion)}
            className="campo w-auto text-sm"
            aria-label="Filtrar por colección"
          >
            <option value="todas">Todas las colecciones</option>
            <option value="reliquias">Reliquias ★</option>
            <option value="agentes">Agentes</option>
            <option value="mapas">Mapas</option>
            <option value="vct">Tarjetas VCT</option>
          </select>

          <select
            value={filtroRareza}
            onChange={(e) => setFiltroRareza(e.target.value as RarezaCarta | 'todas')}
            className="campo w-auto text-sm"
            aria-label="Filtrar por rareza"
          >
            <option value="todas">Todas las rarezas</option>
            {ORDEN_RAREZAS.map((r) => (
              <option key={r} value={r}>
                {RAREZAS_CARTA[r].nombre}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-2 border border-linea/60 bg-fondo/70 px-3 py-2 text-xs text-hueso select-none">
            <input
              type="checkbox"
              checked={verFaltantes}
              onChange={(e) => setVerFaltantes(e.target.checked)}
              className="accent-oro"
            />
            Ver faltantes
          </label>
        </div>
      </div>

      {/* Listado agrupado por colecciones */}
      {totalUnicas === 0 && !verFaltantes ? (
        <Vacio
          accion={
            esMio ? (
              <button type="button" onClick={onIrSobres} className="btn-rojo">
                <Sparkles size={15} aria-hidden />Abrir mi primer sobre
              </button>
            ) : undefined
          }
        >
          {esMio
            ? 'Todavía no tienes cartas en tu colección. Abre sobres para empezar a coleccionar.'
            : `${perfilVisto?.nombre ?? 'Este jugador'} todavía no tiene cartas registradas en este navegador.`}
        </Vacio>
      ) : gruposVisibles.length === 0 ? (
        <Vacio>No hay cartas que coincidan con esos filtros.</Vacio>
      ) : (
        <div className="grid gap-6">
          {gruposVisibles.map((g) => (
            <section key={g.id} className="grid gap-3">
              <div className="flex items-baseline justify-between border-b border-linea/50 pb-1.5">
                <h3 className="font-titulo text-2xl font-bold text-hueso">{g.titulo}</h3>
                <span className="text-xs font-semibold text-oro tabular-nums">
                  {g.tenidasGrupo} / {g.totalGrupo}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {g.cartas.map((carta) => {
                  const cant = inventario[carta.id] ?? 0
                  return (
                    <div key={carta.id} className={cant === 0 ? 'opacity-35 grayscale' : ''}>
                      <TarjetaCarta
                        carta={carta}
                        cantidad={cant > 0 ? cant : undefined}
                        destacada={destacadaId === carta.id}
                        onDestacar={esMio && cant > 0 ? () => onDestacar(carta.id) : undefined}
                        onVender={esMio && cant > 0 ? () => onVender(carta) : undefined}
                      />
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
