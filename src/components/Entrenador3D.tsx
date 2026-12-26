import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { LogOut, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { NOMBRE_MODO } from '../data/entreno3d'
import type { Map3DConfig, SiteKey, TrainingMode } from '../data/maps3d/types'
import type { Ajustes3D } from '../lib/ajustes3d'
import { usePartida3D, type Resultado3D } from '../lib/partida3d'
import type { Cuenta3D, Motivo } from '../lib/sesion3d'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import { AjustesBots3D, AjustesMira3D, AjustesTiro3D, Calibracion3D } from './Ajustes3D'
import { Hud3D, Tecla } from './Hud3D'
import { MirillaCampo } from './MirillaCampo'
import { Pestanas } from './ui'

const TITULO: Record<Motivo, string> = { limpia: 'Zona limpia', desactivada: 'Ronda ganada', explota: 'Ronda perdida', muerto: 'Te han matado' }
const TEXTO: Record<Motivo, string> = {
  limpia: 'No queda nadie.', desactivada: 'Has desactivado la Spike.', explota: 'La Spike ha explotado.', muerto: 'La próxima, limpia el ángulo antes de asomar.',
}
const segundos = (ms: number) => `${num(ms / 1000, 1)} s`

/** El entrenador 3D, a toda la ventana. Los menús van encima del campo: cambiar de site no lo vuelve a cargar. */
export function Entrenador3D({ mapa, ajustes, sensibilidad, cambiar, alGuardar, salir }: {
  mapa: Map3DConfig; ajustes: Ajustes3D; sensibilidad: number
  cambiar: (a: Partial<Ajustes3D>) => void; alGuardar: (c: Cuenta3D, cuando: 'cierre' | 'copia') => void; salir: () => void
}) {
  const { activeCrosshair } = useStore()
  const mira = useRef<HTMLDivElement>(null)
  const siteId = mapa.sites[ajustes.site] ? ajustes.site : (Object.keys(mapa.sites)[0] as SiteKey)
  const site = mapa.sites[siteId]!
  const zona = { mapa: mapa.id, site: siteId, modo: ajustes.modo }
  const p = usePartida3D({ site, zona, ajustes, sensibilidad, cambiar, alGuardar })
  const { fase, hud, resultado } = p
  const titulo = `${mapa.name}, site ${siteId}, ${NOMBRE_MODO[ajustes.modo]}`

  // Con el tabulador no se puede llegar a la página de detrás.
  useLayoutEffect(() => {
    const pagina = document.getElementById('root')!
    pagina.inert = true
    return () => { pagina.inert = false }
  }, [])
  /** Los botones rápidos cambian y empiezan de una vez. El clic es lo que deja volver a capturar el ratón. */
  const ir = (a: Partial<Ajustes3D>) => { cambiar(a); void p.empezar() }

  return createPortal(
    <div ref={p.caja} role="dialog" aria-modal="true" aria-label={`Entrenador 3D: ${titulo}`} data-fase={fase} className="fixed inset-0 z-50 overflow-hidden bg-fondo">
      <canvas ref={p.canvasRef} className={`absolute inset-0 size-full ${fase === 'jugando' ? 'cursor-none' : ''}`} />
      {p.roto ? (
        <Tapa><div className="carta grid max-w-lg gap-4 border-t-4 border-t-rojo"><h2 className="text-4xl">No se puede abrir en 3D</h2><p className="text-gris">{p.roto}</p><button className="btn-rojo w-fit" onClick={salir}>Volver</button></div></Tapa>
      ) : (
        <>
          <MirillaCampo ref={mira} config={activeCrosshair.config} pantalla={p.pantalla} />
          <Hud3D titulo={titulo} ajustes={ajustes} hud={hud} barras={p.barras} ruta={site[ajustes.modo].clearingRoute} />
          {fase === 'esperando' && <Tapa><p className="text-gris">Capturando el ratón. Si el navegador te pide permiso, acéptalo.</p></Tapa>}
          {(fase === 'pausa' || fase === 'fin') && (
            <Tapa>
              <section className="w-full max-w-5xl border border-linea/60 border-t-4 border-t-rojo bg-carta">
                <header className="flex flex-wrap items-end justify-between gap-4 border-b border-linea/50 p-5 sm:px-7">
                  <div>
                    <p className="text-sm text-gris">{titulo}</p>
                    <h2 className={`text-5xl ${resultado ? (resultado.ganada ? 'text-verde' : 'text-rojo') : ''}`}>{resultado ? TITULO[resultado.motivo] : 'En pausa'}</h2>
                    {p.error ? <p className="text-ambar">{p.error}</p> : resultado ? <p className="text-gris">{TEXTO[resultado.motivo]}</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!resultado && <button className="btn-rojo" autoFocus onClick={() => void p.empezar()}><Play size={17} />Continuar</button>}
                    <button className={resultado ? 'btn-rojo' : 'btn-gris'} onClick={p.reiniciar}><RotateCcw size={17} />{resultado ? 'Otra ronda' : 'Reiniciar zona'} (R)</button>
                    <button className="btn-gris" onClick={() => cambiar({ sonido: !ajustes.sonido })} aria-pressed={!ajustes.sonido}>
                      {ajustes.sonido ? <Volume2 size={17} /> : <VolumeX size={17} />}{ajustes.sonido ? 'Silenciar' : 'Activar sonido'}
                    </button>
                    <button className="btn-gris" onClick={salir}><LogOut size={17} />Salir</button>
                  </div>
                </header>
                {resultado && <CifrasRonda r={resultado} />}
                <div className="flex flex-wrap gap-x-8 gap-y-4 border-b border-linea/50 p-5 sm:px-7">
                  <Grupo nombre="Site"><Pestanas nombre="Site" valor={siteId} opciones={(Object.keys(mapa.sites) as SiteKey[]).map((v) => ({ v, t: `Site ${v}` }))} cambiar={(v) => ir({ site: v })} /></Grupo>
                  <Grupo nombre="Fase"><Pestanas nombre="Fase" valor={ajustes.modo} opciones={(['entry', 'retake'] as TrainingMode[]).map((v) => ({ v, t: v === 'entry' ? 'Entry (ataque)' : 'Retake (defensa)' }))} cambiar={(v) => ir({ modo: v })} /></Grupo>
                </div>
                <Menu ajustes={ajustes} cambiar={cambiar} directo={p.rawInputActive} fps={p.fps} />
              </section>
            </Tapa>
          )}
        </>
      )}
    </div>,
    document.body,
  )
}

function CifrasRonda({ r }: { r: Resultado3D }) {
  const pct = (n: number, de: number) => (de ? `${num((100 * n) / de, 0)} %` : '–')
  const datos = [['Tiempo', segundos(r.ms)], ['Disparos', String(r.disparos)], ['HS', pct(r.cabeza, r.cabeza + r.cuerpo)], ['Sin error azul', pct(r.limpios, r.disparos)]]
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-3 border-b border-linea/50 px-5 py-4 sm:px-7" data-resultado>
      {datos.map(([k, v]) => <div key={k}><dt className="text-sm text-gris">{k}</dt><dd className="font-titulo text-4xl leading-none font-semibold tabular-nums">{v}</dd></div>)}
    </dl>
  )
}

