import { hsDe, precisionDe } from '../lib/marcador'
import { rankingSesiones } from '../lib/sesionAim'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { aISO, fechaCorta, num } from '../lib/util'
import type { Dificultad, ModoBots, Movimiento } from '../types'
import { Vacio } from './ui'

/** El récord de cada uno en lo mismo que se va a jugar: comparar dificultades distintas no diría nada. */
export function RankingBots({ modo, dificultad, movimiento }: { modo: ModoBots; dificultad: Dificultad; movimiento: Movimiento }) {
  const { db, yo } = useStore()
  const ranking = rankingSesiones(db, { modo, dificultad, movimiento })
  const que = `${dificultad.toLowerCase()}${modo === 'Flicks' ? (movimiento === 'Strafe' ? ' con strafe' : ' sin movimiento') : ''}`
  return (
    <section className="carta grid content-start gap-4">
      <div>
        <h2 className="text-4xl">Récords de {modo}</h2>
        <p className="text-gris">La mejor sesión de 60 segundos de cada uno en dificultad {que}.</p>
      </div>
      {backend.pendientes.has('sesiones_aim') ? (
        <Vacio>Las sesiones de Trigger y Flicks todavía no se pueden guardar: falta crear su tabla en Supabase. Puedes entrenar igualmente.</Vacio>
      ) : !ranking.length ? <Vacio>Nadie tiene marca en {modo}, dificultad {que}. La primera es la que hay que batir.</Vacio> : (
        <ol className="grid gap-1">
          {ranking.map(({ perfil, sesion: s }, i) => {
            const mia = perfil.id === yo!.id
            return (
              <li key={perfil.id} className={`flex items-center gap-3 border-l-4 px-3 py-2.5 ${mia ? 'border-rojo bg-alza' : 'border-transparent bg-fondo'}`}>
                <span className={`w-7 shrink-0 pt-1 text-center font-titulo text-3xl leading-none font-semibold tabular-nums ${i === 0 ? 'text-ambar' : 'text-gris'}`}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{perfil.nombre}{mia && <span className="font-normal text-gris"> (yo)</span>}</p>
                  <p className="flex flex-wrap gap-x-4 text-sm text-gris">
                    {s.ms_medio !== null && <span>{num(s.ms_medio, 0)} ms{modo === 'Flicks' ? ' por bot' : ''}</span>}
                    <span>{num(precisionDe(s) ?? 0, 0)} % de precisión</span>
                    <span>{num(hsDe(s) ?? 0, 0)} % HS</span>
                    {s.control !== 'Ratón' && <span>{s.control === 'Puntero' ? 'Puntero libre' : 'Táctil'}</span>}
                    <span>{fechaCorta(aISO(new Date(s.creado)))}</span>
                  </p>
                </div>
                <span className="pt-1 font-titulo text-3xl leading-none font-semibold tabular-nums">{num(s.puntos, 0)}</span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
