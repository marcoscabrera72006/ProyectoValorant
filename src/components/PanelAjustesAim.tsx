import { Play } from 'lucide-react'
import { MODOS_AIM, PUNTOS } from '../lib/aim'
import { COLORES_MIRA, TAMANOS_MIRA, type AjustesAim } from '../lib/ajustesAim'
import { Mira } from './Mira'
import { MiSensibilidad } from './Sensibilidad'
import { Campo, Elegir, Interruptor } from './ui'

export function PanelAjustesAim({ ajustes, cambiar, empezar }: {
  ajustes: AjustesAim; cambiar: (a: Partial<AjustesAim>) => void; empezar: () => void
}) {
  return (
    <form className="carta grid content-start gap-6" onSubmit={(e) => { e.preventDefault(); empezar() }}>
      <div>
        <h2 className="text-4xl">{ajustes.modo}</h2>
        <p className="max-w-[60ch] text-gris">{MODOS_AIM[ajustes.modo].texto}</p>
      </div>

      <MiSensibilidad obligatoria />

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-36"><Campo nombre="Color de la mira"><Elegir valor={ajustes.color} opciones={COLORES_MIRA} cambiar={(color) => cambiar({ color })} /></Campo></div>
        <div className="w-36"><Campo nombre="Tamaño"><Elegir valor={ajustes.tamano} opciones={TAMANOS_MIRA} cambiar={(tamano) => cambiar({ tamano })} /></Campo></div>
        <div className="grid size-16 place-items-center bg-fondo"><Mira color={ajustes.color} tamano={ajustes.tamano} /></div>
      </div>

      <Interruptor activo={ajustes.sonido} cambiar={(sonido) => cambiar({ sonido })}>Sonido de acierto y fallo</Interruptor>

      <div className="grid justify-items-start gap-3">
        <button className="btn-rojo min-h-12 px-8 text-base"><Play size={19} />Empezar</button>
        <p className="max-w-[60ch] text-sm text-gris">
          Se pone a pantalla completa y captura el ratón. Con Esc lo sueltas y se pausa.
          Cada acierto da {PUNTOS.acierto} puntos, y hasta {PUNTOS.porRacha * PUNTOS.rachaMaxima} más si llevas racha. Cada fallo quita {PUNTOS.fallo}.
        </p>
      </div>
    </form>
  )
}
