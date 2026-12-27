import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowLeftRight, RefreshCw, UserPlus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { FormPerfil } from '../components/FormPerfil'
import { ManualEquipo } from '../components/ManualEquipo'
import { TarjetaJugador } from '../components/TarjetaJugador'
import { Cabecera, Campo, Elegir, Formulario, Modal, Pestanas } from '../components/ui'
import { ROLES } from '../data/juego'
import { combinarRangoTracker, compararPorRango } from '../lib/rangos'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { normaliza, uid } from '../lib/util'
import type { Perfil, Rol } from '../types'

const ModalComparador = lazy(() =>
  import('../components/ModalComparador').then((m) => ({ default: m.ModalComparador })),
)
const PanelCoberturaEquipo = lazy(() =>
  import('../components/PanelCoberturaEquipo').then((m) => ({ default: m.PanelCoberturaEquipo })),
)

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
  const { db, editar, avisar } = useStore()
  const [params, setParams] = useSearchParams()
  const [vista, setVista] = useState<'plantilla' | 'cobertura' | 'manual'>(() =>
    params.get('ver') === 'cobertura' ? 'cobertura' : 'plantilla',
  )
  const [form, setForm] = useState<Perfil | 'nuevo' | null>(null)
  const [agente, setAgente] = useState(false)
  const [comparar, setComparar] = useState(false)
  const [syncEstado, setSyncEstado] = useState<string | null>(null)

  useEffect(() => {
    if (params.get('comparar') === '1') {
      setComparar(true)
      setParams({}, { replace: true })
    } else if (params.get('ver') === 'cobertura') {
      setVista('cobertura')
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  const conRiot = db.perfiles.filter((p) => p.riot_id.includes('#'))

  const actualizarRangosEquipo = async () => {
    if (!backend.refrescarRango || syncEstado || !conRiot.length) return
    let ok = 0
    let fallos = 0
    for (let i = 0; i < conRiot.length; i++) {
      const p = conRiot[i]
      setSyncEstado(`${i + 1}/${conRiot.length} · ${p.nombre}`)
      try {
        const dato = await backend.refrescarRango(p.riot_id)
        const cambios = combinarRangoTracker(p, dato)
        if (await editar('perfiles', p.id, cambios)) ok++
      } catch {
        fallos++
      }
      // Pausa breve entre consultas para respetar el límite de peticiones de HenrikDev.
      if (i < conRiot.length - 1 && backend.modo === 'supabase') {
        await new Promise((r) => setTimeout(r, 350))
      }
    }
    setSyncEstado(null)
    if (ok && !fallos) avisar(`${ok === 1 ? '1 rango actualizado' : `${ok} rangos actualizados`} desde Valorant`)
    else if (ok && fallos) avisar(`${ok} actualizados, ${fallos} sin respuesta del tracker`, true)
    else avisar('No se pudo actualizar ningún rango. Revisa los Riot IDs o prueba en un minuto.', true)
  }

  return (
    <>
      <Cabecera titulo="Equipo" texto={db.perfiles.length === 1 ? '1 jugador en plantilla' : `${db.perfiles.length} jugadores en plantilla`}>
        {backend.refrescarRango && conRiot.length > 0 && (
          <button className="btn-gris" disabled={Boolean(syncEstado)} onClick={() => void actualizarRangosEquipo()}>
            <RefreshCw size={15} className={syncEstado ? 'animate-spin' : ''} />
            {syncEstado ? `Actualizando ${syncEstado}…` : 'Actualizar rangos'}
          </button>
        )}
        {db.perfiles.length >= 2 && (
          <button className="btn-gris" onClick={() => setComparar(true)}>
            <ArrowLeftRight size={15} />Comparar
          </button>
        )}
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
            { v: 'cobertura', t: 'Cobertura y quinteto' },
            { v: 'manual', t: 'Manual del equipo' },
          ]}
        />
      </div>
      <div key={vista} className="vista-entrar">
        {vista === 'manual' ? (
          <ManualEquipo />
        ) : vista === 'cobertura' ? (
          <Suspense fallback={null}>
            <PanelCoberturaEquipo />
          </Suspense>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[...db.perfiles].sort(compararPorRango).map((p) => (
              <TarjetaJugador key={p.id} perfil={p} alEditar={() => setForm(p)} />
            ))}
          </ul>
        )}
      </div>
      {form && (
        <Modal titulo={form === 'nuevo' ? 'Añadir jugador' : `Editar a ${form.nombre}`} cerrar={() => setForm(null)}>
          <FormPerfil perfil={form === 'nuevo' ? undefined : form} cerrar={() => setForm(null)} />
        </Modal>
      )}
      {agente && <NuevoAgente cerrar={() => setAgente(false)} />}
      {comparar && (
        <Suspense fallback={null}>
          <ModalComparador cerrar={() => setComparar(false)} />
        </Suspense>
      )}
    </>
  )
}
