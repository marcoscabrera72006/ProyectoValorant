import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { FormPerfil } from '../components/FormPerfil'
import { ManualEquipo } from '../components/ManualEquipo'
import { TarjetaJugador } from '../components/TarjetaJugador'
import { Cabecera, Campo, Elegir, Formulario, Modal, Pestanas } from '../components/ui'
import { ROLES } from '../data/juego'
import { useStore } from '../lib/store'
import { normaliza, uid } from '../lib/util'
import type { Perfil, Rol } from '../types'

function NuevoAgente({ cerrar }: { cerrar: () => void }) {
  const { db, crear, avisar } = useStore()
  const [nombre, setNombre] = useState('')
  const [rol, setRol] = useState<Rol>('Duelista')
  return (
    <Modal titulo="Añadir agente nuevo" cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton="Añadir agente" guardar={async () => {
        if (!nombre.trim() || db.agentes.some((a) => normaliza(a.nombre) === normaliza(nombre))) { avisar('Ese agente ya está en la lista.', true); return false }
        const ok = await crear('agentes', { id: uid(), nombre: nombre.trim(), rol })
        if (ok) avisar('Agente añadido')
        return ok
      }}>
        <p className="text-gris">Para cuando Riot saque agente nuevo. Aparecerá en los perfiles, las composiciones y el sorteo.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Nombre"><input className="campo" required value={nombre} onChange={(e) => setNombre(e.target.value)} /></Campo>
          <Campo nombre="Rol"><Elegir valor={rol} opciones={ROLES} cambiar={setRol} /></Campo>
        </div>
      </Formulario>
    </Modal>
  )
}

export default function Equipo() {
  const { db } = useStore()
  const [vista, setVista] = useState<'plantilla' | 'manual'>('plantilla')
  const [form, setForm] = useState<Perfil | 'nuevo' | null>(null)
  const [agente, setAgente] = useState(false)
  return (
    <>
      <Cabecera titulo="Equipo" texto={`${db.perfiles.length === 1 ? '1 jugador' : `${db.perfiles.length} jugadores`} en la plantilla. Entra en cada uno para ver su vitrina.`}>
        <button className="btn-gris" onClick={() => setAgente(true)}>Añadir agente nuevo</button>
        <button className="btn-rojo" onClick={() => setForm('nuevo')}><UserPlus size={17} />Añadir jugador</button>
      </Cabecera>
      <div className="mb-6">
        <Pestanas
          nombre="Sección de equipo"
          valor={vista}
          cambiar={setVista}
          opciones={[
            { v: 'plantilla', t: 'Plantilla' },
            { v: 'manual', t: 'Manual del equipo' },
          ]}
        />
      </div>
      {vista === 'manual' ? (
        <ManualEquipo />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...db.perfiles].sort((a, b) => a.creado.localeCompare(b.creado)).map((p) => (
            <TarjetaJugador key={p.id} perfil={p} alEditar={() => setForm(p)} />
          ))}
        </ul>
      )}
      {form && (
        <Modal titulo={form === 'nuevo' ? 'Añadir jugador' : `Editar a ${form.nombre}`} cerrar={() => setForm(null)}>
          <FormPerfil perfil={form === 'nuevo' ? undefined : form} cerrar={() => setForm(null)} />
        </Modal>
      )}
      {agente && <NuevoAgente cerrar={() => setAgente(false)} />}
    </>
  )
}
