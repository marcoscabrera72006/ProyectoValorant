import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, CalendarDays, Clapperboard, Crosshair, Dices, Dumbbell, House, Map, NotebookPen, Search, Trophy, Users, X, type LucideIcon,
} from 'lucide-react'
import { sonarUi } from '../lib/sonidoUi'
import { useStore } from '../lib/store'
import { Avatar } from './ui'

interface ElementoPaleta {
  id: string
  grupo: 'Secciones' | 'Mapas' | 'Equipo'
  titulo: string
  subtitulo?: string
  ruta: string
  icono?: LucideIcon
  perfilId?: string
}

const SECCIONES_PALETA: Omit<ElementoPaleta, 'grupo'>[] = [
  { id: 'sec-inicio', titulo: 'Inicio', subtitulo: 'Resumen del equipo y próximo partido', ruta: '/', icono: House },
  { id: 'sec-calendario', titulo: 'Calendario', subtitulo: 'Agenda de scrims, Premier y disponibilidad', ruta: '/calendario', icono: CalendarDays },
  { id: 'sec-diario', titulo: 'Diario', subtitulo: 'Notas de sesión y reflexiones', ruta: '/diario', icono: NotebookPen },
  { id: 'sec-mapas', titulo: 'Mapas', subtitulo: 'Notas, composiciones y tácticas por mapa', ruta: '/mapas', icono: Map },
  { id: 'sec-entrenamiento', titulo: 'Entrenamiento', subtitulo: 'Rutinas, objetivos y calentamiento de aim', ruta: '/entrenamiento', icono: Dumbbell },
  { id: 'sec-vods', titulo: 'VODs y clips', subtitulo: 'Jugadas, fallos y análisis de vídeo', ruta: '/vods', icono: Clapperboard },
  { id: 'sec-partidas', titulo: 'Partidas', subtitulo: 'Historial de resultados y estadísticas', ruta: '/partidas', icono: Trophy },
  { id: 'sec-equipo', titulo: 'Equipo', subtitulo: 'Plantilla, roles y perfiles', ruta: '/equipo', icono: Users },
  { id: 'sec-mirillas', titulo: 'Mirillas y DPI', subtitulo: 'Códigos de mira y sensibilidades', ruta: '/mirillas', icono: Crosshair },
  { id: 'sec-sorteo', titulo: 'Sorteo', subtitulo: 'Ruleta de mapas y agentes', ruta: '/sorteo', icono: Dices },
]

function normalizar(texto: string) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function PaletaComandos({ abierto, cerrar }: { abierto: boolean; cerrar: () => void }) {
  const { db } = useStore()
  const navegar = useNavigate()
  const [busqueda, setBusqueda] = useState('')
  const [indice, setIndice] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const elementos = useMemo<ElementoPaleta[]>(() => {
    const mapas: ElementoPaleta[] = db.mapas.map((m) => ({
      id: `mapa-${m.id}`,
      grupo: 'Mapas',
      titulo: m.nombre,
      subtitulo: 'Abrir ficha táctica y composiciones',
      ruta: `/mapas/${m.id}`,
      icono: Map,
    }))
    const jugadores: ElementoPaleta[] = db.perfiles.map((p) => ({
      id: `perfil-${p.id}`,
      grupo: 'Equipo',
      titulo: p.nombre,
      subtitulo: [p.rol_principal, p.rango].filter(Boolean).join(' · ') || 'Perfil de jugador',
      ruta: `/equipo/${p.id}`,
      perfilId: p.id,
    }))
    return [
      ...SECCIONES_PALETA.map((s) => ({ ...s, grupo: 'Secciones' as const })),
      ...mapas,
      ...jugadores,
    ]
  }, [db.mapas, db.perfiles])

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim())
    if (!q) return elementos.slice(0, 12)
    return elementos.filter((el) => normalizar(`${el.titulo} ${el.subtitulo ?? ''} ${el.grupo}`).includes(q)).slice(0, 14)
  }, [busqueda, elementos])

  useEffect(() => {
    if (!abierto) return
    setBusqueda('')
    setIndice(0)
    sonarUi('abrir')
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [abierto])

  useEffect(() => {
    setIndice(0)
  }, [busqueda])

  if (!abierto) return null

  const ir = (el: ElementoPaleta) => {
    sonarUi('accion')
    cerrar()
    navegar(el.ruta)
  }

  const manejarTecla = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      cerrar()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndice((i) => (filtrados.length ? (i + 1) % filtrados.length : 0))
      sonarUi('suave')
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndice((i) => (filtrados.length ? (i - 1 + filtrados.length) % filtrados.length : 0))
      sonarUi('suave')
      return
    }
    if (e.key === 'Enter' && filtrados[indice]) {
      e.preventDefault()
      ir(filtrados[indice])
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-start justify-items-center bg-fondo/75 px-4 pt-[12dvh] backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ir rápido a una sección, mapa o jugador"
        onKeyDown={manejarTecla}
        className="paleta-entrar w-full max-w-xl border border-linea/80 border-t-2 border-t-rojo bg-carta shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-linea/70 px-4 py-3">
          <Search size={18} className="shrink-0 text-gris" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Ir a sección, mapa o jugador…"
            className="w-full bg-transparent text-[15px] text-hueso placeholder:text-gris/70 focus:outline-none"
          />
          <button type="button" className="btn-icono size-8" onClick={cerrar} aria-label="Cerrar búsqueda">
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto p-2">
          {filtrados.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-gris">Sin resultados para «{busqueda}».</p>
          ) : (
            <ul className="grid gap-0.5" role="listbox">
              {filtrados.map((el, i) => {
                const activo = i === indice
                const Icono = el.icono
                const perfil = el.perfilId ? db.perfiles.find((p) => p.id === el.perfilId) : undefined
                return (
                  <li key={el.id} role="option" aria-selected={activo}>
                    <button
                      type="button"
                      data-sin-sonido="1"
                      onMouseEnter={() => setIndice(i)}
                      onClick={() => ir(el)}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                        activo ? 'bg-alza text-hueso' : 'text-gris hover:bg-alza/60 hover:text-hueso'
                      }`}
                    >
                      {perfil ? (
                        <Avatar perfil={perfil} />
                      ) : Icono ? (
                        <span className={`grid size-8 shrink-0 place-items-center bg-fondo/70 ${activo ? 'text-rojo' : 'text-gris'}`}>
                          <Icono size={16} aria-hidden />
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-hueso">{el.titulo}</span>
                        {el.subtitulo && <span className="block truncate text-xs text-gris">{el.subtitulo}</span>}
                      </span>
                      <span className="shrink-0 text-[11px] tracking-wider text-gris/80 uppercase">{el.grupo}</span>
                      {activo && <ArrowRight size={14} className="shrink-0 text-rojo" aria-hidden />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-linea/60 bg-fondo/40 px-4 py-2 text-[11px] text-gris">
          <span>↑↓ navegar · Enter abrir</span>
          <span>Esc cerrar</span>
        </div>
      </div>
    </div>
  )
}
