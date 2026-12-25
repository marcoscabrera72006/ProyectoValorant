import { useCallback, useEffect, useRef, useState } from 'react'
import { MousePointer2, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NOMBRE_MODO } from '../data/entreno3d'
import { getActiveCompetitiveMaps3D } from '../data/maps3d'
import type { SiteKey, TrainingMode } from '../data/maps3d/types'
import { guardarAjustes3D, leerAjustes3D, type Ajustes3D } from '../lib/ajustes3d'
import { sePuedeCapturar } from '../lib/raton'
import { apartadas, apartar, filaSesion3D, quitarApartada, type Cuenta3D } from '../lib/sesion3d'
import { sound } from '../lib/sound'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import type { Sesion3D } from '../types'
import { AjustesBots3D, AjustesTiro3D } from './Ajustes3D'
import { Controles, Entrenador3D, Grupo } from './Entrenador3D'
import { Evolucion3D, ResumenSesion3D } from './Evolucion3D'
import { PlanoSite } from './PlanoSite'
import { SelectorMirilla } from './SelectorMirilla'
import { MiSensibilidad } from './Sensibilidad'
import { Pestanas, Vacio } from './ui'

/** Pre-aim, clearing y retakes en 3D: se elige la zona, se juega y se ve cómo se va mejorando. */
export function PanelEntreno3D() {
  const { db, yo, crear } = useStore()
  const [ajustes, setAjustes] = useState(leerAjustes3D)
  const [jugando, setJugando] = useState(false)
  const [ultima, setUltima] = useState<Sesion3D | null>(null)
  const [sinSubir, setSinSubir] = useState<ReadonlySet<string>>(new Set())
  const sinTabla = backend.pendientes.has('sesiones_3d')

  // La lista sale solo de los que están «En rotación» en la página de Mapas.
  const enRotacion = db.mapas.filter((m) => m.en_rotacion).map((m) => m.nombre).sort((a, b) => a.localeCompare(b))
  const mapas = getActiveCompetitiveMaps3D(enRotacion)
  const faltan = enRotacion.filter((n) => !getActiveCompetitiveMaps3D([n]).length)
  const mapa = mapas.find((m) => m.id === ajustes.mapa) ?? mapas[0]
  const sites = mapa ? (Object.keys(mapa.sites) as SiteKey[]) : []
  const site = sites.includes(ajustes.site) ? ajustes.site : sites[0]
  const sensibilidad = yo!.sensibilidad ?? null

  const cambiar = (cambios: Partial<Ajustes3D>) => setAjustes((a) => {
    const nuevos = { ...a, ...cambios }
    guardarAjustes3D(nuevos)
    return nuevos
  })

  const subiendo = useRef(new Set<string>())
  const subir = useCallback(async (s: Sesion3D) => {
    if (backend.pendientes.has('sesiones_3d') || subiendo.current.has(s.id)) return
    subiendo.current.add(s.id)
    const guardada = await crear('sesiones_3d', s)
    if (guardada) quitarApartada(s.id)
    subiendo.current.delete(s.id)
    setSinSubir((antes) => { const ahora = new Set(antes); if (guardada) ahora.delete(s.id); else ahora.add(s.id); return ahora })
  }, [crear])
  const alGuardar = (c: Cuenta3D, cuando: 'cierre' | 'copia') => {
    const fila = filaSesion3D(c, yo!.id, ajustes, sensibilidad)
    if (!fila) return
    apartar(fila)
    if (cuando === 'copia') return
    setUltima(fila)
    void subir(fila)
  }
  // Las que se quedaron a medias al cerrar la pestaña o sin conexión. Si ya llegaron a guardarse, solo se olvidan.
  const guardadas = useRef(db.sesiones_3d)
  guardadas.current = db.sesiones_3d
  const yoId = yo!.id
  useEffect(() => {
    for (const s of apartadas().filter((a) => a.perfil_id === yoId))
      if (guardadas.current.some((g) => g.id === s.id)) quitarApartada(s.id)
      else void subir(s)
  }, [subir, yoId])

  if (!mapa) return (
    <Vacio accion={<Link to="/mapas" className="btn-gris">Ir a Mapas</Link>}>
      {enRotacion.length ? `Los mapas en rotación (${enRotacion.join(', ')}) todavía no tienen su versión en 3D.` : 'No hay ningún mapa marcado «En rotación». Marca los de la rotación competitiva en Mapas.'}
    </Vacio>
  )
  const puede = sePuedeCapturar()
  const empezar = () => { setUltima(null); sound.muted = !ajustes.sonido; sound.unlock(); setJugando(true) }

  return (
    <div className="grid gap-4">
      {ultima && <ResumenSesion3D sesion={ultima} sinTabla={sinTabla} guardada={!sinSubir.has(ultima.id)} reintentar={() => void subir(ultima)} />}
      <form className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]" onSubmit={(e) => { e.preventDefault(); if (puede && sensibilidad) empezar() }}>
        <div className="carta grid gap-6">
          <Grupo nombre="Mapa"><Pestanas nombre="Mapa" valor={mapa.id} opciones={mapas.map((m) => ({ v: m.id, t: m.name }))} cambiar={(id) => cambiar({ mapa: id })} /></Grupo>
          <div className="flex flex-wrap gap-x-8 gap-y-5">
            <Grupo nombre="Site"><Pestanas nombre="Site" valor={site} opciones={sites.map((v) => ({ v, t: `Site ${v}` }))} cambiar={(v) => cambiar({ site: v })} /></Grupo>
            <Grupo nombre="Fase"><Pestanas nombre="Fase" valor={ajustes.modo} opciones={(['entry', 'retake'] as TrainingMode[]).map((v) => ({ v, t: v === 'entry' ? 'Entry (ataque)' : 'Retake (defensa)' }))} cambiar={(modo) => cambiar({ modo })} /></Grupo>
          </div>
          <div className="grid items-start gap-x-10 gap-y-6 border-t border-linea/50 pt-6 md:grid-cols-2">
            <AjustesBots3D ajustes={ajustes} cambiar={cambiar} />
            <AjustesTiro3D ajustes={ajustes} cambiar={cambiar} />
          </div>
          <div className="grid gap-6 border-t border-linea/50 pt-6">
            <SelectorMirilla />
            <MiSensibilidad obligatoria />
          </div>
          {puede ? (
            <div className="grid justify-items-start gap-3">
              <button className="btn-rojo min-h-12 px-8 text-base"><Play size={19} />Entrar en {mapa.name} {site}, {NOMBRE_MODO[ajustes.modo]}</button>
              <p className="max-w-[60ch] text-sm text-gris">Se pone a pantalla completa y captura el ratón. Con Esc lo sueltas y se pausa.</p>
            </div>
          ) : (
            <p className="flex items-start gap-3 border-l-4 border-ambar bg-alza px-4 py-3 text-sm">
              <MousePointer2 size={18} className="mt-0.5 shrink-0" aria-hidden />Hace falta teclado y un ratón que el navegador pueda capturar: ábrelo en el ordenador con Chrome, Edge, Opera o Firefox.
            </p>
          )}
        </div>
        <div className="grid gap-4">
          <section className="carta grid gap-3">
            <h2 className="text-3xl">{mapa.name} {site}</h2>
            <PlanoSite site={mapa.sites[site]!} modo={ajustes.modo} className="max-h-96 w-full" />
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris">
              <span className="flex items-center gap-1.5"><i className="size-2.5 bg-verde" />Tú</span>
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-rojo" />Bots</span>
              {ajustes.modo === 'retake' && <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-error-movimiento" />Spike</span>}
              {mapa.sites[site]![ajustes.modo].clearingRoute && <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-ambar" />Guía</span>}
            </p>
            {faltan.length > 0 && <p className="text-sm text-gris">En rotación, pero todavía sin versión en 3D: {faltan.join(', ')}.</p>}
          </section>
          <section className="carta grid gap-4"><h2 className="text-3xl">Controles</h2><Controles una /></section>
        </div>
      </form>
      <Evolucion3D zona={{ mapa: mapa.id, site, modo: ajustes.modo }} />
      {jugando && sensibilidad && <Entrenador3D mapa={mapa} ajustes={{ ...ajustes, site }} sensibilidad={sensibilidad} cambiar={cambiar} alGuardar={alGuardar} salir={() => setJugando(false)} />}
    </div>
  )
}
