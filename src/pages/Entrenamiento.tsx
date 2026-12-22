import { useState } from 'react'
import { Check, Clapperboard, Pencil, Plus, RotateCcw } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalentamientoAim } from '../components/CalentamientoAim'
import { FormFallo } from '../components/FormFallo'
import { PanelCompeticion } from '../components/PanelCompeticion'
import { PanelObjetivos } from '../components/PanelObjetivos'
import { PanelRutinas } from '../components/PanelRutinas'
import { Social } from '../components/Social'
import { Borrar, Cabecera, Modal, Pestanas, Vacio } from '../components/ui'
import { CATEGORIAS } from '../data/juego'
import { useStore } from '../lib/store'
import { fechaCorta } from '../lib/util'
import type { Fallo } from '../types'

type SeccionEntreno = 'fallos' | 'rutinas' | 'objetivos' | 'liga' | 'aim'

const TEXTOS_CABECERA: Record<SeccionEntreno, string> = {
  fallos: 'Apunta el fallo del día y sal con una rutina para corregirlo.',
  rutinas: 'Registra tus sesiones diarias de práctica y pícate con el equipo por constancia y marcas.',
  objetivos: 'Metas medibles en Ranked y Scrim adaptadas a tu rango y rol (datos de Valorant o Tracker).',
  liga: 'Coronas semanales, duelos 1v1, cosméticos para tu perfil y gráficas reales de progreso.',
  aim: 'Un minuto de aim antes de jugar, con tu sensibilidad de Valorant.',
}

function leerSeccion(param: string | null): SeccionEntreno {
  if (param === 'rutinas' || param === 'objetivos' || param === 'liga' || param === 'aim') return param
  return 'fallos'
}

export default function Entrenamiento() {
  const { db, yo, editar, borrar, avisar } = useStore()
  const [estado, setEstado] = useState<Fallo['estado']>('En progreso')
  const [quien, setQuien] = useState('')
  const [cat, setCat] = useState('')
  const [form, setForm] = useState<Fallo | 'nuevo' | null>(null)
  const filtrados = db.fallos.filter((f) => (!quien || f.perfil_id === quien) && (!cat || f.categoria === cat))
  const lista = filtrados.filter((f) => f.estado === estado).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))

  // En la dirección, para poder pasar el enlace directo a cualquier pestaña (ej. #/entrenamiento?ver=objetivos)
  const [params, setParams] = useSearchParams()
  const seccion = leerSeccion(params.get('ver'))
  const secciones = (
    <div className="mb-6">
      <Pestanas
        nombre="Sección"
        valor={seccion}
        cambiar={(v) => setParams(v === 'fallos' ? {} : { ver: v }, { replace: true })}
        opciones={[
          { v: 'fallos', t: 'Fallos' },
          { v: 'rutinas', t: 'Rutinas' },
          { v: 'objetivos', t: 'Objetivos' },
          { v: 'liga', t: 'Liga y Progreso' },
          { v: 'aim', t: 'Calentamiento de Aim' },
        ]}
      />
    </div>
  )
  const cuenta = (e: Fallo['estado']) => filtrados.filter((f) => f.estado === e).length

  if (seccion === 'aim') return (
    <>
      <Cabecera titulo="Entrenamiento" texto={TEXTOS_CABECERA.aim} />
      {secciones}
      <CalentamientoAim />
    </>
  )

  if (seccion === 'rutinas') return (
    <>
      <Cabecera titulo="Entrenamiento" texto={TEXTOS_CABECERA.rutinas} />
      {secciones}
      <PanelRutinas />
    </>
  )

  if (seccion === 'objetivos') return (
    <>
      <Cabecera titulo="Entrenamiento" texto={TEXTOS_CABECERA.objetivos} />
      {secciones}
      <PanelObjetivos />
    </>
  )

  if (seccion === 'liga') return (
    <>
      <Cabecera titulo="Entrenamiento" texto={TEXTOS_CABECERA.liga} />
      {secciones}
      <PanelCompeticion />
    </>
  )

  return (
    <>
      <Cabecera titulo="Entrenamiento" texto={TEXTOS_CABECERA.fallos}>
        <button className="btn-rojo" onClick={() => setForm('nuevo')}><Plus size={17} />Apuntar un fallo</button>
      </Cabecera>
      {secciones}
      <div className="mb-6 flex flex-wrap gap-3">
        <Pestanas nombre="Estado" valor={estado} cambiar={setEstado}
          opciones={[{ v: 'En progreso', t: `En progreso (${cuenta('En progreso')})` }, { v: 'Corregido', t: `Corregido (${cuenta('Corregido')})` }]} />
        <select className="campo w-auto!" aria-label="Jugador" value={quien} onChange={(e) => setQuien(e.target.value)}>
          <option value="">Todo el equipo</option>
          {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>)}
        </select>
        <select className="campo w-auto!" aria-label="Tipo de fallo" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Todos los tipos</option>
          {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {!lista.length && <Vacio>{estado === 'En progreso' ? 'Nada pendiente por aquí. Cuando algo no salga, apúntalo y te proponemos una rutina.' : 'Todavía no hay fallos corregidos. Ya caerán.'}</Vacio>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {lista.map((f) => {
          const vod = db.vods.find((v) => v.id === f.vod_id)
          const corregido = f.estado === 'Corregido'
          return (
            <article key={f.id} className="carta grid gap-4">
              <header className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gris">{db.perfiles.find((p) => p.id === f.perfil_id)?.nombre}, {fechaCorta(f.fecha)}</p>
                  <h2 className="mt-1 text-2xl break-words">{f.descripcion}</h2>
                  <span className="ficha mt-2">{f.categoria}</span>
                </div>
                <div className="-mt-1 -mr-2 flex">
                  <button className="btn-icono" aria-label="Editar fallo" onClick={() => setForm(f)}><Pencil size={17} /></button>
                  <Borrar que="fallo" alBorrar={() => borrar('fallos', f.id)} />
                </div>
              </header>
              <p className="border-l-2 border-verde pl-3 break-words whitespace-pre-wrap">{f.rutina}</p>
              {vod && <Link to={`/vods?ver=${vod.id}`} className="inline-flex items-center gap-2 text-sm underline underline-offset-4"><Clapperboard size={15} aria-hidden />{vod.titulo}</Link>}
              <button className={`${corregido ? 'btn-gris' : 'btn bg-verde text-fondo'} justify-self-start`} onClick={async () => {
                if (await editar('fallos', f.id, { estado: corregido ? 'En progreso' : 'Corregido' })) avisar(corregido ? 'De vuelta a En progreso' : '¡Uno menos! Marcado como corregido')
              }}>{corregido ? <><RotateCcw size={16} />Volver a En progreso</> : <><Check size={16} />Marcar como corregido</>}</button>
              <Social tipo="fallo" id={f.id} />
            </article>
          )
        })}
      </div>
      {form && (
        <Modal titulo={form === 'nuevo' ? 'Apuntar un fallo' : 'Editar fallo'} cerrar={() => setForm(null)}>
          <FormFallo fallo={form === 'nuevo' ? undefined : form} cerrar={() => setForm(null)} />
        </Modal>
      )}
    </>
  )
}
