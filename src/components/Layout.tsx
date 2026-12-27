import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  CalendarDays, Clapperboard, Coins, Crosshair, Dumbbell, Gift, House, LogOut, Map, Menu, NotebookPen, Search, Trophy, Users, Volume2, VolumeX, X, type LucideIcon,
} from 'lucide-react'
import { proximos } from '../lib/calculos'
import { reiniciarLocal } from '../lib/local'
import { precargarEnSegundoPlano, precargarRuta } from '../lib/precarga'
import { porReclamar } from '../lib/semanaAim'
import { fijarSonidoUi, instalarSonidosGlobales, sonidoUiActivo, suscribirSonidoUi } from '../lib/sonidoUi'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { Marca } from './Logo'
import { Avatar } from './ui'

const PaletaComandos = lazy(() => import('./PaletaComandos').then((m) => ({ default: m.PaletaComandos })))

type ItemNav = [string, string, LucideIcon]

const GRUPOS_NAV: { titulo: string; items: ItemNav[] }[] = [
  {
    titulo: 'Competición',
    items: [
      ['/', 'Inicio', House],
      ['/calendario', 'Calendario', CalendarDays],
      ['/partidas', 'Partidas', Trophy],
      ['/mapas', 'Mapas', Map],
    ],
  },
  {
    titulo: 'Mejora',
    items: [
      ['/entrenamiento', 'Entrenamiento', Dumbbell],
      ['/vods', 'VODs y clips', Clapperboard],
      ['/diario', 'Diario', NotebookPen],
    ],
  },
  {
    titulo: 'Club',
    items: [
      ['/equipo', 'Equipo', Users],
      ['/mirillas', 'Mirillas y DPI', Crosshair],
      ['/casino', 'Casino', Coins],
    ],
  },
]

const SECCIONES: ItemNav[] = GRUPOS_NAV.flatMap((g) => g.items)

function ModoLocal() {
  const [ver, setVer] = useState(false)
  const reinicia = (ej: boolean) => { reiniciarLocal(ej); location.reload() }
  return (
    <div className="mb-6 border border-linea/70 bg-carta px-4 py-2.5 text-xs text-gris sm:text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-ambar" aria-hidden />
          <b className="font-medium text-hueso">Modo local.</b> Datos guardados en este navegador.
        </p>
        <button type="button" className="font-medium text-hueso underline underline-offset-4 hover:text-oro" onClick={() => setVer(!ver)} aria-expanded={ver}>Gestionar datos</button>
      </div>
      {ver && (
        <div className="paleta-entrar mt-3 flex flex-wrap items-center gap-2 border-t border-linea/50 pt-3">
          <button type="button" className="btn-gris btn-sm" onClick={() => reinicia(false)}>Vaciar y empezar de cero</button>
          <button type="button" className="btn-gris btn-sm" onClick={() => reinicia(true)}>Volver a los ejemplos</button>
          <span className="text-xs text-gris">Las dos borran lo que hayas guardado aquí.</span>
        </div>
      )}
    </div>
  )
}

/** Aviso de que hay premios de aim esperando. */
function RegaloPendiente() {
  const { db, yo } = useStore()
  const cuantos = porReclamar(db, yo!.id).flatMap((s) => s.premios).length
  if (!cuantos) return null
  const texto = cuantos === 1 ? 'Tienes 1 premio de aim por reclamar' : `Tienes ${cuantos} premios de aim por reclamar`
  return <Link to="/entrenamiento?ver=semana" className="btn-icono text-ambar!" aria-label={texto} title={texto}><Gift size={18} /></Link>
}

/** Interruptor discreto para activar o silenciar los sonidos tácticos de la interfaz. */
function BotonSonido() {
  const activo = useSyncExternalStore(suscribirSonidoUi, sonidoUiActivo, () => true)
  return (
    <button
      type="button"
      data-sin-sonido="1"
      className="btn-icono"
      onClick={() => fijarSonidoUi(!activo)}
      aria-label={activo ? 'Silenciar sonidos de interfaz' : 'Activar sonidos de interfaz'}
      title={activo ? 'Sonidos tácticos activados' : 'Sonidos tácticos silenciados'}
    >
      {activo ? <Volume2 size={17} /> : <VolumeX size={17} className="opacity-60" />}
    </button>
  )
}

