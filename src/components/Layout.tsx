import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  CalendarDays, Clapperboard, Crosshair, Dices, Dumbbell, Gift, House, LogOut, Map, Menu, NotebookPen, Search, Trophy, Users, Volume2, VolumeX, X, type LucideIcon,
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
      ['/sorteo', 'Sorteo', Dices],
    ],
  },
]

const SECCIONES: ItemNav[] = GRUPOS_NAV.flatMap((g) => g.items)

function ModoLocal() {
  const [ver, setVer] = useState(false)
  const reinicia = (ej: boolean) => { reiniciarLocal(ej); location.reload() }
  return (
    <div className="mb-6 border-l-4 border-ambar bg-carta px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p><b>Modo local.</b> Lo que guardes se queda en este navegador. Para compartirlo con el equipo, conecta Supabase.</p>
        <button className="underline underline-offset-4" onClick={() => setVer(!ver)} aria-expanded={ver}>Gestionar datos</button>
      </div>
      {ver && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn-gris" onClick={() => reinicia(false)}>Vaciar y empezar de cero</button>
          <button className="btn-gris" onClick={() => reinicia(true)}>Volver a los ejemplos</button>
          <span className="text-gris">Las dos borran lo que hayas guardado aquí.</span>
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
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden select-none" aria-hidden>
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
  const lienzoRef = useRef<HTMLDivElement>(null)
  const rsvpPendiente = proximos(db.eventos).some(
    (e) => !db.asistencias.some((a) => a.evento_id === e.id && a.perfil_id === yo!.id),
  )
  useEffect(() => { setMas(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => instalarSonidosGlobales(), [])
  useEffect(() => precargarEnSegundoPlano(), [])
  useEffect(() => {
    const el = lienzoRef.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    let raf = 0
    let x = -999
    let y = -999
    const pintar = () => {
      raf = 0
      el.style.setProperty('--mx', `${x}px`)
      el.style.setProperty('--my', `${y}px`)
    }
    const alMover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      el.style.setProperty('--cursor-on', '1')
      if (!raf) raf = requestAnimationFrame(pintar)
    }
    const alSalir = () => el.style.setProperty('--cursor-on', '0')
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

  const enlace = ([ruta, texto, Icono]: ItemNav) => (
    <NavLink key={ruta} to={ruta} end={ruta === '/'}
      onMouseEnter={() => precargarRuta(ruta)}
      onFocus={() => precargarRuta(ruta)}
      className={({ isActive }) => `group flex min-h-9 items-center gap-3 border-l-4 px-4 text-sm transition-colors ${
        isActive
          ? 'border-rojo bg-gradient-to-r from-rojo/15 via-alza/85 to-transparent font-semibold text-hueso'
          : 'border-transparent text-gris hover:bg-alza/70 hover:text-hueso'
      }`}>
      {({ isActive }) => (
        <>
          <Icono size={16} aria-hidden className={isActive ? 'text-rojo' : 'text-gris transition-colors group-hover:text-hueso'} />
          <span className="flex-1 truncate">{texto}</span>
          {ruta === '/calendario' && rsvpPendiente && (
            <span className="size-2 shrink-0 bg-rojo" title="Tienes un evento próximo sin confirmar asistencia" aria-label="Asistencia pendiente" />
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-rojo focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-fondo"
      >
        Saltar al contenido
      </a>
      <aside className="sticky top-0 z-20 hidden h-dvh flex-col overflow-y-auto border-r border-linea/50 bg-carta [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex">
        <Link to="/" className="group block px-5 pt-4 pb-3"><Marca alto={38} /></Link>
        <div className="px-4 pb-2">
          <button
            type="button"
            onClick={() => setPaleta(true)}
            className="flex w-full items-center justify-between gap-2 border border-linea/60 bg-fondo/60 px-3 py-1.5 text-xs text-gris transition-colors hover:border-linea hover:bg-fondo hover:text-hueso"
          >
            <span className="inline-flex items-center gap-2"><Search size={14} aria-hidden />Ir rápido…</span>
            <kbd className="border border-linea/70 bg-carta px-1.5 py-0.5 font-sans text-[10px] tracking-wider text-gris">Ctrl K</kbd>
          </button>
        </div>
        <nav className="grid flex-1 content-start gap-1 pb-1" aria-label="Secciones">
          {GRUPOS_NAV.map((g) => (
            <div key={g.titulo} className="grid">
              <p className="px-4 pt-1.5 pb-0.5 text-[10px] font-semibold tracking-[0.2em] text-gris/65 uppercase select-none">
                {g.titulo}
              </p>
              {g.items.map(enlace)}
            </div>
          ))}
        </nav>
        {usuario}
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-linea/50 bg-carta/95 px-4 py-2.5 backdrop-blur-sm lg:hidden">
        <Link to="/"><Marca alto={36} compacto /></Link>
        <div className="flex items-center gap-0.5">
          <button type="button" className="btn-icono" onClick={() => setPaleta(true)} aria-label="Buscar o ir rápido"><Search size={18} /></button>
          <BotonSonido />
          <RegaloPendiente />
          <Link to={`/equipo/${yo!.id}`} aria-label={`Perfil de ${yo!.nombre}`} className="ml-1"><Avatar perfil={yo!} /></Link>
        </div>
      </header>

      <div ref={lienzoRef} className="lienzo-tactico min-w-0">
        <FondoZarpas />
        <div className="luz-cursor" aria-hidden />
        <main id="contenido-principal" tabIndex={-1} className="relative z-10 mx-auto w-full max-w-6xl min-w-0 px-4 pt-6 pb-28 outline-none sm:px-8 lg:pt-10 lg:pb-16">
          {backend.modo === 'local' && <ModoLocal />}
          <div key={pathname} className="vista-entrar">{children}</div>
          {/* Lo pide Riot, con este texto, para usar su arte en proyectos de fans: https://www.riotgames.com/en/legal */}
          <p lang="en" className="mt-16 max-w-[80ch] text-xs text-gris">
            El Melo was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
          </p>
        </main>
      </div>

      {paleta && (
        <Suspense fallback={null}>
          <PaletaComandos abierto={paleta} cerrar={() => setPaleta(false)} />
        </Suspense>
      )}

      {mas && (
        <div className="fixed inset-x-0 bottom-16 z-30 max-h-[70dvh] overflow-y-auto border-t border-linea bg-carta lg:hidden">
          <nav className="grid" aria-label="Más secciones">{SECCIONES.slice(4).map(enlace)}</nav>
          {usuario}
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-linea bg-carta lg:hidden" aria-label="Secciones principales">
        {SECCIONES.slice(0, 4).map(([ruta, texto, Icono]) => (
          <NavLink key={ruta} to={ruta} end={ruta === '/'}
            className={({ isActive }) => `relative grid place-content-center justify-items-center gap-0.5 border-t-2 text-xs ${isActive && !mas ? 'border-rojo font-semibold' : 'border-transparent text-gris'}`}>
            <Icono size={20} aria-hidden />{texto}
            {ruta === '/calendario' && rsvpPendiente && (
              <span className="absolute top-2 right-[28%] size-1.5 bg-rojo" aria-label="Asistencia pendiente" />
            )}
          </NavLink>
        ))}
        <button className={`grid place-content-center justify-items-center gap-0.5 border-t-2 text-xs ${mas ? 'border-rojo font-semibold' : 'border-transparent text-gris'}`}
          aria-expanded={mas} onClick={() => setMas(!mas)}>
          {mas ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}Más
        </button>
      </nav>
    </div>
  )
}
