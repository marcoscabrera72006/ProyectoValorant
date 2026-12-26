import { useMemo, useRef, useState } from 'react'
import {
  Contrast,
  Search,
  Sparkles,
  Star,
  Type,
  X,
} from 'lucide-react'
import {
  CATALOGO_SALAS_CASINO,
  type CategoriaSala,
  type IdSalaCasino,
  type InfoSalaCasino,
} from './LobbyCasino'

export interface PreferenciasA11yCasino {
  textoGrande: boolean
  altoContraste: boolean
  sinMovimiento: boolean
}

const CLAVE_A11Y = 'melo_casino_a11y_v1'
const CLAVE_FAVS = 'melo_casino_favoritos_v1'

export function cargarPreferenciasA11y(): PreferenciasA11yCasino {
  try {
    const raw = localStorage.getItem(CLAVE_A11Y)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PreferenciasA11yCasino>
      return {
        textoGrande: Boolean(parsed.textoGrande),
        altoContraste: Boolean(parsed.altoContraste),
        sinMovimiento: Boolean(parsed.sinMovimiento),
      }
    }
  } catch {
    // Si localStorage no está disponible, se usan valores por defecto
  }
  const prefiereReducido =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return { textoGrande: false, altoContraste: false, sinMovimiento: prefiereReducido }
}

export function guardarPreferenciasA11y(prefs: PreferenciasA11yCasino): void {
  try {
    localStorage.setItem(CLAVE_A11Y, JSON.stringify(prefs))
  } catch {
    // Ignorar error de cuota en navegación privada
  }
}

export function cargarFavoritosCasino(): Exclude<IdSalaCasino, 'lobby'>[] {
  try {
    const raw = localStorage.getItem(CLAVE_FAVS)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const validos = new Set(CATALOGO_SALAS_CASINO.map((s) => s.id))
    return parsed.filter((id): id is Exclude<IdSalaCasino, 'lobby'> => typeof id === 'string' && validos.has(id as Exclude<IdSalaCasino, 'lobby'>))
  } catch {
    return []
  }
}

export function guardarFavoritosCasino(favs: Exclude<IdSalaCasino, 'lobby'>[]): void {
  try {
    localStorage.setItem(CLAVE_FAVS, JSON.stringify(favs))
  } catch {
    // Ignorar error de cuota en navegación privada
  }
}

const GRUPOS: { id: CategoriaSala; titulo: string }[] = [
  { id: 'juegos', titulo: 'Salas de Juego' },
  { id: 'cartas', titulo: 'Cartas y Mercado' },
  { id: 'club', titulo: 'Banca y Club' },
]

function etiquetaCortaSala(sala: InfoSalaCasino): string {
  switch (sala.id) {
    case 'slots': return 'Slots 5×3'
    case 'blackjack': return 'Blackjack'
    case 'ruleta': return 'Ruleta'
    case 'minas': return 'Minas 5×5'
    case 'plinko': return 'Plinko'
    case 'torre': return 'Torre'
    case 'dados': return 'Dados'
    case 'hilo': return 'Hi-Lo'
    case 'crash': return 'Crash'
    case 'coinflip': return 'Coinflip'
    case 'sobres': return 'Sobres'
    case 'coleccion': return 'Colección'
    case 'duelo': return 'Duelo Cartas'
    case 'tradeo': return 'Forja y Tradeo'
    case 'ganar': return 'Ganar MC'
    case 'ranking': return 'Ranking VIP'
  }
}

