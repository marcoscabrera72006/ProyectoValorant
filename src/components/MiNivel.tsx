import { useEffect, useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { progresoDe } from '../lib/progreso'
import { useStore } from '../lib/store'
import { InsigniaNivel } from './InsigniaNivel'

/** Mi rango de entreno, arriba en Entrenamiento. Avisa si subo mientras estoy en la página. */
export function MiNivel() {
  const { db, yo, avisar } = useStore()
  const progreso = progresoDe(db, yo!.id)
  const { nivel } = progreso
  const anterior = useRef(nivel)
  useEffect(() => {
    if (nivel.xp > anterior.current.xp) avisar(`${nivel.emoji} ¡Subes a ${nivel.nombre}! ${nivel.frase}`)
    anterior.current = nivel
  }, [nivel, avisar])
  return (
    <Link to="/entrenamiento?ver=progreso" className="mb-6 flex items-center gap-3 bg-carta px-5 py-4 hover:bg-alza" aria-label="Ver mi rango de entreno y mis gráficas">
      <div className="min-w-0 flex-1"><InsigniaNivel progreso={progreso} /></div>
      <ChevronRight size={20} className="shrink-0 text-gris" aria-hidden />
    </Link>
  )
}
