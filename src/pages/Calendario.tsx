import { useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Pencil, Plus } from 'lucide-react'
import { RSVPBotones } from '../components/RSVP'
import { Borrar, Cabecera, Campo, Elegir, Formulario, Modal, Pestanas, Vacio } from '../components/ui'
import { DIAS, FRANJAS, TIPOS_EVENTO } from '../data/juego'
import { proximos } from '../lib/calculos'
import { useStore } from '../lib/store'
import { deISO, fechaLarga, hoy, lunesDe, sumaDias, uid } from '../lib/util'
import type { Evento, TipoEvento } from '../types'

const HORA_FRANJA = { Tarde: '18:00', Noche: '21:30', Late: '00:00' }
const dia = (iso: string) => deISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })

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
          <Campo nombre="Título"><input className="campo" value={e.titulo} onChange={(x) => setE({ ...e, titulo: x.target.value })} placeholder={e.tipo === 'Scrim' ? 'Scrim contra…' : e.tipo} /></Campo>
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

function Agenda({ abrir }: { abrir: (e: Partial<Evento>) => void }) {
  const { db, borrar } = useStore()
  const [ver, setVer] = useState<'proximos' | 'pasados'>('proximos')
  const futuros = proximos(db.eventos)
  const lista = ver === 'proximos' ? futuros
    : db.eventos.filter((e) => !futuros.includes(e)).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora))
  return (
    <section className="mb-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">Agenda</h2>
        <Pestanas nombre="Qué eventos ver" valor={ver} cambiar={setVer} opciones={[{ v: 'proximos', t: 'Próximos' }, { v: 'pasados', t: 'Pasados' }]} />
      </div>
      {!lista.length && <Vacio accion={ver === 'proximos' && <button className="btn-rojo" onClick={() => abrir({})}>Crear evento</button>}>{ver === 'proximos' ? 'No hay nada previsto. Mira la cuadrícula de abajo: donde sale en rojo, coincidís cinco o más.' : 'Aún no hay eventos pasados.'}</Vacio>}
      <div className="grid gap-4">
        {lista.map((e) => (
          <article key={e.id} className="carta grid gap-4 md:grid-cols-[9rem_1fr]">
            <div>
              <p className="font-titulo text-5xl leading-none font-semibold">{e.hora}</p>
              <p className="text-sm text-gris">{fechaLarga(e.fecha)}</p>
            </div>
            <div className="grid min-w-0 gap-3">
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="pt-1 text-3xl break-words">{e.titulo}</h3>
                  <p className="text-sm text-gris">{[e.titulo !== e.tipo && e.tipo, db.mapas.find((m) => m.id === e.mapa_id)?.nombre].filter(Boolean).join(' en ')}</p>
                </div>
                <div className="-mt-1 -mr-2 flex">
                  <button className="btn-icono" aria-label={`Editar ${e.titulo}`} onClick={() => abrir(e)}><Pencil size={17} /></button>
                  <Borrar que={e.titulo} alBorrar={() => borrar('eventos', e.id)} />
                </div>
              </header>
              {e.foco && <p className="max-w-[70ch] whitespace-pre-wrap">{e.foco}</p>}
              <RSVPBotones evento={e} detalle />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Disponibilidad({ abrir }: { abrir: (e: Partial<Evento>) => void }) {
  const { db, yo, guardar, avisar } = useStore()
  const [semana, setSemana] = useState(() => lunesDe(hoy()))
  const [quien, setQuien] = useState(yo!.id)
  const [modo, setModo] = useState<'marcar' | 'equipo'>('marcar')
  const jugador = db.perfiles.find((p) => p.id === quien) ?? yo!
  const deSemana = db.disponibilidad.filter((d) => d.semana === semana && db.perfiles.some((p) => p.id === d.perfil_id))
  const mios = deSemana.find((d) => d.perfil_id === jugador.id)?.huecos ?? []
  const anterior = db.disponibilidad.find((d) => d.semana === sumaDias(semana, -7) && d.perfil_id === jugador.id)?.huecos ?? []
  const pon = (huecos: string[]) => guardar('disponibilidad', { id: uid(), perfil_id: jugador.id, semana, huecos }, ['perfil_id', 'semana'])
  const quienes = (h: string) => deSemana.filter((d) => d.huecos.includes(h)).map((d) => db.perfiles.find((p) => p.id === d.perfil_id)!.nombre)
  const buenos = DIAS.flatMap((d, i) => FRANJAS.map((f) => ({ h: `${i}-${f.id}`, dia: d, i, f: f.id, n: quienes(`${i}-${f.id}`).length }))).filter((x) => x.n >= 5 && sumaDias(semana, x.i) >= hoy()).sort((a, b) => b.n - a.n)
  // De nada a cuatro, tonos de gris azulado. De cinco en adelante, rojo.
  const tono = (n: number) => n >= 5 ? 'bg-rojo text-fondo' : ['bg-carta text-gris', 'bg-[#223141]', 'bg-[#2d4054]', 'bg-[#3a5068]', 'bg-[#49637d]'][n]

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">Disponibilidad</h2>
        <div className="flex items-center gap-1">
          <button className="btn-icono" aria-label="Semana anterior" onClick={() => setSemana(sumaDias(semana, -7))}><ChevronLeft size={20} /></button>
          <span className="min-w-36 text-center font-semibold">{dia(semana)} a {dia(sumaDias(semana, 6))}</span>
          <button className="btn-icono" aria-label="Semana siguiente" onClick={() => setSemana(sumaDias(semana, 7))}><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Pestanas nombre="Vista" valor={modo} cambiar={setModo} opciones={[{ v: 'marcar', t: 'Marcar horas' }, { v: 'equipo', t: 'Ver jugador a jugador' }]} />
        {modo === 'marcar' && <>
          <select className="campo w-auto!" aria-label="Jugador" value={jugador.id} onChange={(e) => setQuien(e.target.value)}>
            {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>)}
          </select>
          {!mios.length && anterior.length > 0 && <button className="btn-gris" onClick={async () => { if (await pon(anterior)) avisar('Copiada la semana anterior') }}><Copy size={16} />Copiar la semana anterior</button>}
        </>}
      </div>

      {modo === 'marcar' ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-separate border-spacing-1 text-center">
              <thead><tr><th className="w-12 sm:w-24" />{FRANJAS.map((f) => <th key={f.id} scope="col" className="pb-1 text-left text-sm font-semibold">{f.id} <span className="block font-normal text-gris sm:inline">{f.horas}</span></th>)}</tr></thead>
              <tbody>
                {DIAS.map((d, i) => (
                  <tr key={d}>
                    <th scope="row" className="pr-2 text-left text-sm font-semibold"><span className="sm:hidden">{d.slice(0, 3)}</span><span className="hidden sm:inline">{d}</span><span className="block font-normal text-gris">{deISO(sumaDias(semana, i)).getDate()}</span></th>
                    {FRANJAS.map((f) => {
                      const h = `${i}-${f.id}`
                      const ns = quienes(h)
                      const si = mios.includes(h)
                      return (
                        <td key={f.id} className="p-0">
                          <button type="button" aria-pressed={si} title={ns.join(', ') || 'Nadie todavía'}
                            aria-label={`${d} ${f.id}: ${ns.length} disponibles. ${jugador.nombre} ${si ? 'puede' : 'no ha marcado'}`}
                            onClick={() => void pon(si ? mios.filter((x) => x !== h) : [...mios, h])}
                            className={`flex min-h-13 w-full items-center justify-between px-3 focus-visible:-outline-offset-4 ${tono(ns.length)} ${si ? 'shadow-[inset_0_0_0_2px_var(--color-hueso)]' : ''}`}>
                            <span className="pt-1 font-titulo text-3xl leading-none font-semibold">{ns.length}</span>
                            {si && <span className="text-xs leading-tight font-semibold sm:text-sm">{jugador.id === yo!.id ? 'Tú puedes' : 'Puede'}</span>}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gris">
            <span>Toca una casilla para decir que {jugador.id === yo!.id ? 'puedes' : `${jugador.nombre} puede`}. El número es cuántos coincidís.</span>
            <span className="flex items-center gap-1.5"><span className="size-4 bg-rojo" aria-hidden />5 o más: hay equipo</span>
          </div>
        </>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-sm">
            <thead><tr className="text-left"><th className="pb-2">Jugador</th>{DIAS.map((d) => <th key={d} scope="col" className="pb-2 font-semibold">{d}</th>)}</tr></thead>
            <tbody>
              {db.perfiles.map((p) => {
                const hs = deSemana.find((d) => d.perfil_id === p.id)?.huecos ?? []
                return (
                  <tr key={p.id} className="border-t border-linea align-top">
                    <th scope="row" className="py-2 pr-3 text-left font-semibold">{p.nombre}</th>
                    {DIAS.map((d, i) => <td key={d} className="py-2 pr-2">{FRANJAS.filter((f) => hs.includes(`${i}-${f.id}`)).map((f) => <span key={f.id} className="ficha mr-1 mb-1">{f.id}</span>)}</td>)}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {buenos.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-2xl">Huecos con equipo completo</h3>
          <div className="flex flex-wrap gap-2">
            {buenos.map((b) => (
              <button key={b.h} className="btn-gris" onClick={() => {
                // "Late" del lunes empieza a las 00:00, que ya es martes.
                abrir({ fecha: sumaDias(semana, b.i + (b.f === 'Late' ? 1 : 0)), hora: HORA_FRANJA[b.f] })
              }}><Plus size={16} aria-hidden />{b.dia} {b.f.toLowerCase()}, {b.n} jugadores</button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

export default function Calendario() {
  const [form, setForm] = useState<Partial<Evento> | null>(null)
  return (
    <>
      <Cabecera titulo="Calendario" texto="Cuándo jugamos y quién viene."><button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Crear evento</button></Cabecera>
      <Agenda abrir={setForm} />
      <Disponibilidad abrir={setForm} />
      {form && <FormEvento inicial={form} cerrar={() => setForm(null)} />}
    </>
  )
}