export function NavegadorSalasCasino({
  tab,
  onCambiarSala,
  favoritos,
  recompensasPendientes,
  tradeosPendientes,
  misCartasUnicas,
  prefsA11y,
  onCambiarA11y,
  inputBusquedaRef,
}: {
  tab: IdSalaCasino
  onCambiarSala: (id: IdSalaCasino) => void
  favoritos: Exclude<IdSalaCasino, 'lobby'>[]
  recompensasPendientes: number
  tradeosPendientes: number
  misCartasUnicas: number
  prefsA11y: PreferenciasA11yCasino
  onCambiarA11y: (patch: Partial<PreferenciasA11yCasino>) => void
  inputBusquedaRef: React.RefObject<HTMLInputElement | null>
}) {
  const [busqueda, setBusqueda] = useState('')
  const contenedorTabsRef = useRef<HTMLDivElement | null>(null)
  const q = busqueda.trim().toLowerCase()

  const salasFiltradas = useMemo(() => {
    if (!q) return CATALOGO_SALAS_CASINO
    return CATALOGO_SALAS_CASINO.filter(
      (s) =>
        s.titulo.toLowerCase().includes(q) ||
        etiquetaCortaSala(s).toLowerCase().includes(q) ||
        s.subtitulo.toLowerCase().includes(q) ||
        s.resumen.toLowerCase().includes(q),
    )
  }, [q])

  const salasFavoritas = useMemo(
    () =>
      favoritos
        .map((id) => CATALOGO_SALAS_CASINO.find((s) => s.id === id))
        .filter((s): s is InfoSalaCasino => Boolean(s)),
    [favoritos],
  )

  const ordenTeclado: IdSalaCasino[] = useMemo(
    () => [...salasFiltradas.map((s) => s.id), 'lobby'],
    [salasFiltradas],
  )

  const alTecla = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return
    if (ordenTeclado.length === 0) return
    e.preventDefault()
    const idx = ordenTeclado.indexOf(tab)
    const base = idx === -1 ? 0 : idx
    let sig = base
    if (e.key === 'ArrowRight') sig = (base + 1) % ordenTeclado.length
    else if (e.key === 'ArrowLeft') sig = (base - 1 + ordenTeclado.length) % ordenTeclado.length
    else if (e.key === 'Home') sig = 0
    else if (e.key === 'End') sig = ordenTeclado.length - 1
    const destino = ordenTeclado[sig]
    onCambiarSala(destino)
    contenedorTabsRef.current?.querySelector<HTMLButtonElement>(`[data-sala="${destino}"]`)?.focus()
  }

  const badgeDe = (id: Exclude<IdSalaCasino, 'lobby'>): string | null => {
    if (id === 'ganar' && recompensasPendientes > 0) return `${recompensasPendientes}`
    if (id === 'tradeo' && tradeosPendientes > 0) return `${tradeosPendientes}`
    if (id === 'coleccion') return `${misCartasUnicas}`
    return null
  }

  return (
    <nav
      aria-label="Salas y accesibilidad del Casino Er Melo"
      className="grid gap-3 border border-oro/35 bg-[radial-gradient(ellipse_at_top,#1c1812_0%,#0d0d11_100%)] p-3.5 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-4"
    >
      {/* Fila superior: Buscador rápido + Vista Galería opcional + Controles de accesibilidad */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-oro/20 pb-3">
        <div className="flex min-w-52 flex-1 flex-wrap items-center gap-2 sm:max-w-md">
          <label className="relative flex flex-1 items-center">
            <Search size={14} className="pointer-events-none absolute left-3 text-gris" aria-hidden />
            <input
              ref={inputBusquedaRef}
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && busqueda) {
                  e.preventDefault()
                  setBusqueda('')
                }
                if (e.key === 'Enter' && salasFiltradas.length === 1) {
                  e.preventDefault()
                  onCambiarSala(salasFiltradas[0].id)
                }
              }}
              placeholder="Filtrar salas… (pulsa /)"
              aria-label="Filtrar juegos y salas del casino"
              className="campo min-h-9 py-1.5 pr-8 pl-8 text-xs"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar búsqueda de salas"
                className="absolute right-2 inline-flex size-6 items-center justify-center text-gris hover:text-hueso"
              >
                <X size={13} aria-hidden />
              </button>
            )}
          </label>
        </div>

        {/* Controles de confort visual y accesibilidad (solo dentro del Casino) */}
        <div
          role="group"
          aria-label="Opciones de accesibilidad del Casino"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 hidden text-[10px] font-bold tracking-widest text-gris uppercase md:inline">
            Accesibilidad:
          </span>
          <button
            type="button"
            aria-pressed={prefsA11y.textoGrande}
            onClick={() => onCambiarA11y({ textoGrande: !prefsA11y.textoGrande })}
            className={`inline-flex min-h-9 items-center gap-1 border px-2.5 py-1 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
              prefsA11y.textoGrande
                ? 'border-oro-brillo bg-oro/22 text-oro-brillo'
                : 'border-linea/70 bg-fondo/80 text-hueso/80 hover:border-oro/45 hover:text-hueso'
            }`}
            title="Aumentar tamaño de letra en el Casino"
          >
            <Type size={13} aria-hidden />
            <span>Texto A+</span>
          </button>

          <button
            type="button"
            aria-pressed={prefsA11y.altoContraste}
            onClick={() => onCambiarA11y({ altoContraste: !prefsA11y.altoContraste })}
            className={`inline-flex min-h-9 items-center gap-1 border px-2.5 py-1 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
              prefsA11y.altoContraste
                ? 'border-oro-brillo bg-oro/22 text-oro-brillo'
                : 'border-linea/70 bg-fondo/80 text-hueso/80 hover:border-oro/45 hover:text-hueso'
            }`}
            title="Reforzar contraste de bordes, textos y foco"
          >
            <Contrast size={13} aria-hidden />
            <span>Contraste</span>
          </button>

          <button
            type="button"
            aria-pressed={prefsA11y.sinMovimiento}
            onClick={() => onCambiarA11y({ sinMovimiento: !prefsA11y.sinMovimiento })}
            className={`inline-flex min-h-9 items-center gap-1 border px-2.5 py-1 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
              prefsA11y.sinMovimiento
                ? 'border-oro-brillo bg-oro/22 text-oro-brillo'
                : 'border-linea/70 bg-fondo/80 text-hueso/80 hover:border-oro/45 hover:text-hueso'
            }`}
            title="Reducir animaciones y destellos"
          >
            <Sparkles size={13} aria-hidden />
            <span>Sin animaciones</span>
          </button>
        </div>
      </div>

      {/* Accesos rápidos fijados por el usuario (Favoritos) */}
      {salasFavoritas.length > 0 && !q && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-linea/45 pb-2.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.18em] text-oro-brillo uppercase">
            <Star size={12} className="fill-oro-brillo text-oro-brillo" aria-hidden />
            Favoritos:
          </span>
          {salasFavoritas.map((sala) => {
            const activa = tab === sala.id
            return (
              <button
                key={`fav-${sala.id}`}
                type="button"
                onClick={() => onCambiarSala(sala.id)}
                className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 py-1 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                  activa
                    ? 'border-oro-brillo bg-oro text-fondo'
                    : 'border-oro/40 bg-oro/12 text-oro-brillo hover:bg-oro/22'
                }`}
              >
                {sala.icono}
                <span>{etiquetaCortaSala(sala)}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Todas las salas visibles a la vez en sus 3 grupos */}
      <div
        ref={contenedorTabsRef}
        role="tablist"
        aria-label="Todas las salas del Casino"
        onKeyDown={alTecla}
        className="grid gap-3.5 lg:grid-cols-[1.55fr_1fr_auto]"
      >
        {salasFiltradas.length === 0 ? (
          <div className="col-span-full flex flex-wrap items-center justify-between gap-2 border border-linea/60 bg-fondo/75 px-3.5 py-2.5 text-xs text-gris">
            <span>No hay ninguna sala que coincida con «{busqueda}».</span>
            <button type="button" onClick={() => setBusqueda('')} className="btn-gris btn-sm">
              Mostrar todas
            </button>
          </div>
        ) : (
          GRUPOS.map((g) => {
            const items = salasFiltradas.filter((s) => s.categoria === g.id)
            if (items.length === 0) return null
            return (
              <div key={g.id} className="grid content-start gap-1.5">
                <span className="text-[10px] font-bold tracking-[0.2em] text-oro/80 uppercase">
                  {g.titulo}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((item) => {
                    const activa = tab === item.id
                    const badge = badgeDe(item.id)
                    const esFav = favoritos.includes(item.id)
                    return (
                      <button
                        key={item.id}
                        id={`tab-sala-${item.id}`}
                        type="button"
                        role="tab"
                        data-sala={item.id}
                        aria-selected={activa}
                        tabIndex={activa || (tab === 'lobby' && item.id === 'slots') ? 0 : -1}
                        onClick={() => onCambiarSala(item.id)}
                        className={`inline-flex min-h-9 items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                          activa
                            ? 'border-oro-brillo bg-oro/24 text-oro-brillo shadow-[0_0_16px_rgba(246,209,106,0.25)]'
                            : 'border-linea/65 bg-fondo/85 text-hueso/85 hover:border-oro/50 hover:bg-alza/80 hover:text-hueso'
                        }`}
                      >
                        {item.icono}
                        <span>{etiquetaCortaSala(item)}</span>
                        {esFav && (
                          <Star
                            size={11}
                            className="fill-oro-brillo text-oro-brillo"
                            aria-label="En favoritos"
                          />
                        )}
                        {item.destacado === 'NUEVO' && (
                          <span className="rounded-xs bg-oro-brillo px-1 py-px text-[9px] font-black text-fondo uppercase">
                            NUEVO
                          </span>
                        )}
                        {badge && (
                          <span
                            className={`rounded-full px-1.5 py-px text-[10px] font-extrabold tabular-nums ${
                              item.id === 'ganar' || item.id === 'tradeo'
                                ? 'bg-verde text-fondo'
                                : 'bg-alza text-oro-brillo'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </div>
    </nav>
  )
}
