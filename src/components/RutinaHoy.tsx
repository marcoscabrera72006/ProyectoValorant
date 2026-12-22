import { Check, Dumbbell } from 'lucide-react'
import { XP } from '../data/niveles'
import { progresoDe } from '../lib/progreso'
import { useStore } from '../lib/store'
import { hoy, uid } from '../lib/util'
import type { Fallo, RutinaHecha } from '../types'

/** Cuántos días se ha hecho la rutina de un fallo. */
export function DiasRutina({ fallo }: { fallo: Fallo }) {
  const n = useStore().db.rutinas_hechas.filter((r) => r.fallo_id === fallo.id).length
  return n ? <span className="text-sm text-gris">Rutina hecha {n === 1 ? '1 día' : `${n} días`}</span> : null
}

/** Para apuntar que hoy se ha hecho la rutina. Solo sale en los fallos propios que siguen abiertos. */
export function RutinaHoy({ fallo }: { fallo: Fallo }) {
  const { db, yo, crear, borrar, avisar } = useStore()
  const deHoy = db.rutinas_hechas.find((r) => r.fallo_id === fallo.id && r.fecha === hoy())
  if (fallo.perfil_id !== yo!.id || fallo.estado !== 'En progreso') return null
  const marcar = async () => {
    if (deHoy) { await borrar('rutinas_hechas', deHoy.id); return }
    const nueva: RutinaHecha = { id: uid(), perfil_id: yo!.id, fallo_id: fallo.id, categoria: fallo.categoria, fecha: hoy(), creado: new Date().toISOString() }
    const gana = progresoDe({ ...db, rutinas_hechas: [...db.rutinas_hechas, nueva] }, yo!.id).xp - progresoDe(db, yo!.id).xp
    if (await crear('rutinas_hechas', nueva))
      avisar(gana ? `¡Rutina hecha! +${gana} XP` : `¡Rutina hecha! Hoy ya habías sumado por ${XP.rutinasDia} rutinas, que es el máximo.`)
  }
  return (
    <button className="btn-gris" aria-pressed={!!deHoy} title={deHoy ? 'Pulsa para desmarcarla' : undefined} onClick={() => void marcar()}>
      {deHoy ? <><Check size={16} className="text-verde" />Rutina de hoy hecha</> : <><Dumbbell size={16} />Hoy he hecho la rutina</>}
    </button>
  )
}