const APARTADOS = [{ v: 'partida', t: 'Bots y armas' }, { v: 'raton', t: 'Ratón y mirilla' }, { v: 'controles', t: 'Controles' }] as const
function Menu({ ajustes, cambiar, directo, fps }: { ajustes: Ajustes3D; cambiar: (a: Partial<Ajustes3D>) => void; directo: boolean; fps: number }) {
  const [ver, setVer] = useState<(typeof APARTADOS)[number]['v']>('partida')
  return (
    <div className="grid content-start gap-5 p-5 sm:px-7 md:min-h-[27rem]">
      <Pestanas nombre="Ajustes" valor={ver} opciones={APARTADOS} cambiar={setVer} />
      {ver === 'partida' && (
        <div className="grid items-start gap-x-10 gap-y-6 md:grid-cols-2">
          <AjustesBots3D ajustes={ajustes} cambiar={cambiar} enPartida />
          <AjustesTiro3D ajustes={ajustes} cambiar={cambiar} />
        </div>
      )}
      {ver === 'raton' && (
        <div className="grid items-start gap-x-10 gap-y-6 md:grid-cols-2">
          <AjustesMira3D />
          <Calibracion3D ajustes={ajustes} cambiar={cambiar} directo={directo} fps={fps} />
        </div>
      )}
      {ver === 'controles' && <Controles />}
    </div>
  )
}

export function Controles({ una }: { una?: boolean }) {
  const filas: [string[], string][] = [
    [['W', 'A', 'S', 'D'], 'Moverte y hacer counter-strafe. Para antes de disparar.'],
    [['Shift'], 'Caminar en silencio (55 % de velocidad, sin pasos).'],
    [['Ctrl', 'C'], 'Agacharte (−18 % de retroceso y perfil más bajo).'],
    [['Espacio'], 'Saltar para hacer jump-peek o subir a cajas bajas y plataformas.'],
    [['Clic izquierdo'], 'Disparar. Tira del ratón hacia abajo para controlar el spray.'],
    [['1', '2'], 'Vandal y Phantom.'],
    [['R'], 'Recargar mientras juegas. En la pausa y al acabar la ronda, reinicia la zona.'],
    [['4'], 'Desactivar la Spike, a menos de 2,5 metros. A los 3,5 s se guarda la mitad.'],
    [['G'], 'Enseñar u ocultar la guía de clearing.'],
    [['Esc'], 'Pausa y suelta el ratón.'],
  ]
  return (
    <dl className={`grid gap-x-10 gap-y-2.5 ${una ? '' : 'md:grid-cols-2'}`}>
      {filas.map(([teclas, que]) => (
        <div key={que} className="flex items-baseline gap-3">
          <dt className="flex w-32 shrink-0 flex-wrap gap-1">{teclas.map((t) => <Tecla key={t}>{t}</Tecla>)}</dt>
          <dd className="text-sm text-gris">{que}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Grupo({ nombre, children }: { nombre: string; children: ReactNode }) {
  return <div className="grid min-w-0 justify-items-start gap-1.5"><span className="text-sm font-medium">{nombre}</span>{children}</div>
}
function Tapa({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-fondo/80 p-4">{children}</div>
}
