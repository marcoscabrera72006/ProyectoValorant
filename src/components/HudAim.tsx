import type { ReactNode } from 'react'
import { Flag, LogOut, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { precision } from '../lib/aim'
import { conBots, type ConfigCampo, type PartidaCampo } from '../lib/entreno'
import { hsDe, mediaDe, precisionDe } from '../lib/marcador'
import type { FaseCampo } from '../lib/partidaAim'
import type { EstadoTrigger } from '../lib/trigger'
import { mmss, num } from '../lib/util'
import { SelectorMirilla } from './SelectorMirilla'

function Dato({ nombre, children, tono = '' }: { nombre: string; children: ReactNode; tono?: string }) {
  return (
    <div className="min-w-13 text-center sm:min-w-20">
      <dt className="text-[11px] leading-tight whitespace-nowrap text-gris sm:text-xs">{nombre}</dt>
      <dd className={`font-titulo text-2xl leading-none font-semibold whitespace-nowrap tabular-nums sm:text-3xl ${tono}`}>{children}</dd>
    </div>
  )
}
// En un móvil tumbado apenas hay alto: los botones se quedan en el icono para que todo quepa en una fila.
const SI_CABE = '[@media(max-height:480px)]:sr-only'
const pct = (n: number | null) => (n === null ? '–' : `${num(n, 0)} %`)

const TEXTO_TRIGGER: Record<EstadoTrigger, { t: string; tono: string }> = {
  WAITING: { t: 'Espera', tono: 'text-gris' },
  WARNING: { t: 'Atento…', tono: 'text-ambar' },
  ACTIVE: { t: '¡Dispara!', tono: 'text-rojo' },
  HIT: { t: '¡Trigger perfecto!', tono: 'text-verde' },
  MISS: { t: 'Fallo', tono: 'text-gris' },
  EARLY: { t: '¡Demasiado pronto!', tono: 'text-ambar' },
  EXPIRED: { t: '¡Demasiado tarde!', tono: 'text-gris' },
}
function estadoDe(fase: FaseCampo, p: PartidaCampo): { t: string; tono: string } {
  if (fase === 'listo' || fase === 'esperando') return { t: 'Listo', tono: 'text-gris' }
  if (fase === 'cuenta') return { t: 'Prepárate', tono: 'text-ambar' }
  if (fase === 'pausa') return { t: 'En pausa', tono: 'text-ambar' }
  if (p.modo === 'Trigger') return TEXTO_TRIGGER[p.estado]
  if (p.modo === 'Flicks') return { t: p.bots.length ? `Oleada ${p.oleada}, ${p.bots.length === 1 ? 'queda 1' : `quedan ${p.bots.length}`}` : '¡Oleada limpia!', tono: 'text-hueso' }
  return { t: 'En juego', tono: 'text-hueso' }
}

/** Arriba: qué se está jugando, cómo va y los botones de pausa, sonido y salir. */
export function HudArriba({ config, fase, partida, segundos, sonido, cambiarSonido, pausar, salir }: {
  config: ConfigCampo; fase: FaseCampo; partida: PartidaCampo; segundos: number; sonido: boolean
  cambiarSonido: (v: boolean) => void; pausar: () => void; salir: () => void
}) {
  const bots = conBots(partida)
  const { puntos, racha } = bots ? partida.marcador : partida
  const estado = estadoDe(fase, partida)
  const jugando = fase === 'jugando' || fase === 'cuenta'
  return (
    <header className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-linea/60 bg-carta px-3 py-1.5 sm:px-5 sm:py-2">
      <div className="min-w-0 flex-1 basis-28">
        <p className="truncate font-titulo text-2xl leading-none font-bold uppercase">{config.modo}</p>
        <p className="truncate text-xs text-gris">
          {bots ? [config.dificultad, config.modo === 'Flicks' && (config.movimiento === 'Strafe' ? `strafe ${config.velocidad.toLowerCase()}` : 'estático')].filter(Boolean).join(', ') : `${config.segundos} segundos`}
        </p>
      </div>
      <p className={`order-last w-full truncate text-center text-sm font-semibold sm:order-none sm:w-44 sm:text-left ${estado.tono}`} data-estado>{estado.t}</p>
      <dl className="flex gap-1 sm:gap-4">
        <Dato nombre="Tiempo" tono={config.segundos !== null && jugando && segundos <= 5 ? 'text-rojo' : ''}>{mmss(segundos)}</Dato>
        <Dato nombre="Puntos">{num(puntos, 0)}</Dato>
        <Dato nombre="Racha" tono={racha >= 10 ? 'text-verde' : ''}>{racha}</Dato>
      </dl>
      <div className="flex">
        <button type="button" className="btn-icono" aria-label={sonido ? 'Silenciar' : 'Activar el sonido'} title={sonido ? 'Silenciar' : 'Activar el sonido'} onClick={() => cambiarSonido(!sonido)}>
          {sonido ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
        {jugando
          ? <button type="button" className="btn-icono" aria-label="Pausar" title="Pausar (Esc)" onClick={pausar}><Pause size={19} /></button>
          : <button type="button" className="btn-icono" aria-label="Salir del campo" title="Salir (Esc)" onClick={salir}><LogOut size={19} /></button>}
      </div>
    </header>
  )
}

/** Abajo: la puntería, la mirilla y los controles de la sesión. */
export function HudAbajo({ config, fase, partida, reiniciar, finalizar }: {
  config: ConfigCampo; fase: FaseCampo; partida: PartidaCampo; reiniciar: () => void; finalizar: () => void
}) {
  const bots = conBots(partida)
  const jugando = fase === 'jugando' || fase === 'cuenta'
  const capturado = config.control === 'Ratón' && jugando
  const m = bots ? partida.marcador : null
  const tiempo = m && mediaDe(m.tiempos)
  return (
    <footer className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-linea/60 bg-carta px-3 py-1.5 sm:px-5 sm:py-2">
      <dl className="flex gap-3 sm:gap-4">
        <Dato nombre="Precisión">{pct(m ? precisionDe(m) : bots || !('aciertos' in partida) || !(partida.aciertos + partida.fallos) ? null : precision(partida))}</Dato>
        {m && <Dato nombre="HS">{pct(hsDe(m))}</Dato>}
        {m && <Dato nombre={config.modo === 'Trigger' ? 'Reacción' : 'Por bot'}>{tiempo === null ? '–' : `${num(tiempo!, 0)} ms`}</Dato>}
      </dl>
      <div className="w-full min-w-0 sm:w-72 lg:w-96"><SelectorMirilla compacto /></div>
      {capturado ? <p className="text-sm text-gris">{config.modo === 'Flicks' && <><kbd className="ficha font-sans">R</kbd> reinicia la oleada, </>}<kbd className="ficha font-sans">Esc</kbd> para la pausa y los controles</p> : (
        <div className="flex flex-wrap gap-2">
          {config.modo === 'Flicks' && <button type="button" className="btn-gris" disabled={fase !== 'jugando' && fase !== 'pausa'} onClick={reiniciar}><RotateCcw size={16} /><span className={SI_CABE}>Reiniciar oleada</span></button>}
          {bots && <button type="button" className="btn-gris" disabled={fase !== 'jugando' && fase !== 'pausa'} onClick={finalizar}><Flag size={16} /><span className={SI_CABE}>Finalizar sesión</span></button>}
        </div>
      )}
    </footer>
  )
}
