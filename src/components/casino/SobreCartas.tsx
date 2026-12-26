import { useEffect, useRef, useState } from 'react'
import { Crown, Crosshair, Flame, Shield, Skull, Sparkles, Swords, Zap } from 'lucide-react'
import {
  CARTAS_CASINO,
  ORDEN_RAREZAS,
  RAREZAS_CARTA,
  SOBRES_CASINO,
  type CartaColeccionable,
  type TipoSobre,
} from '../../data/cartasCasino'
import { cartasDelSobre, generarTiraSobre, probabilidadesSobre, sortearCartaSobre } from '../../lib/casino'
import { sonidoRareza, sonidoTick } from '../../lib/sonidoCasino'
import { claveValorant, useValorantMedia } from '../../lib/valorantApi'
import { Logo } from '../Logo'

const ANCHO_ITEM = 136
const GAP_ITEM = 10
const PASO_ITEM = ANCHO_ITEM + GAP_ITEM
const INDICE_GANADOR = 34

export function IconoCarta({ icono, size = 28 }: { icono: CartaColeccionable['icono']; size?: number }) {
  if (icono === 'lince') return <Logo className="w-auto" alto={size + 8} />
  if (icono === 'corona') return <Crown size={size} aria-hidden />
  if (icono === 'espada') return <Swords size={size} aria-hidden />
  if (icono === 'rayo') return <Zap size={size} aria-hidden />
  if (icono === 'llama') return <Flame size={size} aria-hidden />
  if (icono === 'escudo') return <Shield size={size} aria-hidden />
  if (icono === 'calavera') return <Skull size={size} aria-hidden />
  return <Crosshair size={size} aria-hidden />
}

