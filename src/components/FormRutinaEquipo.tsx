import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { CATEGORIAS } from '../data/juego'
import { RUTINAS_BASE } from '../data/rutinasEntreno'
import { useStore } from '../lib/store'
import { normaliza, uid } from '../lib/util'
import type { Categoria, DireccionMetrica, EjercicioRutina, RutinaEquipo } from '../types'
import { Campo, Elegir, Formulario, Modal } from './ui'

interface FilaEjercicio {
  id: string
  nombre: string
  unidad: string
  direccion: DireccionMetrica
  objetivo: string
  origen_id: string | null
}

const aFila = (e: EjercicioRutina): FilaEjercicio => ({
  id: e.id,
  nombre: e.nombre,
  unidad: e.unidad,
  direccion: e.direccion,
  objetivo: e.objetivo != null ? String(e.objetivo) : '',
  origen_id: e.origen_id ?? null,
})

export function FormRutinaEquipo({ rutina, cerrar }: { rutina?: RutinaEquipo; cerrar: () => void }) {
  const { yo, crear, editar, avisar } = useStore()
  const [nombre, setNombre] = useState(rutina?.nombre ?? '')
  const [categoria, setCategoria] = useState<Categoria>(rutina?.categoria ?? 'Mecánica/Aim')
  const [pasos, setPasos] = useState(rutina?.pasos ?? '')
  const [minutos, setMinutos] = useState(rutina?.minutos ? String(rutina.minutos) : '20')
  const [ejercicios, setEjercicios] = useState<FilaEjercicio[]>(() => {
    if (rutina?.ejercicios && rutina.ejercicios.length > 0) return rutina.ejercicios.map(aFila)
    if (rutina?.tiene_marca) {
      return [{ id: uid(), nombre: rutina.nombre, unidad: rutina.unidad, direccion: rutina.direccion, objetivo: '', origen_id: null }]
    }
    return [
      { id: uid(), nombre: '30 bots en Difícil', unidad: 'bots', direccion: 'mayor', objetivo: '18', origen_id: 'base-bots-dificil' },
      { id: uid(), nombre: 'Deathmatch', unidad: 'bajas', direccion: 'mayor', objetivo: '32', origen_id: 'base-deathmatch' },
    ]
  })

  const actualizarEj = (id: string, cambios: Partial<FilaEjercicio>) => {
    setEjercicios((prev) => prev.map((e) => (e.id === id ? { ...e, ...cambios } : e)))
  }

  /** Permite añadir el mismo ejercicio todas las veces que quieras (ej. 2 o 3 series). */
  const anadirPreset = (p: (typeof RUTINAS_BASE)[number]) => {
    setEjercicios((prev) => [
      ...prev,
      { id: uid(), nombre: p.nombre, unidad: p.unidad, direccion: p.direccion, objetivo: '', origen_id: p.id },
    ])
  }

  const anadirVacio = () => {
    setEjercicios((prev) => [...prev, { id: uid(), nombre: '', unidad: 'bots', direccion: 'mayor', objetivo: '', origen_id: null }])
  }

  const quitarEj = (id: string) => {
    setEjercicios((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <Modal titulo={rutina ? 'Editar rutina del equipo' : 'Publicar rutina para el equipo'} cerrar={cerrar} grande>
      <Formulario
        cerrar={cerrar}
        boton={rutina ? 'Guardar cambios' : 'Publicar para el equipo'}
        guardar={async () => {
          const n = nombre.trim()
          if (!n) { avisar('Ponle un nombre a la rutina.', true); return false }
          const minNum = minutos.trim() ? Number(minutos) : null
          if (minNum !== null && (!Number.isFinite(minNum) || minNum <= 0)) {
            avisar('Los minutos tienen que ser un número mayor que cero.', true)
            return false
          }

          const limpios: EjercicioRutina[] = []
          for (const e of ejercicios) {
            const nom = e.nombre.trim()
            if (!nom) continue
            const obj = e.objetivo.trim() ? Number(e.objetivo) : null
            if (obj !== null && !Number.isFinite(obj)) {
              avisar(`La referencia de «${nom}» tiene que ser un número válido.`, true)
              return false
            }
            const baseMatch = RUTINAS_BASE.find((b) => normaliza(b.nombre) === normaliza(nom))
            limpios.push({
              id: e.id,
              nombre: nom,
              unidad: e.unidad.trim(),
              direccion: e.direccion,
              objetivo: obj,
              origen_id: e.origen_id ?? baseMatch?.id ?? null,
            })
          }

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
          if (ok) avisar(rutina ? 'Rutina actualizada' : 'Rutina publicada para todo el equipo')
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
            <input className="campo" value={pasos} onChange={(e) => setPasos(e.target.value)} placeholder="Orden, descanso o enfoque…" />
          </Campo>
        </div>

        {/* Bloque de ejercicios medibles (repetibles y sincronizados) */}
        <div className="grid gap-3 border border-linea bg-fondo/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">Ejercicios ({ejercicios.length})</p>
              <p className="text-xs text-gris">Puedes añadir el mismo varias veces (series). Se sincronizan solos con su tarjeta individual.</p>
            </div>
            <button type="button" className="btn-gris" onClick={anadirVacio}>
              <Plus size={15} />Ejercicio libre
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {RUTINAS_BASE.map((p) => {
              const veces = ejercicios.filter((e) => e.origen_id === p.id || normaliza(e.nombre) === normaliza(p.nombre)).length
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => anadirPreset(p)}
                  className="bg-alza px-2.5 py-1 text-xs text-hueso transition-colors hover:bg-linea"
                >
                  + {p.nombre}{veces > 0 ? ` (×${veces})` : ''}
                </button>
              )
            })}
          </div>

          {ejercicios.length > 0 && (
            <div className="grid gap-2">
              <div className="hidden grid-cols-[1fr_5.5rem_5.5rem_8.5rem_2.5rem] gap-2 text-[11px] text-gris sm:grid">
                <span>Ejercicio</span>
                <span>Referencia</span>
                <span>Unidad</span>
                <span>Orden</span>
                <span />
              </div>
              {ejercicios.map((ej, idx) => (
                <div key={ej.id} className="grid grid-cols-2 gap-2 border-t border-linea/70 pt-2 sm:grid-cols-[1fr_5.5rem_5.5rem_8.5rem_2.5rem] sm:items-center">
                  <input
                    className="campo col-span-2 sm:col-span-1"
                    required
                    value={ej.nombre}
                    onChange={(e) => actualizarEj(ej.id, { nombre: e.target.value, origen_id: null })}
                    placeholder={`Ejercicio ${idx + 1}`}
                    aria-label={`Nombre del ejercicio ${idx + 1}`}
                  />
                  <input
                    type="number"
                    step="any"
                    className="campo"
                    value={ej.objetivo}
                    onChange={(e) => actualizarEj(ej.id, { objetivo: e.target.value })}
                    placeholder="Ej. 20"
                    title="Cuántos bots / segundos están bien más o menos"
                    aria-label={`Referencia del ejercicio ${idx + 1}`}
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
                    <option value="mayor">Más alto</option>
                    <option value="menor">Menos tiempo</option>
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
