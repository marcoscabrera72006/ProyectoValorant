import { useState } from 'react'
import type { PlantillaRutina } from '../data/rutinasEntreno'
import { ejerciciosDePlantilla } from '../lib/rutinasEntreno'
import { useStore } from '../lib/store'
import { hoy, uid } from '../lib/util'
import type { DireccionMetrica } from '../types'
import { Campo, Elegir, Formulario, Modal } from './ui'

const LIBRE = '__libre__'

export function FormSesionRutina({
  plantillas,
  inicial,
  minutosIniciales,
  cerrar,
}: {
  plantillas: PlantillaRutina[]
  inicial?: PlantillaRutina
  minutosIniciales?: number
  cerrar: () => void
}) {
  const { yo, crear, avisar } = useStore()
  const [seleccion, setSeleccion] = useState<string>(inicial?.id ?? plantillas[0]?.id ?? LIBRE)
  const plantilla = plantillas.find((p) => p.id === seleccion)
  const ejercicios = plantilla ? ejerciciosDePlantilla(plantilla) : []
  const esMulti = ejercicios.length > 1 || (!!plantilla?.ejercicios && plantilla.ejercicios.length > 0)

  const [nombreLibre, setNombreLibre] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const [minutos, setMinutos] = useState(
    minutosIniciales ? String(minutosIniciales) : inicial?.minutos ? String(inicial.minutos) : plantillas[0]?.minutos ? String(plantillas[0].minutos) : '15',
  )
  const [marca, setMarca] = useState('')
  const [marcasEj, setMarcasEj] = useState<Record<string, string>>({})
  const [unidadLibre, setUnidadLibre] = useState('')
  const [dirLibre, setDirLibre] = useState<DireccionMetrica>('mayor')
  const [notas, setNotas] = useState('')

  const cambiarPlantilla = (id: string) => {
    setSeleccion(id)
    const p = plantillas.find((x) => x.id === id)
    if (p?.minutos) setMinutos(String(p.minutos))
    setMarca('')
    setMarcasEj({})
  }

  return (
    <Modal titulo="Registrar sesión" cerrar={cerrar}>
      <Formulario
        cerrar={cerrar}
        boton="Guardar sesión"
        guardar={async () => {
          const nombre = seleccion === LIBRE ? nombreLibre.trim() : plantilla?.nombre ?? ''
          if (!nombre) { avisar('Escribe el nombre de la rutina.', true); return false }

          const minNum = minutos.trim() ? Number(minutos) : null
          if (minNum !== null && (!Number.isFinite(minNum) || minNum <= 0)) {
            avisar('Los minutos tienen que ser un número positivo.', true)
            return false
          }

          if (esMulti && plantilla) {
            const marcasLimpias: Record<string, number> = {}
            for (const ej of ejercicios) {
              const raw = (marcasEj[ej.id] ?? '').trim()
              if (!raw) continue
              const n = Number(raw)
              if (!Number.isFinite(n)) {
                avisar(`La puntuación de «${ej.nombre}» tiene que ser un número válido.`, true)
                return false
              }
              marcasLimpias[ej.id] = n
            }
            if (!Object.keys(marcasLimpias).length) {
              avisar('Apunta al menos la puntuación de un ejercicio.', true)
              return false
            }

            const ok = await crear('sesiones_rutina', {
              id: uid(),
              perfil_id: yo!.id,
              rutina_id: plantilla.id,
              nombre_rutina: nombre,
              fecha,
              minutos: minNum ? Math.round(minNum) : null,
              marca: ejercicios.length === 1 ? marcasLimpias[ejercicios[0].id] ?? null : null,
              unidad: ejercicios.length === 1 ? ejercicios[0].unidad : '',
              direccion: ejercicios.length === 1 ? ejercicios[0].direccion : 'mayor',
              marcas: marcasLimpias,
              notas: notas.trim(),
              creado: new Date().toISOString(),
            })
            if (ok) avisar('Sesión guardada')
            return ok
          }

          const marcaNum = marca.trim() ? Number(marca) : null
          if (marcaNum !== null && !Number.isFinite(marcaNum)) {
            avisar('La marca tiene que ser un número válido.', true)
            return false
          }
          if (plantilla?.tiene_marca && marcaNum === null) {
            avisar(`Apunta tu marca (${plantilla.unidad || 'valor'}) para entrar en el ranking.`, true)
            return false
          }

          const ok = await crear('sesiones_rutina', {
            id: uid(),
            perfil_id: yo!.id,
            rutina_id: seleccion === LIBRE ? null : plantilla?.id ?? null,
            nombre_rutina: nombre,
            fecha,
            minutos: minNum ? Math.round(minNum) : null,
            marca: marcaNum,
            unidad: seleccion === LIBRE ? unidadLibre.trim() : plantilla?.unidad ?? '',
            direccion: seleccion === LIBRE ? dirLibre : plantilla?.direccion ?? 'mayor',
            marcas: {},
            notas: notas.trim(),
            creado: new Date().toISOString(),
          })
          if (ok) avisar('Sesión guardada')
          return ok
        }}
      >
        <Campo nombre="Rutina">
          <Elegir
            valor={seleccion}
            cambiar={cambiarPlantilla}
            opciones={[
              ...plantillas.map((p) => ({ v: p.id, t: `${p.nombre}${p.esEquipo ? ' (equipo)' : ''}` })),
              { v: LIBRE, t: 'Otra rutina libre…' },
            ]}
          />
        </Campo>

        {plantilla?.pasos && (
          <p className="border-l-2 border-linea pl-3 text-sm text-gris">{plantilla.pasos}</p>
        )}

        {seleccion === LIBRE && (
          <Campo nombre="Nombre de tu rutina">
            <input className="campo" required maxLength={80} value={nombreLibre} onChange={(e) => setNombreLibre(e.target.value)} placeholder="Ej.: Aimlabs Tracking 15 min" />
          </Campo>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Fecha">
            <input type="date" className="campo" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Campo>
          <Campo nombre="Minutos">
            <input type="number" min={1} max={360} className="campo" value={minutos} onChange={(e) => setMinutos(e.target.value)} placeholder="15" />
          </Campo>
        </div>

        {/* Puntuaciones de rutina multi-ejercicio */}
        {esMulti ? (
          <div className="grid gap-2.5 border border-linea bg-fondo/60 p-3">
            <span className="text-sm font-medium">Puntuaciones de cada ejercicio</span>
            {ejercicios.map((ej, idx) => {
              const repetido = ejercicios.filter((x) => x.nombre === ej.nombre).length > 1
              const serie = repetido ? ejercicios.slice(0, idx + 1).filter((x) => x.nombre === ej.nombre).length : 0
              return (
                <div key={ej.id} className="grid grid-cols-[1fr_7.5rem] items-center gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {ej.nombre}{serie > 0 ? ` (#${serie})` : ''}
                    </p>
                    <p className="text-xs text-gris">
                      {ej.objetivo != null
                        ? `Bien: ${ej.direccion === 'mayor' ? '≥' : '≤'} ${ej.objetivo}${ej.unidad ? ` ${ej.unidad}` : ''}`
                        : `${ej.unidad || 'valor'} · ${ej.direccion === 'mayor' ? 'más alto mejor' : 'menos tiempo mejor'}`}
                    </p>
                  </div>
                  <input
                    type="number"
                    step="any"
                    className="campo"
                    value={marcasEj[ej.id] ?? ''}
                    onChange={(e) => setMarcasEj((prev) => ({ ...prev, [ej.id]: e.target.value }))}
                    placeholder={ej.objetivo != null ? String(ej.objetivo) : ej.unidad === 's' ? '52' : '20'}
                    aria-label={`Puntuación de ${ej.nombre}${serie > 0 ? ` serie ${serie}` : ''}`}
                  />
                </div>
              )
            })}
          </div>
        ) : (plantilla?.tiene_marca || seleccion === LIBRE) && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              nombre={plantilla?.unidad ? `Marca (${plantilla.unidad})` : 'Marca / puntuación (opcional)'}
              ayuda={plantilla ? (plantilla.direccion === 'mayor' ? 'Cuanto más alto, mejor' : 'Cuanto menos tiempo, mejor') : undefined}
            >
              <input
                type="number"
                step="any"
                className="campo"
                required={!!plantilla?.tiene_marca}
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                placeholder={plantilla?.unidad === 's' ? '52' : '22'}
              />
            </Campo>

            {seleccion === LIBRE && (
              <Campo nombre="Unidad (opcional)">
                <input className="campo" value={unidadLibre} onChange={(e) => setUnidadLibre(e.target.value)} placeholder="bots, s, bajas…" />
              </Campo>
            )}
          </div>
        )}

        {seleccion === LIBRE && marca.trim() && (
          <Campo nombre="Cómo se ordena">
            <Elegir
              valor={dirLibre}
              cambiar={setDirLibre}
              opciones={[
                { v: 'mayor', t: 'Cuanto más alto, mejor' },
                { v: 'menor', t: 'Cuanto más bajo, mejor' },
              ]}
            />
          </Campo>
        )}

        <Campo nombre="Notas (opcional)">
          <input className="campo" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Sensaciones o arma usada…" />
        </Campo>
      </Formulario>
    </Modal>
  )
}
