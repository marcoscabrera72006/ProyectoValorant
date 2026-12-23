import { useState } from 'react'
import { KeyRound, Lock, PenLine, Pencil, Users } from 'lucide-react'
import { ModalPin, usePin } from '../components/Pin'
import { Social } from '../components/Social'
import { Avatar, Borrar, Cabecera, Campo, Formulario, Modal, Pestanas, Vacio } from '../components/ui'
import { ANIMOS } from '../data/juego'
import { useStore } from '../lib/store'
import { fechaCorta, hoy, uid } from '../lib/util'
import type { Entrada } from '../types'

function Privacidad({ publica, cambiar }: { publica: boolean; cambiar: (v: boolean) => void }) {
  return (
    <div role="group" aria-label="Quién puede leerla" className="grid gap-px bg-linea sm:grid-cols-2">
      {([[true, Users, 'Hacer público para el equipo', 'Sale en el diario del equipo'], [false, Lock, 'Privado', 'Solo tú, con tu PIN']] as const).map(([v, I, t, s]) => (
        <button key={t} type="button" aria-pressed={publica === v} onClick={() => cambiar(v)}
          className={`flex items-center gap-3 p-3 text-left text-sm ${publica === v ? 'bg-hueso text-fondo' : 'bg-fondo text-gris hover:text-hueso'}`}>
          <I size={18} className="shrink-0" aria-hidden /><span><b className="block font-semibold">{t}</b>{s}</span>
        </button>
      ))}
    </div>
  )
}

