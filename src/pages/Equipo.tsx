import { useState } from 'react'
import { Pencil, UserPlus } from 'lucide-react'
import { FormPerfil } from '../components/FormPerfil'
import { FotoAgente } from '../components/MediaValorant'
import { Avatar, Borrar, Cabecera, Campo, Elegir, Formulario, Modal, Rolito } from '../components/ui'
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
  const { db, yo, borrar } = useStore()
  const [form, setForm] = useState<Perfil | 'nuevo' | null>(null)
  const [agente, setAgente] = useState(false)
  return (
    <>
      <Cabecera titulo="Equipo" texto={`${db.perfiles.length === 1 ? '1 jugador' : `${db.perfiles.length} jugadores`} en la plantilla. Cualquiera puede añadir o editar perfiles.`}>
        <button className="btn-gris" onClick={() => setAgente(true)}>Añadir agente nuevo</button>
        <button className="btn-rojo" onClick={() => setForm('nuevo')}><UserPlus size={17} />Añadir jugador</button>
      </Cabecera>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...db.perfiles].sort((a, b) => a.creado.localeCompare(b.creado)).map((p) => (
          <li key={p.id} className="carta grid content-start gap-4">
            <div className="flex items-start gap-3">
              <Avatar perfil={p} grande />
              <div className="min-w-0 flex-1">
                <h2 className="truncate pt-1 text-3xl">{p.nombre}</h2>
                <p className="truncate text-sm text-gris">{p.riot_id || 'Sin Riot ID'}</p>
              </div>
              <div className="-mt-2 -mr-2 flex">
                <button className="btn-icono" aria-label={`Editar a ${p.nombre}`} onClick={() => setForm(p)}><Pencil size={17} /></button>
                {p.id !== yo!.id && <Borrar que={`a ${p.nombre}`} alBorrar={() => borrar('perfiles', p.id)} />}
              </div>
            </div>
            <p className="flex flex-wrap gap-x-4">
              <span className="font-semibold"><Rolito rol={p.rol_principal} /></span>
              {p.rol_secundario && <span className="text-gris"><Rolito rol={p.rol_secundario} /></span>}
            </p>
            {p.agentes.length ? <div className="flex flex-wrap gap-1.5">{p.agentes.map((a) => <span key={a} className="ficha pl-1"><FotoAgente nombre={a} tamano="xs" />{a}</span>)}</div>
              : <p className="text-sm text-gris">Todavía no ha elegido su Main Pool.</p>}
          </li>
        ))}
      </ul>
      {form && (
        <Modal titulo={form === 'nuevo' ? 'Añadir jugador' : `Editar a ${form.nombre}`} cerrar={() => setForm(null)}>
          <FormPerfil perfil={form === 'nuevo' ? undefined : form} cerrar={() => setForm(null)} />
        </Modal>
      )}
      {agente && <NuevoAgente cerrar={() => setAgente(false)} />}
    </>
  )
}
