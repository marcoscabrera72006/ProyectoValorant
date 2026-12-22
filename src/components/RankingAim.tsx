import { rankingAim } from '../lib/calculos'
import { numSens } from '../lib/sensibilidad'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { aISO, fechaCorta, num } from '../lib/util'
import type { ModoAim } from '../types'
import { Vacio } from './ui'

export function RankingAim({ modo }: { modo: ModoAim }) {
  const { db, yo } = useStore()
  const ranking = rankingAim(db, modo)
  return (
    <section className="carta grid content-start gap-4">
      <div>
        <h2 className="text-4xl">Ranking de {modo}</h2>
        <p className="text-gris">La mejor partida de 60 segundos de cada uno.</p>
      </div>
      {backend.pendientes.has('puntuaciones_aim') ? (
        <Vacio>El ranking todavía no está activado: falta crear su tabla en Supabase. Puedes jugar igualmente, pero las marcas no se guardan.</Vacio>
      ) : !ranking.length ? <Vacio>Nadie tiene marca en {modo}. La primera que hagas es récord del equipo.</Vacio> : (
        <ol className="grid gap-1">
          {ranking.map(({ perfil, marca }, i) => {
            const mia = perfil.id === yo!.id
            return (
              <li key={perfil.id} className={`flex items-center gap-3 border-l-4 px-3 py-2.5 ${mia ? 'border-rojo bg-alza' : 'border-transparent bg-fondo'}`}>
                <span className={`w-7 shrink-0 pt-1 text-center font-titulo text-3xl leading-none font-semibold tabular-nums ${i === 0 ? 'text-ambar' : 'text-gris'}`}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{perfil.nombre}{mia && <span className="font-normal text-gris"> (yo)</span>}</p>
                  <p className="flex flex-wrap gap-x-4 text-sm text-gris">
                    <span>{num(marca.precision)} % de precisión</span>
                    <span>Sens. {numSens(marca.sensibilidad)}</span>
                    <span>{fechaCorta(aISO(new Date(marca.creado)))}</span>
                  </p>
                </div>
                <span className="pt-1 font-titulo text-3xl leading-none font-semibold tabular-nums">{num(marca.puntos, 0)}</span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
