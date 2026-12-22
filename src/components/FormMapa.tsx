import { useState } from 'react'
import type { Mapa } from '../types'
import { useStore } from '../lib/store'
import { normaliza, uid } from '../lib/util'
import { Campo, Formulario, Interruptor, Modal } from './ui'

export function FormMapa({ mapa, cerrar }: { mapa?: Mapa; cerrar: () => void }) {
  const { db, crear, editar, avisar } = useStore()
  const [m, setM] = useState<Mapa>(mapa ?? { id: uid(), nombre: '', en_rotacion: true, sitios: 2, descripcion: '' })
  return (
    <Modal titulo={mapa ? `Editar ${mapa.nombre}` : 'Añadir mapa'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton={mapa ? 'Guardar cambios' : 'Añadir mapa'} guardar={async () => {
        const datos = { ...m, nombre: m.nombre.trim() }
        if (!datos.nombre || db.mapas.some((x) => x.id !== m.id && normaliza(x.nombre) === normaliza(datos.nombre))) { avisar('Ya hay un mapa con ese nombre.', true); return false }
        const ok = mapa ? await editar('mapas', m.id, datos) : await crear('mapas', datos)
        if (ok) avisar(mapa ? 'Cambios guardados' : 'Mapa añadido')
        return ok
      }}>
        <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <Campo nombre="Nombre"><input className="campo" required value={m.nombre} onChange={(e) => setM({ ...m, nombre: e.target.value })} /></Campo>
          <Campo nombre="Número de sites"><input type="number" min={1} max={4} className="campo" required value={m.sitios} onChange={(e) => setM({ ...m, sitios: Number(e.target.value) })} /></Campo>
        </div>
        <Campo nombre="Descripción"><textarea className="campo" value={m.descripcion} onChange={(e) => setM({ ...m, descripcion: e.target.value })} placeholder="Qué tiene de especial" /></Campo>
        <Interruptor activo={m.en_rotacion} cambiar={(en_rotacion) => setM({ ...m, en_rotacion })}>En la rotación competitiva</Interruptor>
      </Formulario>
    </Modal>
  )
}
