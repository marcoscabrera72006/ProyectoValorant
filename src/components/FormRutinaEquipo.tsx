import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { CATEGORIAS } from '../data/juego'
import { RUTINAS_BASE } from '../data/rutinasEntreno'
import { useStore } from '../lib/store'
import { uid } from '../lib/util'
import type { Categoria, DireccionMetrica, EjercicioRutina, RutinaEquipo } from '../types'
import { Campo, Elegir, Formulario, Modal } from './ui'

export function FormRutinaEquipo({ rutina, cerrar }: { rutina?: RutinaEquipo; cerrar: () => void }) {
  const { yo, crear, editar, avisar } = useStore()
  const [nombre, setNombre] = useState(rutina?.nombre ?? '')
  const [categoria, setCategoria] = useState<Categoria>(rutina?.categoria ?? 'Mecánica/Aim')
  const [pasos, setPasos] = useState(rutina?.pasos ?? '')
  const [minutos, setMinutos] = useState(rutina?.minutos ? String(rutina.minutos) : '20')
  const [ejercicios, setEjercicios] = useState<EjercicioRutina[]>(() => {
    if (rutina?.ejercicios && rutina.ejercicios.length > 0) return rutina.ejercicios
    if (rutina?.tiene_marca) {
      return [{ id: uid(), nombre: rutina.nombre, unidad: rutina.unidad, direccion: rutina.direccion }]
    }
    return [
      { id: uid(), nombre: '30 bots en Difícil', unidad: 'bots', direccion: 'mayor' },
      { id: uid(), nombre: 'Deathmatch', unidad: 'bajas', direccion: 'mayor' },
    ]
  })

  const actualizarEj = (id: string, cambios: Partial<EjercicioRutina>) => {
    setEjercicios((prev) => prev.map((e) => (e.id === id ? { ...e, ...cambios } : e)))
  }

  const anadirPreset = (p: (typeof RUTINAS_BASE)[number]) => {
    if (ejercicios.some((e) => e.nombre.toLowerCase() === p.nombre.toLowerCase())) return
    setEjercicios((prev) => [...prev, { id: uid(), nombre: p.nombre, unidad: p.unidad, direccion: p.direccion }])
  }

  const anadirVacio = () => {
    setEjercicios((prev) => [...prev, { id: uid(), nombre: '', unidad: 'pts', direccion: 'mayor' }])
  }

  const quitarEj = (id: string) => {
    setEjercicios((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <Modal titulo={rutina ? 'Editar rutina personalizada' : 'Crear rutina personalizada'} cerrar={cerrar} grande>
      <Formulario
        cerrar={cerrar}
        boton={rutina ? 'Guardar cambios' : 'Crear rutina'}
        guardar={async () => {
          const n = nombre.trim()
          if (!n) { avisar('Ponle un nombre a la rutina.', true); return false }
          const minNum = minutos.trim() ? Number(minutos) : null
          if (minNum !== null && (!Number.isFinite(minNum) || minNum <= 0)) {
            avisar('Los minutos tienen que ser un número mayor que cero.', true)
            return false
          }

          const limpios = ejercicios
            .map((e) => ({ ...e, nombre: e.nombre.trim(), unidad: e.unidad.trim() }))
            .filter((e) => e.nombre.length > 0)

          const datos = {
            nombre: n,
            categoria,
            pasos: pasos.trim(),
            minutos: minNum ? Math.round(minNum) : null,
            tiene_marca: limpios.length > 0,
            unidad: limpios.length === 1 ? limpios[0].unidad : '',
            direccion: (limpios.length === 1 ? limpios[0].direccion : 'mayor') as DireccionMetrica,
            ejercicios: limpios,
          }

          const ok = rutina
            ? await editar('rutinas_equipo', rutina.id, datos)
            : await crear('rutinas_equipo', {
                id: uid(),
                creado_por: yo!.id,
                creado: new Date().toISOString(),
                ...datos,
              })
          if (ok) avisar(rutina ? 'Rutina actualizada' : 'Rutina creada para el equipo')
          return ok
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Campo nombre="Nombre de la rutina">
              <input className="campo" required maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Pre-scrim Er Melo" />
            </Campo>
          </div>
          <Campo nombre="Duración (min)">
            <input type="number" min={1} max={240} className="campo" value={minutos} onChange={(e) => setMinutos(e.target.value)} placeholder="20" />
          </Campo>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Categoría">
            <Elegir valor={categoria} opciones={CATEGORIAS} cambiar={setCategoria} />
          </Campo>
          <Campo nombre="Descripción breve (opcional)">
            <input className="campo" value={pasos} onChange={(e) => setPasos(e.target.value)} placeholder="Orden, descanso o enfoque de la sesión…" />
          </Campo>
        </div>

        {/* Bloque de ejercicios medibles */}
        <div className="grid gap-3 border border-linea bg-fondo/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">Ejercicios y puntuaciones ({ejercicios.length})</p>
              <p className="text-xs text-gris">Cada ejercicio se compara con tu media y la del equipo.</p>
            </div>
            <button type="button" className="btn-gris" onClick={anadirVacio}>
              <Plus size={15} />Ejercicio libre
            </button>
          </div>

          {/* Atajos 1 clic desde el catálogo */}
          <div className="flex flex-wrap gap-1.5">
            {RUTINAS_BASE.map((p) => {
              const yaEsta = ejercicios.some((e) => e.nombre.toLowerCase() === p.nombre.toLowerCase())
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={yaEsta}
                  onClick={() => anadirPreset(p)}
                  className={`px-2.5 py-1 text-xs transition-colors ${
                    yaEsta ? 'bg-alza/40 text-gris/50' : 'bg-alza text-hueso hover:bg-linea'
                  }`}
                >
                  + {p.nombre}
                </button>
              )
            })}
          </div>

          {ejercicios.length > 0 && (
            <div className="grid gap-2">
              {ejercicios.map((ej, idx) => (
                <div key={ej.id} className="grid grid-cols-1 gap-2 border-t border-linea/70 pt-2 sm:grid-cols-[1fr_6rem_9.5rem_auto] sm:items-center">
                  <input
                    className="campo"
                    required
                    value={ej.nombre}
                    onChange={(e) => actualizarEj(ej.id, { nombre: e.target.value })}
                    placeholder={`Ejercicio ${idx + 1} (ej. 30 bots Difícil)`}
                    aria-label={`Nombre del ejercicio ${idx + 1}`}
                  />
                  <input
                    className="campo"
                    value={ej.unidad}
                    onChange={(e) => actualizarEj(ej.id, { unidad: e.target.value })}
                    placeholder="bots, s…"
                    aria-label={`Unidad del ejercicio ${idx + 1}`}
                  />
                  <select
                    className="campo"
                    value={ej.direccion}
                    onChange={(e) => actualizarEj(ej.id, { direccion: e.target.value as DireccionMetrica })}
                    aria-label={`Orden del ejercicio ${idx + 1}`}
                  >
                    <option value="mayor">Más alto mejor</option>
                    <option value="menor">Menos tiempo mejor</option>
                  </select>
                  <button
                    type="button"
                    className="btn-icono justify-self-end"
                    aria-label={`Quitar ejercicio ${ej.nombre || idx + 1}`}
                    onClick={() => quitarEj(ej.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Formulario>
    </Modal>
  )
}
