import { Crosshair, Play } from 'lucide-react'
import { MODOS_AIM, PUNTOS } from '../lib/aim'
import { COLORES_MIRA, SENSIBILIDAD, sensibilidadValida, TAMANOS_MIRA, type AjustesAim } from '../lib/ajustesAim'
import { useStore } from '../lib/store'
import { Mira } from './Mira'
import { Campo, Elegir, Interruptor } from './ui'

export function PanelAjustesAim({ ajustes, cambiar, empezar }: {
  ajustes: AjustesAim; cambiar: (a: Partial<AjustesAim>) => void; empezar: () => void
}) {
  const { db, yo } = useStore()
  const mias = db.mirillas.filter((m) => m.perfil_id === yo!.id && m.sensibilidad)
  const valida = sensibilidadValida(ajustes.sensibilidad) !== null
  return (
    <form className="carta grid content-start gap-6" onSubmit={(e) => { e.preventDefault(); if (valida) empezar() }}>
      <div>
        <h2 className="text-4xl">{ajustes.modo}</h2>
        <p className="max-w-[60ch] text-gris">{MODOS_AIM[ajustes.modo].texto}</p>
      </div>

      <div className="grid gap-2">
        <Campo nombre="Tu sensibilidad de Valorant" ayuda={valida ? 'La misma que tienes en el juego, sin tocar los DPI del ratón.' : undefined}>
          <input type="number" step="any" min={SENSIBILIDAD.minima} max={SENSIBILIDAD.maxima} required className="campo max-w-40" placeholder="0.35"
            aria-invalid={!valida} value={ajustes.sensibilidad} onChange={(e) => cambiar({ sensibilidad: e.target.value })} />
        </Campo>
        {!valida && <p className="text-sm text-ambar">Escribe un número entre {SENSIBILIDAD.minima.toLocaleString('es-ES')} y {SENSIBILIDAD.maxima}.</p>}
        {mias.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {mias.map((m) => (
              <button key={m.id} type="button" className="btn-gris max-w-full" onClick={() => cambiar({ sensibilidad: String(m.sensibilidad) })}>
                <Crosshair size={16} className="shrink-0" aria-hidden />
                <span className="truncate">Usar {m.sensibilidad!.toLocaleString('es-ES', { maximumFractionDigits: 4 })} de «{m.nombre}»</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-36"><Campo nombre="Color de la mira"><Elegir valor={ajustes.color} opciones={COLORES_MIRA} cambiar={(color) => cambiar({ color })} /></Campo></div>
        <div className="w-36"><Campo nombre="Tamaño"><Elegir valor={ajustes.tamano} opciones={TAMANOS_MIRA} cambiar={(tamano) => cambiar({ tamano })} /></Campo></div>
        <div className="grid size-16 place-items-center bg-fondo"><Mira color={ajustes.color} tamano={ajustes.tamano} /></div>
      </div>

      <Interruptor activo={ajustes.sonido} cambiar={(sonido) => cambiar({ sonido })}>Sonido de acierto y fallo</Interruptor>

      <div className="grid justify-items-start gap-3">
        <button className="btn-rojo min-h-12 px-8 text-base" disabled={!valida}><Play size={19} />Empezar</button>
        <p className="max-w-[60ch] text-sm text-gris">
          Se pone a pantalla completa y captura el ratón. Con Esc lo sueltas y se pausa.
          Cada acierto da {PUNTOS.acierto} puntos, y hasta {PUNTOS.porRacha * PUNTOS.rachaMaxima} más si llevas racha. Cada fallo quita {PUNTOS.fallo}.
        </p>
      </div>
    </form>
  )
}
