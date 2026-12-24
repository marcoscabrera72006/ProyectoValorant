import { DIFICULTADES, MOVIMIENTOS, VELOCIDADES } from '../data/entreno'
import { DURACION_OFICIAL } from '../lib/aim'
import { controlesPosibles, type AjustesAim } from '../lib/ajustesAim'
import { esModoBots } from '../lib/entreno'
import type { VelocidadStrafe } from '../types'
import { Pestanas } from './ui'

const AYUDA_CONTROL = {
  'Ratón': 'Como en Valorant: el ratón gira la cámara con tu sensibilidad.',
  Puntero: 'La mirilla sigue al puntero y la cámara no se mueve. No usa tu sensibilidad.',
  'Táctil': 'Arrastra el dedo para apuntar y dispara con el botón.',
} as const

/** Dificultad, movimiento, duración y control. Es lo mismo en la página y en el campo antes de empezar. */
export function AjustesPartida({ ajustes, cambiar }: { ajustes: AjustesAim; cambiar: (a: Partial<AjustesAim>) => void }) {
  const bots = esModoBots(ajustes.modo)
  const controles = controlesPosibles(ajustes.modo)
  const control = controles.includes(ajustes.control) ? ajustes.control : controles[0]
  const fila = (nombre: string, contenido: React.ReactNode) => (
    <div className="grid justify-items-start gap-1.5"><span className="text-sm font-medium">{nombre}</span>{contenido}</div>
  )
  return (
    <div className="grid gap-4">
      {bots && fila('Dificultad', <Pestanas nombre="Dificultad" valor={ajustes.dificultad} opciones={DIFICULTADES} cambiar={(dificultad) => cambiar({ dificultad })} />)}
      {ajustes.modo === 'Flicks' && fila('Movimiento de los bots', (
        <div className="flex max-w-full flex-wrap gap-2">
          <Pestanas nombre="Movimiento" valor={ajustes.movimiento} opciones={MOVIMIENTOS} cambiar={(movimiento) => cambiar({ movimiento })} />
          {ajustes.movimiento === 'Strafe' && (
            <Pestanas nombre="Velocidad" valor={ajustes.velocidad} opciones={Object.keys(VELOCIDADES) as VelocidadStrafe[]} cambiar={(velocidad) => cambiar({ velocidad })} />
          )}
        </div>
      ))}
      {fila('Duración', bots ? (
        <Pestanas nombre="Duración" valor={ajustes.sinLimite ? 'libre' : 'fija'} cambiar={(v) => cambiar({ sinLimite: v === 'libre' })}
          opciones={[{ v: 'fija', t: `${DURACION_OFICIAL} s para el récord` }, { v: 'libre', t: 'Sin límite' }]} />
      ) : (
        <Pestanas nombre="Duración" valor={`${ajustes.duracion}`} cambiar={(v) => cambiar({ duracion: v === '30' ? 30 : DURACION_OFICIAL })}
          opciones={[{ v: `${DURACION_OFICIAL}`, t: '60 s para el ranking' }, { v: '30', t: '30 s para calentar' }]} />
      ))}
      {controles.length > 1 && fila('Control', (
        <>
          <Pestanas nombre="Control" valor={control} opciones={controles} cambiar={(c) => cambiar({ control: c })} />
          <span className="text-sm text-gris">{AYUDA_CONTROL[control]}</span>
        </>
      ))}
    </div>
  )
}