export function TarjetaCarta({
  carta,
  cantidad,
  destacada,
  seleccionada,
  onClick,
  onVender,
  onDestacar,
}: {
  carta: CartaColeccionable
  cantidad?: number
  destacada?: boolean
  seleccionada?: boolean
  onClick?: () => void
  onVender?: () => void
  onDestacar?: () => void
}) {
  const { agentes, mapas } = useValorantMedia()
  const r = RAREZAS_CARTA[carta.rareza]
  const esSecreta = carta.rareza === 'reliquia'
  const esLegendaria = carta.rareza === 'legendaria' || carta.rareza === 'mitica'

  const mediaAgente = carta.arte.agente ? agentes[claveValorant(carta.arte.agente)] : undefined
  const mediaMapa = carta.arte.mapa ? mapas[claveValorant(carta.arte.mapa)] : undefined
  const imgAgente = mediaAgente?.completo ?? mediaAgente?.retrato ?? null
  const imgFondoAgente = mediaAgente?.fondo ?? null
  const imgMapa = mediaMapa?.splash ?? null
  const imgVct = carta.arte.vctUrl ?? null
  const esSoloMapa = carta.arte.tipo === 'mapa'
  const esVct = carta.arte.tipo === 'vct'

  return (
    <div
      onClick={onClick}
      className={`group relative flex min-h-[300px] flex-col justify-between overflow-hidden border bg-fondo transition-all duration-300 hover:-translate-y-1.5 ${r.colorBorde} ${r.brillo} ${
        onClick ? 'cursor-pointer' : ''
      } ${seleccionada ? 'ring-2 ring-oro-brillo ring-offset-2 ring-offset-fondo' : ''}`}
    >
      {/* Capa 1: Tarjeta VCT oficial full-art o Splash oficial del mapa */}
      {esVct && imgVct ? (
        <img
          src={imgVct}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 size-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        imgMapa && (
          <img
            src={imgMapa}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            className={`pointer-events-none absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              carta.arte.estiloOro
                ? 'opacity-38 sepia saturate-200'
                : esSoloMapa
                  ? 'opacity-85'
                  : 'opacity-28'
            }`}
          />
        )
      )}

      {/* Capa 2: Tinte de rareza (más ligero en VCT y Mapas para lucir el arte real) */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
          esVct || esSoloMapa ? 'opacity-35' : 'opacity-85'
        } ${r.colorFondo}`}
        aria-hidden
      />

      {/* Capa 3: Rótulo tipográfico oficial del agente en marca de agua */}
      {!esVct && !esSoloMapa && imgFondoAgente && (
        <img
          src={imgFondoAgente}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-x-0 top-4 mx-auto h-44 w-auto object-contain opacity-15"
        />
      )}

      {/* Capa 4: Ilustración Full-Art del agente o Reliquia Lince de Oro */}
      {!esVct && !esSoloMapa && (
        imgAgente ? (
          <img
            src={imgAgente}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            className={`pointer-events-none absolute inset-x-0 top-3 mx-auto h-56 w-auto object-contain object-top transition-transform duration-500 group-hover:scale-108 ${
              carta.arte.estiloOro
                ? 'drop-shadow-[0_0_24px_rgba(246,209,106,0.75)] saturate-150'
                : 'drop-shadow-[0_12px_20px_rgba(0,0,0,0.85)]'
            }`}
          />
        ) : (
          <div className="pointer-events-none absolute inset-x-0 top-12 flex justify-center">
            <div className="drop-shadow-[0_0_30px_rgba(246,209,106,0.8)]">
              <Logo alto={112} />
            </div>
          </div>
        )
      )}

      {/* Degradado inferior para legibilidad impecable */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-fondo via-fondo/92 to-transparent"
        aria-hidden
      />

      {/* Brillo diagonal foil */}
      <div
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        aria-hidden
      />

      {/* Marco interior fino metálico */}
      <div
        className={`pointer-events-none absolute inset-1.5 border ${
          esSecreta ? 'border-oro-brillo/55' : esLegendaria ? 'border-derrota/45' : 'border-white/12'
        }`}
        aria-hidden
      />

      {/* Cabecera foil */}
      <div className="relative z-10 flex items-center justify-between gap-2 bg-fondo/55 px-3 py-2 text-[10px] font-bold tracking-[0.18em] uppercase backdrop-blur-[2px]">
        <span className={`inline-flex items-center gap-1 ${r.colorTexto}`}>
          {esSecreta && '★ '}
          {r.nombre}
        </span>
        <span className="font-mono text-hueso/75">{carta.codigo}</span>
      </div>

      {/* Pie sobre degradado oscuro */}
      <div className="relative z-10 mt-auto grid gap-2 p-3.5">
        <div>
          <p className="font-titulo text-2xl leading-none font-bold tracking-wide text-hueso drop-shadow">
            {carta.nombre}
          </p>
          <p className="mt-0.5 text-[10px] font-semibold tracking-wider text-oro/85 uppercase">
            {carta.subtitulo}
          </p>
        </div>

        <p className="line-clamp-2 text-[11px] text-gris/95 italic">{carta.frase}</p>

        <div className="flex items-center justify-between gap-2 border-t border-white/12 pt-2 text-xs">
          <div>
            <span className="block text-[9px] tracking-widest text-gris/75 uppercase">{carta.serie}</span>
            <span className="font-bold text-oro-brillo tabular-nums">
              {carta.valorVenta.toLocaleString('es-ES')} MC
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {typeof cantidad === 'number' && cantidad > 0 && (
              <span className="border border-oro/50 bg-fondo/90 px-1.5 py-0.5 text-[11px] font-bold text-hueso tabular-nums">
                x{cantidad}
              </span>
            )}
            {onDestacar && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onDestacar()
                }}
                className={`btn-sm border px-2 py-0.5 text-[11px] ${
                  destacada
                    ? 'border-oro bg-oro/25 text-oro-brillo'
                    : 'border-linea/70 bg-fondo/85 text-gris hover:border-oro/60 hover:text-hueso'
                }`}
              >
                {destacada ? '★' : 'Destacar'}
              </button>
            )}
            {onVender && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onVender()
                }}
                className="btn-sm border border-linea/70 bg-fondo/85 px-2 py-0.5 text-[11px] text-hueso hover:border-oro hover:text-oro"
              >
                Vender
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SobreCartas({
  saldo,
  onAbrirSobre,
  onVenderCarta,
}: {
  saldo: number
  onAbrirSobre: (sobre: TipoSobre, carta: CartaColeccionable) => void
  onVenderCarta: (carta: CartaColeccionable) => void
}) {
  const { agentes, mapas } = useValorantMedia()
  const [sobreSel, setSobreSel] = useState<TipoSobre>(SOBRES_CASINO[0])
  const [turbo, setTurbo] = useState(false)
  const [girando, setGirando] = useState(false)
  const [animando, setAnimando] = useState(false)
  const [tiradaId, setTiradaId] = useState(0)
  const [tira, setTira] = useState<CartaColeccionable[]>([])
  const [desplazamiento, setDesplazamiento] = useState(0)
  const [ganadora, setGanadora] = useState<CartaColeccionable | null>(null)
  const [vendida, setVendida] = useState(false)
  const contenedorRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const abrir = () => {
    if (girando || saldo < sobreSel.precio) return
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    const carta = sortearCartaSobre(sobreSel)
    const nuevaTira = generarTiraSobre(sobreSel, carta, 42, INDICE_GANADOR)
    setTiradaId((n) => n + 1)
    setTira(nuevaTira)
    setGanadora(null)
    setVendida(false)
    setAnimando(false)
    setDesplazamiento(0)
    setGirando(true)
    sonidoTick()
    onAbrirSobre(sobreSel, carta)

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const ancho = contenedorRef.current?.clientWidth ?? 640
        const jitter = (Math.random() - 0.5) * (ANCHO_ITEM * 0.52)
        const destino = INDICE_GANADOR * PASO_ITEM + ANCHO_ITEM / 2 - ancho / 2 + jitter
        setAnimando(true)
        setDesplazamiento(destino)
      })
    })

    timerRef.current = window.setTimeout(() => {
      setGirando(false)
      setAnimando(false)
      setGanadora(carta)
      sonidoRareza(carta.rareza)
    }, turbo ? 1250 : 4300)
  }

  const probs = probabilidadesSobre(sobreSel)

  return (
    <div className="grid gap-6">
      {/* Selector de sobres / colecciones */}
      <div className="grid gap-4 md:grid-cols-3">
        {SOBRES_CASINO.map((sobre) => {
          const activo = sobre.id === sobreSel.id
          return (
            <button
              key={sobre.id}
              type="button"
              disabled={girando}
              onClick={() => setSobreSel(sobre)}
              className={`carta text-left transition-colors ${
                activo ? 'border-oro bg-alza/70' : 'hover:border-linea hover:bg-alza/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold tracking-widest text-oro/85 uppercase">
                    {sobre.coleccionNombre}
                  </p>
                  <p className="font-titulo text-2xl font-bold text-hueso">{sobre.nombre}</p>
                </div>
                <span className="shrink-0 border border-oro/50 bg-oro/10 px-2.5 py-1 text-sm font-bold text-oro-brillo tabular-nums">
                  {sobre.precio} MC
                </span>
              </div>
              <p className="mt-1.5 text-xs text-gris">{sobre.descripcion}</p>
            </button>
          )
        })}
      </div>

      {/* Ruleta horizontal estilo CS2 */}
      <div className="carta grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {ORDEN_RAREZAS.map((r) => (
              <span key={r} className={`border px-2 py-0.5 ${RAREZAS_CARTA[r].colorBorde} ${RAREZAS_CARTA[r].colorTexto}`}>
                {RAREZAS_CARTA[r].nombre} {(probs[r] * 100).toFixed(2)}%
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={girando}
              onClick={() => setTurbo((t) => !t)}
              aria-pressed={turbo}
              className={`btn-sm inline-flex items-center gap-1 border px-2.5 py-1.5 text-xs font-bold ${
                turbo ? 'border-oro-brillo bg-oro/20 text-oro-brillo' : 'border-linea/60 bg-fondo text-gris hover:text-hueso'
              }`}
            >
              <Zap size={13} aria-hidden />Turbo {turbo ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              disabled={girando || saldo < sobreSel.precio}
              onClick={abrir}
              className="btn-rojo"
            >
              <Sparkles size={15} aria-hidden />
              {girando ? 'Abriendo sobre…' : `Abrir ${sobreSel.nombre} (${sobreSel.precio} MC)`}
            </button>
          </div>
        </div>

        <div
          ref={contenedorRef}
          className="relative h-44 overflow-hidden border border-linea/70 bg-fondo/90"
        >
          {/* Línea central indicadora */}
          <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-0.5 -translate-x-1/2 bg-oro-brillo shadow-[0_0_12px_rgba(246,209,106,0.9)]" />
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-fondo to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-fondo to-transparent" />

          {tira.length === 0 ? (
            <div className="grid h-full place-items-center text-center text-sm text-gris">
              Pulsa <span className="font-semibold text-oro">Abrir sobre</span> para girar la ruleta de cartas exclusivas.
            </div>
          ) : (
            <div
              key={tiradaId}
              className="flex h-full items-center will-change-transform"
              style={{
                gap: `${GAP_ITEM}px`,
                transform: `translate3d(${-desplazamiento}px, 0, 0)`,
                transition: animando
                  ? `transform ${turbo ? '1.15s' : '4.2s'} cubic-bezier(0.08, 0.88, 0.14, 1)`
                  : 'none',
              }}
            >
              {tira.map((c, idx) => {
                const r = RAREZAS_CARTA[c.rareza]
                const imgVct = c.arte.tipo === 'vct' ? c.arte.vctUrl ?? null : null
                const imgMapa = c.arte.tipo === 'mapa' && c.arte.mapa ? mapas[claveValorant(c.arte.mapa)]?.splash : null
                const imgAg =
                  c.arte.agente
                    ? agentes[claveValorant(c.arte.agente)]?.completo ??
                      agentes[claveValorant(c.arte.agente)]?.icono ??
                      null
                    : null
                const imgFondo = imgVct ?? imgMapa
                return (
                  <div
                    key={`${c.id}-${idx}`}
                    style={{ width: `${ANCHO_ITEM}px` }}
                    className={`relative flex h-36 shrink-0 flex-col justify-between overflow-hidden border bg-gradient-to-b p-2 text-center ${r.colorBorde} ${r.colorFondo}`}
                  >
                    {imgFondo ? (
                      <img
                        src={imgFondo}
                        alt=""
                        aria-hidden
                        className="pointer-events-none absolute inset-0 size-full object-cover object-top opacity-90"
                      />
                    ) : imgAg ? (
                      <img
                        src={imgAg}
                        alt=""
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-2 mx-auto h-28 w-auto object-contain object-top opacity-90"
                      />
                    ) : (
                      <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center">
                        <Logo alto={62} />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-fondo via-fondo/85 to-transparent" />
                    <span className={`relative z-10 text-[9px] font-bold tracking-wider uppercase ${r.colorTexto}`}>
                      {r.nombre}
                    </span>
                    <p className="relative z-10 line-clamp-2 font-titulo text-sm leading-tight font-bold text-hueso">
                      {c.nombre}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Carta conseguida */}
        {ganadora && !girando && (
          <div className="grid items-center gap-4 border border-oro/40 bg-alza/60 p-4 sm:grid-cols-[220px_1fr]">
            <TarjetaCarta carta={ganadora} />
            <div className="grid gap-3">
              <div>
                <p className={`text-xs font-semibold tracking-widest uppercase ${RAREZAS_CARTA[ganadora.rareza].colorTexto}`}>
                  ¡Nueva carta conseguida!
                </p>
                <h3 className="mt-1 font-titulo text-3xl font-bold text-hueso">{ganadora.nombre}</h3>
                <p className="text-sm text-gris">{ganadora.frase}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!vendida ? (
                  <button
                    type="button"
                    onClick={() => {
                      onVenderCarta(ganadora)
                      setVendida(true)
                    }}
                    className="btn-gris"
                  >
                    Vender ahora por +{ganadora.valorVenta} MC
                  </button>
                ) : (
                  <span className="ficha text-verde">Vendida por +{ganadora.valorVenta} MC</span>
                )}
                <button
                  type="button"
                  disabled={saldo < sobreSel.precio}
                  onClick={abrir}
                  className="btn-rojo"
                >
                  Abrir otro ({sobreSel.precio} MC)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Contenido del sobre seleccionado */}
      <div className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-titulo text-2xl font-bold">
            {sobreSel.coleccionNombre} + 3 Reliquias ★ ({cartasDelSobre(sobreSel).length} cartas)
          </h3>
          <span className="text-xs text-gris">Catálogo total del club: {CARTAS_CASINO.length} cartas</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cartasDelSobre(sobreSel)
            .slice()
            .sort((a, b) => ORDEN_RAREZAS.indexOf(a.rareza) - ORDEN_RAREZAS.indexOf(b.rareza))
            .map((carta) => (
              <TarjetaCarta key={carta.id} carta={carta} />
            ))}
        </div>
      </div>
    </div>
  )
}
