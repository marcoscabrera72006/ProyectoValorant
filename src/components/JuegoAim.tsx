import { useEffect, useEffectEvent, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Crosshair, Flag, LogOut, Play, RotateCcw } from 'lucide-react'
import { controlesPosibles, MODOS_ENTRENO, type AjustesAim } from '../lib/ajustesAim'
import { colorBolas } from '../lib/colorBolas'
import { conBots, haJugado, type ConfigCampo } from '../lib/entreno'
import { usePartidaAim, type FinCampo } from '../lib/partidaAim'
import { prepararSonido } from '../lib/sonido'
import { useStore } from '../lib/store'
import { AjustesPartida } from './AjustesPartida'
import { HudAbajo, HudArriba } from './HudAim'
import { MirillaCampo } from './MirillaCampo'
import { MiSensibilidad } from './Sensibilidad'
import { Pestanas } from './ui'

/** El campo de entrenamiento, a toda la ventana: arriba el marcador, en medio el campo y abajo los controles. */
export function JuegoAim({ ajustes, config, sensibilidad, directo, cambiar, terminar, salir }: {
  ajustes: AjustesAim; config: ConfigCampo; sensibilidad: number | null; directo: boolean
  cambiar: (a: Partial<AjustesAim>) => void; terminar: (f: FinCampo) => void; salir: () => void
}) {
  const { yo, activeCrosshair } = useStore()
  const mira = useRef<HTMLDivElement>(null)
  const { caja, lienzo, fase, cuenta, segundos, partida, avisos, error, pantalla, empezar, pausar, disparar, finalizar, reiniciarOleada } =
    usePartidaAim({ config, sensibilidad, sonido: ajustes.sonido, colorBolas: colorBolas(yo), directo, mira, alTerminar: terminar })
  const jugando = fase === 'jugando' || fase === 'cuenta'

  const iniciar = () => { prepararSonido(); void empezar() }
  const alEscape = useEffectEvent(() => { if (jugando) pausar(); else salir() })
  useEffect(() => {
    // El Esc que ha soltado el ratón o la pantalla completa no debe hacer además otra cosa.
    const desde = performance.now()
    const alPulsar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.repeat && performance.now() - desde > 400) alEscape() }
    document.addEventListener('keydown', alPulsar)
    return () => document.removeEventListener('keydown', alPulsar)
  }, [fase])

  // Con el tabulador no se puede llegar a la página de detrás. Se devuelve antes de que el resultado pida el foco.
  useLayoutEffect(() => {
    const pagina = document.getElementById('root')!
    pagina.inert = true
    return () => { pagina.inert = false }
  }, [])

  // Fuera de la página: la animación de entrada de las vistas deja un `transform` y el campo no llenaría la ventana.
  return createPortal(
    <div ref={caja} role="dialog" aria-modal="true" aria-label={`Campo de entrenamiento: ${config.modo}`}
      className="fixed inset-0 z-50 grid grid-rows-[auto_minmax(0,1fr)_auto] bg-fondo select-none">
      <HudArriba config={config} fase={fase} partida={partida} segundos={segundos} sonido={ajustes.sonido}
        cambiarSonido={(sonido) => cambiar({ sonido })} pausar={pausar} salir={salir} />

      <main className="relative min-h-0 overflow-hidden" data-campo>
        <canvas ref={lienzo} className={`absolute inset-0 size-full touch-none ${config.control === 'Puntero' && fase !== 'pausa' ? 'cursor-none' : ''}`} />
        <MirillaCampo ref={mira} config={activeCrosshair.config} pantalla={pantalla} />

        {fase === 'cuenta' && (
          <div className="pointer-events-none absolute inset-x-0 top-[62%] grid justify-items-center gap-3 px-4 text-center">
            <p className="bg-fondo/75 px-6 pt-3 pb-2 font-titulo text-7xl leading-[.8] font-semibold tabular-nums">{Math.max(1, cuenta)}</p>
            {avisos.map((a) => <p key={a} className="max-w-[60ch] border-l-4 border-ambar bg-carta px-4 py-3 text-left text-sm">{a}</p>)}
          </div>
        )}
        {config.control === 'Táctil' && jugando && (
          <button type="button" data-sin-sonido="1" className="btn-rojo absolute right-4 bottom-4 size-24 touch-none flex-col gap-1 text-xs" aria-label="Disparar"
            onPointerDown={(e) => { e.preventDefault(); disparar(e.timeStamp) }}><Crosshair size={30} aria-hidden />Disparar</button>
        )}

        {fase === 'esperando' && <Tapa><p className="text-gris">{config.control === 'Ratón' ? 'Capturando el ratón. Si el navegador te pide permiso, acéptalo.' : 'Preparando el campo…'}</p></Tapa>}
        {fase === 'pausa' && (
          <Tapa>
            <div className="grid w-full max-w-lg gap-5 border-t-4 border-rojo bg-carta p-5 sm:p-6">
              <div>
                <h2 className="text-4xl">En pausa</h2>
                <p className={error ? 'text-ambar' : 'text-gris'}>
                  {error || `${config.segundos === null ? 'El tiempo está parado.' : `Quedan ${segundos} segundos.`} Al continuar hay una cuenta atrás de 3${config.modo === 'Trigger' ? ' y sale otro bot' : ''}.`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button autoFocus className="btn-rojo" onClick={iniciar}><Play size={17} />Continuar</button>
                {partida.modo === 'Flicks' && <button className="btn-gris" onClick={() => { reiniciarOleada(); iniciar() }}><RotateCcw size={17} />Reiniciar oleada</button>}
                {conBots(partida) && haJugado(partida) && <button className="btn-gris" onClick={finalizar}><Flag size={17} />Finalizar sesión</button>}
                <button className="btn-gris" onClick={salir}><LogOut size={17} />Salir sin guardar (Esc)</button>
              </div>
            </div>
          </Tapa>
        )}
        {fase === 'listo' && (
          <form className="absolute inset-x-0 bottom-0 max-h-[72%] overflow-y-auto border-t-4 border-rojo bg-carta p-4 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-6 sm:max-h-[92%] sm:w-[26rem] sm:-translate-y-1/2 sm:p-5"
            onSubmit={(e) => { e.preventDefault(); if (config.control !== 'Ratón' || sensibilidad) iniciar() }}>
            <div className="grid gap-4">
              <h2 className="text-3xl">Listo para entrenar</h2>
              <Pestanas nombre="Modo" valor={ajustes.modo} opciones={MODOS_ENTRENO.filter((m) => controlesPosibles(m).length)} cambiar={(modo) => cambiar({ modo })} />
              <AjustesPartida ajustes={ajustes} cambiar={cambiar} />
              {config.control === 'Ratón' && !sensibilidad && <MiSensibilidad obligatoria />}
              <button className="btn-rojo min-h-12 text-base" autoFocus><Play size={19} />Iniciar entrenamiento</button>
            </div>
          </form>
        )}
      </main>

      <HudAbajo config={config} fase={fase} partida={partida} reiniciar={reiniciarOleada} finalizar={finalizar} />
    </div>,
    document.body,
  )
}

function Tapa({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-fondo/80 p-4">{children}</div>
}