export default function Diario() {
  const { db, yo, crear, editar, borrar, avisar } = useStore()
  const { estado, mirar } = usePin()
  const [vista, setVista] = useState<'equipo' | 'mio'>('equipo')
  const [autor, setAutor] = useState('')
  const [form, setForm] = useState<Partial<Entrada> | null>(null)
  // Lo que se hará en cuanto el PIN esté puesto. `null` = modal cerrado.
  const [trasPin, setTrasPin] = useState<{ hacer: () => unknown } | null>(null)

  const conPin = (hacer: () => unknown) => (estado?.abierto ? void hacer() : estado ? setTrasPin({ hacer }) : avisar('Un segundo, todavía estoy cargando tu diario.', true))

  const entradas = db.diario
    .filter((e) => (vista === 'equipo' ? e.publica && (!autor || e.perfil_id === autor) : e.perfil_id === yo!.id))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))

  const guardarEntrada = async (e: Partial<Entrada>) => {
    const datos = { fecha: e.fecha!, titulo: e.titulo!.trim(), texto: e.texto!.trim(), animo: e.animo!, publica: e.publica! }
    const ok = e.id ? await editar('diario', e.id, datos)
      : await crear('diario', { id: uid(), perfil_id: yo!.id, creado: new Date().toISOString(), ...datos })
    if (ok) { avisar(datos.publica ? 'Publicada para el equipo' : 'Guardada en privado'); setVista(datos.publica ? vista : 'mio') }
    return ok
  }
  const guardar = async () => {
    const e = form!
    if (!e.publica && !estado?.abierto) {
      conPin(async () => { if (await guardarEntrada(e)) setForm(null) })
      return false
    }
    return guardarEntrada(e)
  }
  const cambiarPrivacidad = (e: Entrada) => {
    const hacer = async () => { if (await editar('diario', e.id, { publica: !e.publica })) avisar(e.publica ? 'Ahora es privada' : 'Publicada para el equipo') }
    if (e.publica) conPin(hacer); else void hacer()
  }

  return (
    <>
      <Cabecera titulo="Diario de mejora" texto="Cómo te has visto en la partida, qué has aprendido y qué quieres cambiar.">
        <button className="btn-rojo" onClick={() => setForm({ fecha: hoy(), titulo: '', texto: '', animo: 3, publica: true })}><PenLine size={17} />Escribir entrada</button>
      </Cabecera>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Pestanas nombre="Qué entradas ver" valor={vista} cambiar={setVista} opciones={[{ v: 'equipo', t: 'Del equipo' }, { v: 'mio', t: 'Mi diario' }]} />
        {vista === 'equipo' ? (
          <select className="campo w-auto!" aria-label="Filtrar por jugador" value={autor} onChange={(e) => setAutor(e.target.value)}>
            <option value="">Todos los jugadores</option>
            {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        ) : estado && (
          <button className="btn-gris" onClick={() => setTrasPin({ hacer: () => {} })}>
            <KeyRound size={16} />{estado.abierto ? 'Cambiar PIN' : estado.tiene_pin ? 'Abrir mis entradas privadas' : 'Crear PIN para entradas privadas'}
          </button>
        )}
      </div>

      {entradas.length === 0 && (
        <Vacio>{vista === 'equipo' ? 'Aquí no hay nada todavía. Escribe la primera entrada después de la próxima partida.' : 'Aún no has escrito nada.'}{vista === 'mio' && estado?.tiene_pin && !estado.abierto && ' Si tienes entradas privadas, ábrelas con tu PIN.'}</Vacio>
      )}
      <div className="grid gap-4">
        {entradas.map((e) => {
          const p = db.perfiles.find((x) => x.id === e.perfil_id)
          const animo = ANIMOS[e.animo - 1] ?? ANIMOS[2]
          const mia = e.perfil_id === yo!.id
          return (
            <article key={e.id} className="carta grid gap-4">
              <header className="flex items-start gap-3">
                <Avatar perfil={p} />
                <div className="min-w-0 flex-1">
                  <h2 className="pt-1 text-3xl break-words">{e.titulo}</h2>
                  <p className="text-sm text-gris">{p?.nombre}, {fechaCorta(e.fecha)}. <span aria-hidden>{animo.emoji}</span> {animo.texto}</p>
                </div>
                {mia && (
                  <div className="-mt-1 -mr-2 flex">
                    <button className="btn-icono" aria-label="Editar entrada" onClick={() => setForm(e)}><Pencil size={17} /></button>
                    <Borrar que="entrada" alBorrar={() => borrar('diario', e.id)} />
                  </div>
                )}
              </header>
              <p className="max-w-[75ch] break-words whitespace-pre-wrap">{e.texto}</p>
              {mia && (
                <button className="inline-flex min-h-9 items-center gap-2 justify-self-start border border-linea px-3 text-sm hover:bg-alza" onClick={() => cambiarPrivacidad(e)}>
                  {e.publica ? <><Lock size={15} aria-hidden />Pasar a privado</> : <><Users size={15} aria-hidden />Hacer público para el equipo</>}
                </button>
              )}
              {e.publica ? <Social tipo="diario" id={e.id} /> : <p className="flex items-center gap-2 text-sm text-ambar"><Lock size={15} aria-hidden />Privado: el equipo no la ve</p>}
            </article>
          )
        })}
      </div>

      {form && (
        <Modal titulo={form.id ? 'Editar entrada' : 'Nueva entrada'} cerrar={() => setForm(null)}>
          <Formulario guardar={guardar} cerrar={() => setForm(null)} boton={form.id ? 'Guardar cambios' : form.publica ? 'Publicar entrada' : 'Guardar en privado'}>
            <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
              <Campo nombre="Título"><input className="campo" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Hoy he entendido Lotus" /></Campo>
              <Campo nombre="Fecha"><input type="date" className="campo" required value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} /></Campo>
            </div>
            <Campo nombre="Reflexión"><textarea className="campo min-h-36!" required value={form.texto} onChange={(e) => setForm({ ...form, texto: e.target.value })} placeholder="¿Qué salió bien? ¿Qué cambiarías?" /></Campo>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">¿Cómo has acabado?</legend>
              <div className="flex flex-wrap gap-1.5">
                {ANIMOS.map((a) => (
                  <button key={a.valor} type="button" aria-pressed={form.animo === a.valor} onClick={() => setForm({ ...form, animo: a.valor })}
                    className={`min-h-10 px-3 text-sm ${form.animo === a.valor ? 'bg-hueso font-semibold text-fondo' : 'bg-alza hover:bg-linea'}`}><span aria-hidden>{a.emoji}</span> {a.texto}</button>
                ))}
              </div>
            </fieldset>
            {(!form.id || form.perfil_id === yo!.id) && <Privacidad publica={form.publica!} cambiar={(publica) => setForm({ ...form, publica })} />}
          </Formulario>
        </Modal>
      )}
      {trasPin && estado && (
        <ModalPin estado={estado} cerrar={() => setTrasPin(null)} alAbrir={async () => { await mirar(); await trasPin.hacer() }} />
      )}
    </>
  )
}
