import type { Nivel } from '../data/niveles'
import type { Progreso } from '../lib/progreso'
import { num } from '../lib/util'

/** Emoji sobre el color del rango. Es un bloque macizo para no confundirlo con el rango de Valorant. */
export function EmblemaNivel({ nivel, tamano = 'md' }: { nivel: Nivel; tamano?: 'md' | 'lg' }) {
  return (
    <span aria-hidden className={`corte inline-grid shrink-0 place-items-center leading-none ${nivel.tono} bg-current ${tamano === 'lg' ? 'size-20 text-5xl' : 'size-10 text-2xl'}`}>
      {nivel.emoji}
    </span>
  )
}

export function BarraNivel({ progreso: { xp, nivel, siguiente, parte }, gruesa }: { progreso: Progreso; gruesa?: boolean }) {
  return (
    <div role="progressbar" aria-label={siguiente ? `Progreso hacia ${siguiente.nombre}` : 'Rango máximo'}
      aria-valuemin={nivel.xp} aria-valuemax={siguiente?.xp ?? xp} aria-valuenow={xp} aria-valuetext={`${num(xp, 0)} XP`}
      className={`${nivel.tono} bg-current/20 ${gruesa ? 'h-3' : 'h-1.5'}`}>
      <div className="h-full bg-current transition-[width] duration-500" style={{ width: `${100 * parte}%` }} />
    </div>
  )
}

/** Emblema, nombre, XP y barra en una línea. Para la tarjeta del jugador y la cabecera de Entrenamiento. */
export function InsigniaNivel({ progreso }: { progreso: Progreso }) {
  const { nivel, siguiente, xp } = progreso
  return (
    <div className="flex items-center gap-3">
      <EmblemaNivel nivel={nivel} />
      <div className="min-w-0 flex-1">
        <p className="font-titulo text-2xl leading-none font-semibold"><span className="sr-only">Rango de entreno: </span>{nivel.nombre}</p>
        <div className="flex items-center gap-3">
          <div className="flex-1"><BarraNivel progreso={progreso} /></div>
          <p className="shrink-0 text-[13px] text-gris tabular-nums">{num(xp, 0)}{siguiente && ` de ${num(siguiente.xp, 0)}`} XP</p>
        </div>
      </div>
    </div>
  )
}
