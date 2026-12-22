import { useEffect, useEffectEvent, type ReactNode } from 'react'
import { LogOut, Play, Volume2, VolumeX } from 'lucide-react'
import { precision, type PartidaAim } from '../lib/aim'
import type { AjustesAim } from '../lib/ajustesAim'
import { usePartidaAim, type SesionAim } from '../lib/partidaAim'
import { num } from '../lib/util'
import { Mira } from './Mira'

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="min-w-16 text-center sm:min-w-20">
      <dt className="text-xs text-gris">{nombre}</dt>
      <dd className="font-titulo text-3xl leading-none font-semibold tabular-nums sm:text-4xl">{children}</dd>
    </div>
  )
}

export function JuegoAim({ ajustes, sensibilidad, cambiarSonido, terminar, salir }: {
  ajustes: AjustesAim; sensibilidad: number; cambiarSonido: (v: boolean) => void
  terminar: (p: PartidaAim, s: SesionAim) => void; salir: () => void
}) {
  const { caja, lienzo, fase, cuenta, segundos, partida, avisos, error, continuar } = usePartidaAim({
    modo: ajustes.modo, duracion: ajustes.duracion, sensibilidad, sonido: ajustes.sonido, alTerminar: terminar,
  })
  const enPausa = fase === 'pausa'
  const alSalir = useEffectEvent(salir)
  useEffect(() => {
    if (!enPausa) return
    // El Esc que ha soltado el ratón no debe sacar además de la partida.
    const desde = performance.now()
    const alPulsar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.repeat && performance.now() - desde > 400) alSalir() }
    document.addEventListener('keydown', alPulsar)
    return () => document.removeEventListener('keydown', alPulsar)
  }, [enPausa])

  return (
    <div ref={caja} role="dialog" aria-modal="true" aria-label={`Calentamiento de aim: ${ajustes.modo}`} className="fixed inset-0 z-50 bg-fondo select-none">
      <canvas ref={lienzo} className="absolute inset-0 size-full" />

      <dl className="pointer-events-none absolute inset-x-0 top-4 mx-auto flex w-fit max-w-full gap-2 bg-fondo/75 px-4 pt-2 pb-1.5 sm:gap-5 sm:px-6">
        <Dato nombre="Tiempo"><span className={segundos <= 5 ? 'text-rojo' : ''}>{segundos}</span></Dato>
        <Dato nombre="Puntos">{num(partida.puntos, 0)}</Dato>
        <Dato nombre="Precisión">{num(precision(partida), 0)} %</Dato>
        <Dato nombre="Racha"><span className={partida.racha >= 10 ? 'text-verde' : ''}>{partida.racha}</span></Dato>
      </dl>

      {(fase === 'cuenta' || fase === 'jugando') && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center"><Mira color={ajustes.color} tamano={ajustes.tamano} /></div>
      )}

      {fase === 'cuenta' && (
        <div className="pointer-events-none absolute inset-x-0 top-[58%] grid justify-items-center gap-3 px-4 text-center">
          <p className="bg-fondo/75 px-6 pt-3 font-titulo text-7xl leading-[.8] font-semibold tabular-nums">{Math.max(1, cuenta)}</p>
          {avisos.map((a) => <p key={a} className="max-w-[60ch] border-l-4 border-ambar bg-carta px-4 py-3 text-left text-sm">{a}</p>)}
        </div>
      )}

      {(fase === 'esperando' || enPausa) && (
        <div className="absolute inset-0 grid place-items-center bg-fondo/80 p-4">
          {fase === 'esperando' ? <p className="text-gris">Capturando el ratón. Si el navegador te pide permiso, acéptalo.</p> : (
            <div className="grid w-full max-w-md gap-5 border-t-4 border-rojo bg-carta p-6">
              <div>
                <h2 className="text-4xl">En pausa</h2>
                <p className={error ? 'text-ambar' : 'text-gris'}>{error || `Quedan ${segundos} segundos. Al continuar hay una cuenta atrás de 3.`}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button autoFocus className="btn-rojo" onClick={() => void continuar()}><Play size={17} />Continuar</button>
                <button className="btn-gris" onClick={salir}><LogOut size={17} />Salir sin guardar (Esc)</button>
                <button className="btn-icono" aria-label={ajustes.sonido ? 'Silenciar' : 'Activar el sonido'} title={ajustes.sonido ? 'Silenciar' : 'Activar el sonido'}
                  onClick={() => cambiarSonido(!ajustes.sonido)}>{ajustes.sonido ? <Volume2 size={19} /> : <VolumeX size={19} />}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
