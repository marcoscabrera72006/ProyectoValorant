import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  CalendarDays, Clapperboard, Crosshair, Dices, Dumbbell, Gift, House, LogOut, Map, Menu, NotebookPen, Trophy, Users, X, type LucideIcon,
} from 'lucide-react'
import { reiniciarLocal } from '../lib/local'
import { porReclamar } from '../lib/semanaAim'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { Marca } from './Logo'
import { Avatar } from './ui'

const SECCIONES: [string, string, LucideIcon][] = [
  ['/', 'Inicio', House], ['/calendario', 'Calendario', CalendarDays], ['/diario', 'Diario', NotebookPen], ['/mapas', 'Mapas', Map],
  ['/entrenamiento', 'Entrenamiento', Dumbbell], ['/vods', 'VODs y clips', Clapperboard], ['/partidas', 'Partidas', Trophy],
  ['/equipo', 'Equipo', Users], ['/mirillas', 'Mirillas y DPI', Crosshair], ['/sorteo', 'Sorteo', Dices],
]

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

export function Layout({ children }: { children: ReactNode }) {
  const { yo, salir } = useStore()
  const { pathname } = useLocation()
  const [mas, setMas] = useState(false)
  useEffect(() => { setMas(false); window.scrollTo(0, 0) }, [pathname])

  const enlace = ([ruta, texto, Icono]: (typeof SECCIONES)[number]) => (
    <NavLink key={ruta} to={ruta} end={ruta === '/'}
      className={({ isActive }) => `flex min-h-11 items-center gap-3 border-l-4 px-4 text-[15px] ${isActive ? 'border-rojo bg-alza font-semibold' : 'border-transparent text-gris hover:bg-alza hover:text-hueso'}`}>
      <Icono size={18} aria-hidden />{texto}
    </NavLink>
  )
  const usuario = (
    <div className="flex items-center gap-3 p-4">
      <Avatar perfil={yo!} />
      <Link to={`/equipo/${yo!.id}`} title="Ver mi perfil" className="min-w-0 flex-1 truncate font-semibold hover:underline">{yo!.nombre}</Link>
      <RegaloPendiente />
      <button className="btn-icono" onClick={() => void salir()} aria-label="Salir" title="Salir"><LogOut size={18} /></button>
    </div>
  )

  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-carta lg:flex">
        <Link to="/" className="px-5 py-5"><Marca alto={54} /></Link>
        <nav className="grid flex-1 content-start" aria-label="Secciones">{SECCIONES.map(enlace)}</nav>
        {usuario}
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between bg-carta px-4 py-2.5 lg:hidden">
        <Link to="/"><Marca alto={36} compacto /></Link>
        <div className="flex items-center gap-1">
          <RegaloPendiente />
          <Link to={`/equipo/${yo!.id}`} aria-label={`Perfil de ${yo!.nombre}`}><Avatar perfil={yo!} /></Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-6 pb-28 sm:px-8 lg:pt-10 lg:pb-16">
        {backend.modo === 'local' && <ModoLocal />}
        {children}
        {/* Lo pide Riot, con este texto, para usar su arte en proyectos de fans: https://www.riotgames.com/en/legal */}
        <p lang="en" className="mt-16 max-w-[80ch] text-xs text-gris">
          Er Melo de Cadiz was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
        </p>
      </main>

      {mas && (
        <div className="fixed inset-x-0 bottom-16 z-30 max-h-[70dvh] overflow-y-auto border-t border-linea bg-carta lg:hidden">
          <nav className="grid" aria-label="Más secciones">{SECCIONES.slice(4).map(enlace)}</nav>
          {usuario}
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-linea bg-carta lg:hidden" aria-label="Secciones principales">
        {SECCIONES.slice(0, 4).map(([ruta, texto, Icono]) => (
          <NavLink key={ruta} to={ruta} end={ruta === '/'}
            className={({ isActive }) => `grid place-content-center justify-items-center gap-0.5 border-t-2 text-xs ${isActive && !mas ? 'border-rojo font-semibold' : 'border-transparent text-gris'}`}>
            <Icono size={20} aria-hidden />{texto}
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
