import { useState } from 'react'
import { Check, Lightbulb } from 'lucide-react'
import type { Categoria, Fallo } from '../types'
import { CATEGORIAS } from '../data/juego'
import { sugerir, textoRutina } from '../data/rutinas'
import { useStore } from '../lib/store'
import { hoy, uid } from '../lib/util'
import { Campo, Elegir, Formulario } from './ui'

/** Alta y edición de un fallo. También lo abre "Enviar a Entrenamiento" desde un VOD. */
export function FormFallo({ fallo, inicial = {}, cerrar }: { fallo?: Fallo; inicial?: Partial<Fallo>; cerrar: () => void }) {
  const { db, yo, crear, editar, avisar } = useStore()
  const base = { ...inicial, ...fallo }
  const [perfil, setPerfil] = useState(base.perfil_id ?? yo!.id)
  const [fecha, setFecha] = useState(base.fecha ?? hoy())
  const [categoria, setCategoria] = useState<Categoria>(base.categoria ?? 'Mecánica/Aim')
  const [descripcion, setDescripcion] = useState(base.descripcion ?? '')
  const [rutina, setRutina] = useState(base.rutina ?? '')
  const ideas = sugerir(categoria, descripcion)

  const guardar = async () => {
    const datos = {
      perfil_id: perfil, fecha, categoria, descripcion: descripcion.trim(),
      // Sin rutina propia se queda la que mejor encaja.
      rutina: rutina.trim() || textoRutina(ideas[0]),
    }
    const ok = fallo ? await editar('fallos', fallo.id, datos)
      : await crear('fallos', { id: uid(), estado: 'En progreso', vod_id: inicial.vod_id ?? null, creado: new Date().toISOString(), ...datos })
    if (ok) avisar(fallo ? 'Cambios guardados' : 'Añadido a Entrenamiento')
    return ok
  }
  return (
    <Formulario guardar={guardar} cerrar={cerrar} boton={fallo ? 'Guardar cambios' : 'Añadir a Entrenamiento'}>
      <Campo nombre="¿Qué ha fallado?">
        <input className="campo" required value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Fallé muchos tiros a la cabeza" />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo nombre="Tipo de fallo"><Elegir valor={categoria} opciones={CATEGORIAS} cambiar={setCategoria} /></Campo>
        <Campo nombre="Jugador"><Elegir valor={perfil} opciones={db.perfiles.map((p) => ({ v: p.id, t: p.nombre }))} cambiar={setPerfil} /></Campo>
        <Campo nombre="Fecha"><input type="date" className="campo" required value={fecha} onChange={(e) => setFecha(e.target.value)} /></Campo>
      </div>
      <div className="grid gap-2">
        <p className="flex items-center gap-2 text-sm font-medium"><Lightbulb size={16} className="text-ambar" aria-hidden />Rutinas recomendadas</p>
        {ideas.map((r) => {
          const puesta = rutina === textoRutina(r)
          return (
            <button key={r.titulo} type="button" aria-pressed={puesta} onClick={() => setRutina(puesta ? '' : textoRutina(r))}
              className={`grid gap-0.5 border p-3 text-left text-sm ${puesta ? 'border-verde bg-alza' : 'border-linea hover:bg-alza'}`}>
              <span className="flex items-center gap-2 font-semibold">
                {puesta && <Check size={15} className="text-verde" aria-hidden />}{r.titulo}
                {r.encaja && <span className="font-normal text-ambar">Encaja con lo que cuentas</span>}
              </span>
              <span className="text-gris">{r.pasos}</span>
            </button>
          )
        })}
      </div>
      <Campo nombre="Rutina" ayuda="Edita la recomendada o escribe la tuya. Si la dejas vacía, se guarda la primera recomendación.">
        <textarea className="campo" value={rutina} onChange={(e) => setRutina(e.target.value)} />
      </Campo>
    </Formulario>
  )
}
