import { Play } from 'lucide-react'
import { TEXTO_BOTS } from '../data/entreno'
import { MODOS_AIM, PUNTOS } from '../lib/aim'
import type { AjustesAim } from '../lib/ajustesAim'
import { esModoBots, type ConfigCampo } from '../lib/entreno'
import { AjustesPartida } from './AjustesPartida'
import { ColorBolas } from './ColorBolas'
import { SelectorMirilla } from './SelectorMirilla'
import { MiSensibilidad } from './Sensibilidad'
import { Interruptor } from './ui'

export function PanelAjustesAim({ ajustes, config, cambiar, empezar }: {
  ajustes: AjustesAim; config: ConfigCampo; cambiar: (a: Partial<AjustesAim>) => void; empezar: () => void
}) {
  const { modo } = ajustes
  return (
    <form className="carta grid content-start gap-6" onSubmit={(e) => { e.preventDefault(); empezar() }}>
      <div>
        <h2 className="text-4xl">{modo}</h2>
        <p className="max-w-[60ch] text-gris">{esModoBots(modo) ? TEXTO_BOTS[modo] : MODOS_AIM[modo].texto}</p>
      </div>
      <AjustesPartida ajustes={ajustes} cambiar={cambiar} />
      <SelectorMirilla />
      {!esModoBots(modo) && <ColorBolas />}
      {config.control === 'Ratón' && <MiSensibilidad obligatoria />}
      <Interruptor activo={ajustes.sonido} cambiar={(sonido) => cambiar({ sonido })}>Sonidos del entrenamiento</Interruptor>

      <div className="grid justify-items-start gap-3">
        <button className="btn-rojo min-h-12 px-8 text-base"><Play size={19} />Iniciar entrenamiento</button>
        <p className="max-w-[60ch] text-sm text-gris">
          {config.control === 'Ratón' && 'Se pone a pantalla completa y captura el ratón. Con Esc lo sueltas y se pausa. '}
          {modo === 'Trigger' && 'Cuanto antes dispares, más puntos. Adelantarte o fallar quita 50 y corta la racha; dejarlo pasar solo la corta.'}
          {modo === 'Flicks' && 'A la cabeza, más puntos y cae de uno. Fallar quita 50 y corta la racha.'}
          {!esModoBots(modo) && `Cada acierto da ${PUNTOS.acierto} puntos, y hasta ${PUNTOS.porRacha * PUNTOS.rachaMaxima} más si llevas racha. Cada fallo quita ${PUNTOS.fallo}. Cuenta para la semana de aim.`}
        </p>
      </div>
    </form>
  )
}
