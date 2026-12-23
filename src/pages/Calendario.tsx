import { useState } from 'react'
import { Plus } from 'lucide-react'
import { CalendarioVisual } from '../components/CalendarioVisual'
import { PanelDisponibilidad } from '../components/PanelDisponibilidad'
import { Cabecera, Campo, Elegir, Formulario, Modal } from '../components/ui'
import { TIPOS_EVENTO } from '../data/juego'
import { useStore } from '../lib/store'
import { hoy, uid } from '../lib/util'
import type { Evento, TipoEvento } from '../types'

function FormEvento({ inicial, cerrar }: { inicial: Partial<Evento>; cerrar: () => void }) {
  const { db, crear, editar, avisar } = useStore()
  const [e, setE] = useState({ tipo: 'Scrim' as TipoEvento, titulo: '', fecha: hoy(), hora: '21:30', mapa_id: null as string | null, foco: '', ...inicial })
  return (
    <Modal titulo={inicial.id ? 'Editar evento' : 'Nuevo evento'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton={inicial.id ? 'Guardar cambios' : 'Crear evento'} guardar={async () => {
        const datos = { tipo: e.tipo, titulo: e.titulo.trim() || e.tipo, fecha: e.fecha, hora: e.hora, mapa_id: e.mapa_id || null, foco: e.foco.trim() }
        const ok = inicial.id ? await editar('eventos', inicial.id, datos) : await crear('eventos', { id: uid(), ...datos })
        if (ok) avisar(inicial.id ? 'Cambios guardados' : 'Evento creado')
        return ok
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Tipo"><Elegir valor={e.tipo} opciones={TIPOS_EVENTO} cambiar={(tipo) => setE({ ...e, tipo })} /></Campo>
          <Campo nombre="Nombre del evento"><input className="campo" value={e.titulo} onChange={(x) => setE({ ...e, titulo: x.target.value })} placeholder={e.tipo === 'Premier' ? 'Premier · Jornada…' : e.tipo === 'Scrim' ? 'Scrim contra…' : 'Ponle el nombre que quieras'} /></Campo>
          <Campo nombre="Fecha"><input type="date" className="campo" required value={e.fecha} onChange={(x) => setE({ ...e, fecha: x.target.value })} /></Campo>
          <Campo nombre="Hora"><input type="time" className="campo" required value={e.hora} onChange={(x) => setE({ ...e, hora: x.target.value })} /></Campo>
        </div>
        <Campo nombre="Mapa"><Elegir valor={e.mapa_id ?? ''} vacio="Sin mapa concreto" cambiar={(mapa_id) => setE({ ...e, mapa_id: mapa_id || null })}
          opciones={[...db.mapas].sort((a, b) => Number(b.en_rotacion) - Number(a.en_rotacion) || a.nombre.localeCompare(b.nombre)).map((m) => ({ v: m.id, t: m.en_rotacion ? m.nombre : `${m.nombre} (fuera de rotación)` }))} /></Campo>
        <Campo nombre="Foco de la sesión"><textarea className="campo" value={e.foco} onChange={(x) => setE({ ...e, foco: x.target.value })} placeholder="Qué queremos trabajar" /></Campo>
      </Formulario>
    </Modal>
  )
}

export default function Calendario() {
  const [form, setForm] = useState<Partial<Evento> | null>(null)
  return (
    <>
      <Cabecera titulo="Calendario" texto="Cuándo jugamos y quién viene.">
        <button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Crear evento</button>
      </Cabecera>
      <CalendarioVisual abrir={setForm} />
      <PanelDisponibilidad abrir={setForm} />
      {form && <FormEvento inicial={form} cerrar={() => setForm(null)} />}
    </>
  )
}