/** Zarpas / mechones dorados ultra-sutiles en las esquinas superiores, a juego con la melena del escudo. */
function FondoZarpas() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden select-none [transform:translateZ(0)]"
      style={{ contain: 'layout style paint' }}
      aria-hidden
    >
      <div className="mx-auto flex max-w-[1600px] items-start justify-between opacity-[0.075]">
        <svg viewBox="0 0 360 360" className="h-auto w-56 sm:w-72 lg:w-96">
          <defs>
            <linearGradient id="zarpa-oro-izq" x1="0%" y1="0%" x2="88%" y2="88%">
              <stop offset="0%" stopColor="#FCE38A" stopOpacity="1" />
              <stop offset="55%" stopColor="#E5B442" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#B87D1B" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g fill="url(#zarpa-oro-izq)">
            <path d="M0 0 H298 C236 28 188 64 146 106 L166 58 C122 86 84 128 54 180 L76 112 C42 154 18 206 0 264 Z" />
            <path d="M22 252 C56 184 106 124 176 80 L144 134 C194 98 242 66 306 38 C238 90 176 156 128 232 L148 176 C100 226 60 286 24 352 C14 316 14 282 22 252 Z" />
            <path d="M0 296 C14 260 32 226 52 196 C34 242 18 292 4 348 H0 Z" />
          </g>
        </svg>
        <svg viewBox="0 0 360 360" className="h-auto w-56 -scale-x-100 sm:w-72 lg:w-96">
          <defs>
            <linearGradient id="zarpa-oro-der" x1="0%" y1="0%" x2="88%" y2="88%">
              <stop offset="0%" stopColor="#FCE38A" stopOpacity="1" />
              <stop offset="55%" stopColor="#E5B442" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#B87D1B" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g fill="url(#zarpa-oro-der)">
            <path d="M0 0 H298 C236 28 188 64 146 106 L166 58 C122 86 84 128 54 180 L76 112 C42 154 18 206 0 264 Z" />
            <path d="M22 252 C56 184 106 124 176 80 L144 134 C194 98 242 66 306 38 C238 90 176 156 128 232 L148 176 C100 226 60 286 24 352 C14 316 14 282 22 252 Z" />
            <path d="M0 296 C14 260 32 226 52 196 C34 242 18 292 4 348 H0 Z" />
          </g>
        </svg>
      </div>
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { db, yo, salir } = useStore()
  const { pathname } = useLocation()
  const [mas, setMas] = useState(false)
  const [paleta, setPaleta] = useState(false)
  const luzRef = useRef<HTMLDivElement>(null)
  const navDesktopRef = useRef<HTMLElement>(null)
  const navMovilRef = useRef<HTMLElement>(null)
  const [indDesktop, setIndDesktop] = useState<{ top: number; height: number; animar: boolean } | null>(null)
  const [indMovil, setIndMovil] = useState<{ left: number; width: number; animar: boolean } | null>(null)
  const rsvpPendiente = proximos(db.eventos).some(
    (e) => !db.asistencias.some((a) => a.evento_id === e.id && a.perfil_id === yo!.id),
  )
  useEffect(() => {
    setMas(false)
    if (window.scrollY > 0) window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => instalarSonidosGlobales(), [])
  useEffect(() => precargarEnSegundoPlano(), [])

  // Indicador dorado deslizante subpíxel exacto (inmune a DPI 125%/150% y carga tardía de fuentes).
  useLayoutEffect(() => {
    const medirDesktop = (animar: boolean) => {
      const cont = navDesktopRef.current
      const activo = cont?.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!cont || !activo) {
        setIndDesktop(null)
        return
      }
      const contRect = cont.getBoundingClientRect()
      const actRect = activo.getBoundingClientRect()
      const nextTop = actRect.top - contRect.top + cont.scrollTop - cont.clientTop
      const nextHeight = actRect.height
      if (nextHeight <= 0) return
      setIndDesktop((prev) =>
        prev && Math.abs(prev.top - nextTop) < 0.25 && Math.abs(prev.height - nextHeight) < 0.25
          ? prev
          : { top: nextTop, height: nextHeight, animar: animar && prev !== null },
      )
    }

    const medirMovil = (animar: boolean) => {
      const cont = navMovilRef.current
      const activo = mas
        ? cont?.querySelector<HTMLElement>('[data-movil-mas="true"]')
        : cont?.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!cont || !activo) {
        setIndMovil(null)
        return
      }
      const contRect = cont.getBoundingClientRect()
      const actRect = activo.getBoundingClientRect()
      const nextLeft = actRect.left - contRect.left + cont.scrollLeft - cont.clientLeft
      const nextWidth = actRect.width
      if (nextWidth <= 0) return
      setIndMovil((prev) =>
        prev && Math.abs(prev.left - nextLeft) < 0.25 && Math.abs(prev.width - nextWidth) < 0.25
          ? prev
          : { left: nextLeft, width: nextWidth, animar: animar && prev !== null },
      )
    }

    medirDesktop(true)
    medirMovil(true)

    const alResize = () => {
      medirDesktop(false)
      medirMovil(false)
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(alResize) : null
    if (ro) {
      if (navDesktopRef.current) ro.observe(navDesktopRef.current)
      if (navMovilRef.current) ro.observe(navMovilRef.current)
    }
    let cancelado = false
    void document.fonts?.ready.then(() => {
      if (!cancelado) alResize()
    })
    window.addEventListener('resize', alResize, { passive: true })
    return () => {
      cancelado = true
      ro?.disconnect()
      window.removeEventListener('resize', alResize)
    }
  }, [pathname, mas])
  useEffect(() => {
    const el = luzRef.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    let raf = 0
    let x = -999
    let y = -999
    let visibleLuz = false
    const pintar = () => {
      raf = 0
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
    const alMover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      if (!visibleLuz) {
        visibleLuz = true
        el.style.opacity = '1'
      }
      if (!raf) raf = requestAnimationFrame(pintar)
    }
    const alSalir = () => {
      visibleLuz = false
      el.style.opacity = '0'
    }
    window.addEventListener('pointermove', alMover, { passive: true })
    document.addEventListener('pointerleave', alSalir)
    return () => {
      window.removeEventListener('pointermove', alMover)
      document.removeEventListener('pointerleave', alSalir)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaleta((v) => !v)
      }
    }
    window.addEventListener('keydown', alTecla)
    return () => window.removeEventListener('keydown', alTecla)
  }, [])

  const enlace = ([ruta, texto, Icono]: ItemNav, enSidebar = false) => (
    <NavLink key={ruta} to={ruta} end={ruta === '/'}
      onMouseEnter={() => precargarRuta(ruta)}
      onFocus={() => precargarRuta(ruta)}
      className={({ isActive }) => `group relative z-10 flex h-9 items-center gap-3 px-3 text-sm font-medium transition-colors duration-150 ${
        enSidebar
          ? isActive
            ? 'text-hueso'
            : 'text-gris hover:bg-alza/60 hover:text-hueso'
          : isActive
            ? 'bg-alza text-hueso'
            : 'text-gris hover:bg-alza/60 hover:text-hueso'
      }`}>
      {({ isActive }) => (
        <>
          <Icono
            size={16}
            strokeWidth={1.75}
            aria-hidden
            className={
              isActive
                ? 'shrink-0 text-oro transition-colors duration-150'
                : 'shrink-0 text-gris transition-colors duration-150 group-hover:text-hueso'
            }
          />
          <span className="flex-1 truncate">{texto}</span>
          {ruta === '/calendario' && rsvpPendiente && (
            <span
              className="size-2 shrink-0 rounded-full bg-oro"
              title="Tienes un evento próximo sin confirmar asistencia"
              aria-label="Asistencia pendiente"
            />
          )}
        </>
      )}
    </NavLink>
  )
  const usuario = (
    <div className="flex items-center gap-2 border-t border-linea/50 p-3">
      <Avatar perfil={yo!} />
      <Link to={`/equipo/${yo!.id}`} title="Ver mi perfil" className="min-w-0 flex-1 truncate pl-1 font-semibold hover:underline">{yo!.nombre}</Link>
      <RegaloPendiente />
      <BotonSonido />
      <button className="btn-icono" onClick={() => void salir()} aria-label="Salir" title="Salir"><LogOut size={18} /></button>
    </div>
  )

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_1fr]">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-oro focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-fondo"
      >
        Saltar al contenido
      </a>
      <aside
        style={{ contain: 'layout style paint' }}
        className="sticky top-0 z-20 hidden h-dvh flex-col overflow-y-auto border-r border-linea/60 bg-carta [transform:translateZ(0)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex"
      >
        <Link to="/" className="group block px-4 pt-5 pb-4"><Marca alto={36} /></Link>
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => setPaleta(true)}
            className="flex w-full items-center justify-between gap-2 border border-linea/70 bg-fondo/70 px-3 py-1.5 text-xs text-gris transition-colors hover:border-linea hover:bg-fondo hover:text-hueso"
          >
            <span className="inline-flex items-center gap-2"><Search size={14} strokeWidth={1.75} aria-hidden />Buscar</span>
            <kbd className="border border-linea/70 bg-carta px-1.5 py-0.5 font-sans text-[10px] text-gris">Ctrl K</kbd>
          </button>
        </div>
        <nav ref={navDesktopRef} className="relative grid flex-1 content-start gap-1 px-3 pb-3" aria-label="Secciones">
          {/* Indicador sobrio de sección activa */}
          {indDesktop && (
            <span
              aria-hidden
              style={{
                height: indDesktop.height,
                transform: `translate3d(0, ${indDesktop.top}px, 0)`,
                contain: 'layout style paint',
              }}
              className={`pointer-events-none absolute top-0 right-3 left-3 border border-linea/80 bg-alza will-change-transform before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:bg-oro ${
                indDesktop.animar ? 'transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]' : ''
              }`}
            />
          )}
          {GRUPOS_NAV.map((g, idx) => (
            <div key={g.titulo} className={idx === 0 ? 'grid gap-0.5' : 'mt-5 grid gap-0.5'}>
              <p className="px-3 pb-1 text-xs font-medium text-gris/70 select-none">
                {g.titulo}
              </p>
              {g.items.map((item) => enlace(item, true))}
            </div>
          ))}
        </nav>
        {usuario}
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-linea/50 bg-carta px-4 py-2.5 lg:hidden">
        <Link to="/"><Marca alto={36} compacto /></Link>
        <div className="flex items-center gap-0.5">
          <button type="button" className="btn-icono" onClick={() => setPaleta(true)} aria-label="Buscar o ir rápido"><Search size={18} /></button>
          <BotonSonido />
          <RegaloPendiente />
          <Link to={`/equipo/${yo!.id}`} aria-label={`Perfil de ${yo!.nombre}`} className="ml-1"><Avatar perfil={yo!} /></Link>
        </div>
      </header>

      <div className="lienzo-tactico min-w-0">
        <div className="brillo-superior" aria-hidden />
        <FondoZarpas />
        <main id="contenido-principal" tabIndex={-1} className="relative mx-auto w-full max-w-6xl min-w-0 px-4 pt-6 pb-28 outline-none sm:px-8 lg:pt-10 lg:pb-16">
          {backend.modo === 'local' && <ModoLocal />}
          <div key={pathname} className="vista-entrar">{children}</div>
          {/* Lo pide Riot, con este texto, para usar su arte en proyectos de fans: https://www.riotgames.com/en/legal */}
          <p lang="en" className="mt-16 max-w-[80ch] text-xs text-gris">
            El Melo was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
          </p>
        </main>
        <div ref={luzRef} className="luz-cursor" aria-hidden />
      </div>

      {paleta && (
        <Suspense fallback={null}>
          <PaletaComandos abierto={paleta} cerrar={() => setPaleta(false)} />
        </Suspense>
      )}

      {mas && (
        <div className="paleta-entrar fixed inset-x-0 bottom-16 z-30 max-h-[70dvh] overflow-y-auto border-t border-linea bg-carta shadow-2xl lg:hidden">
          <nav className="grid" aria-label="Más secciones">{SECCIONES.slice(4).map((item) => enlace(item, false))}</nav>
          {usuario}
        </div>
      )}
      <nav ref={navMovilRef} className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-linea bg-carta lg:hidden" aria-label="Secciones principales">
        {/* Indicador dorado deslizante horizontal subpíxel exacto */}
        {indMovil && (
          <span
            aria-hidden
            style={{
              width: `${indMovil.width}px`,
              transform: `translate3d(${indMovil.left}px, 0, 0)`,
              contain: 'layout style paint',
            }}
            className={`pointer-events-none absolute top-0 left-0 h-[2px] bg-oro will-change-transform ${
              indMovil.animar ? 'transition-[transform,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]' : ''
            }`}
          />
        )}
        {SECCIONES.slice(0, 4).map(([ruta, texto, Icono]) => (
          <NavLink key={ruta} to={ruta} end={ruta === '/'}
            className={({ isActive }) => `relative z-10 grid place-content-center justify-items-center gap-0.5 text-xs font-medium transition-colors duration-150 ${isActive && !mas ? 'text-oro-brillo' : 'text-gris'}`}>
            <Icono size={19} strokeWidth={1.75} aria-hidden />{texto}
            {ruta === '/calendario' && rsvpPendiente && (
              <span className="absolute top-2 right-[28%] size-1.5 rounded-full bg-oro" aria-label="Asistencia pendiente" />
            )}
          </NavLink>
        ))}
        <button
          data-movil-mas="true"
          className={`relative z-10 grid place-content-center justify-items-center gap-0.5 text-xs font-medium transition-colors duration-150 ${mas ? 'text-oro-brillo' : 'text-gris'}`}
          aria-expanded={mas} onClick={() => setMas(!mas)}>
          {mas ? <X size={19} strokeWidth={1.75} aria-hidden /> : <Menu size={19} strokeWidth={1.75} aria-hidden />}Más
        </button>
      </nav>
    </div>
  )
}
