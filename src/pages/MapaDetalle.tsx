import { useState } from 'react'
import { ArrowLeft, Check, Pencil, Plus, Star, TriangleAlert } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FormMapa } from '../components/FormMapa'
import { Avatar, Borrar, Campo, Elegir, Formulario, ICONO_ROL, Interruptor, Modal, Pestanas, Vacio, cuentaNombres } from '../components/ui'
import { ROLES, TIPOS_TACTICA } from '../data/juego'
import { useStore } from '../lib/store'
import { media, num, uid } from '../lib/util'
import type { Composicion, Hueco, Lado, Mapa, Rol, Tactica, TipoTactica } from '../types'

// ── Puntuaciones ────────────────────────────────────────────────────────────
function Puntuaciones({ mapa }: { mapa: Mapa }) {
  const { db, yo, guardar, borrar, avisar } = useStore()
  const votos = db.puntuaciones.filter((p) => p.mapa_id === mapa.id)
  const mia = votos.find((v) => v.perfil_id === yo!.id)
  const [nota, setNota] = useState<number | null>(mia?.nota ?? null)
  const [texto, setTexto] = useState(mia?.comentario ?? '')
  const med = media(votos.map((v) => v.nota))
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
      <form className="carta grid gap-4" onSubmit={async (e) => {
        e.preventDefault()
        if (nota && await guardar('puntuaciones', { id: uid(), mapa_id: mapa.id, perfil_id: yo!.id, nota, comentario: texto.trim() }, ['mapa_id', 'perfil_id'])) avisar('Nota guardada')
      }}>
        <h2 className="text-3xl">¿Cómo llevas {mapa.nombre}?</h2>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-5" role="group" aria-label="Nota del 1 al 10">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" aria-pressed={nota === n} onClick={() => setNota(n)}
              className={`min-h-11 pt-1 font-titulo text-2xl leading-none font-semibold ${nota === n ? 'bg-rojo text-fondo' : 'bg-alza hover:bg-linea'}`}>{n}</button>
          ))}
        </div>
        <Campo nombre="Nota breve"><input className="campo" maxLength={140} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Me cuesta defender B" /></Campo>
        <div className="flex gap-2">
          <button className="btn-rojo" disabled={!nota}>Guardar mi nota</button>
          {mia && <Borrar que="mi nota" alBorrar={async () => { if (await borrar('puntuaciones', mia.id)) { setNota(null); setTexto('') } }} />}
        </div>
      </form>
      <div>
        <p className="mb-3 flex items-baseline gap-3">
          <span className="font-titulo text-7xl leading-none font-semibold">{med === null ? '–' : num(med)}</span>
          <span className="text-gris">{votos.length ? `media del equipo, ${votos.length} de ${db.perfiles.length} han votado` : 'Nadie ha votado todavía'}</span>
        </p>
        <ul className="divide-y divide-linea">
          {[...votos].sort((a, b) => b.nota - a.nota).map((v) => {
            const p = db.perfiles.find((x) => x.id === v.perfil_id)
            return (
              <li key={v.id} className="flex items-center gap-3 py-2.5">
                <Avatar perfil={p} />
                <span className="min-w-0 flex-1"><b className="font-semibold">{p?.nombre}</b>{v.comentario && <span className="block text-sm text-gris">{v.comentario}</span>}</span>
                <span className="pt-1 font-titulo text-3xl leading-none font-semibold">{v.nota}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

// ── Composiciones ───────────────────────────────────────────────────────────
function Balance({ huecos }: { huecos: Hueco[] }) {
  const { db } = useStore()
  const roles = huecos.map((h) => db.agentes.find((a) => a.nombre === h.agente)?.rol).filter(Boolean) as Rol[]
  const faltan = ROLES.filter((r) => !roles.includes(r))
  return (
    <div className="grid gap-1.5 text-sm">
      <div className="flex flex-wrap gap-1.5">
        {ROLES.map((r) => {
          const n = roles.filter((x) => x === r).length
          const I = ICONO_ROL[r]
          return <span key={r} className={`ficha ${n ? '' : 'opacity-50'}`}><I size={14} aria-hidden />{r} {n}</span>
        })}
      </div>
      {roles.length === 5 && (faltan.length
        ? <p className="flex items-center gap-1.5 text-ambar"><TriangleAlert size={15} aria-hidden />Falta {faltan.join(' y ').toLowerCase()}</p>
        : <p className="flex items-center gap-1.5 text-verde"><Check size={15} aria-hidden />Todos los roles cubiertos</p>)}
    </div>
  )
}

function FormCompo({ mapa, compo, cerrar }: { mapa: Mapa; compo?: Composicion; cerrar: () => void }) {
  const { db, crear, editar, avisar } = useStore()
  const [nombre, setNombre] = useState(compo?.nombre ?? '')
  const [notas, setNotas] = useState(compo?.notas ?? '')
  const [huecos, setHuecos] = useState<Hueco[]>(() => Array.from({ length: 5 }, (_, i) => compo?.huecos[i] ?? { agente: null, perfil_id: null }))
  const pon = (i: number, h: Partial<Hueco>) => setHuecos(huecos.map((x, j) => (j === i ? { ...x, ...h } : x)))
  return (
    <Modal titulo={compo ? 'Editar composición' : `Nueva composición para ${mapa.nombre}`} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton="Guardar composición" guardar={async () => {
        if (huecos.some((h) => !h.agente)) { avisar('Elige los cinco agentes.', true); return false }
        const datos = { nombre: nombre.trim(), notas: notas.trim(), huecos }
        const ok = compo ? await editar('composiciones', compo.id, datos)
          : await crear('composiciones', { id: uid(), mapa_id: mapa.id, creado: new Date().toISOString(), ...datos })
        if (ok) avisar('Composición guardada')
        return ok
      }}>
        <Campo nombre="Nombre"><input className="campo" required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Doble iniciador" /></Campo>
        <div className="grid gap-2">
          {huecos.map((h, i) => {
            const jug = db.perfiles.find((p) => p.id === h.perfil_id)
            const main = jug && h.agente && jug.agentes.includes(h.agente)
            return (
              <div key={i} className="grid grid-cols-2 gap-2">
                <select className="campo" aria-label={`Agente ${i + 1}`} value={h.agente ?? ''} onChange={(e) => pon(i, { agente: e.target.value || null })}>
                  <option value="">Agente {i + 1}</option>
                  {ROLES.map((r) => (
                    <optgroup key={r} label={r}>
                      {db.agentes.filter((a) => a.rol === r && (a.nombre === h.agente || !huecos.some((x) => x.agente === a.nombre))).map((a) => <option key={a.id}>{a.nombre}</option>)}
                    </optgroup>
                  ))}
                </select>
                <div>
                  <select className="campo" aria-label={`Jugador ${i + 1}`} value={jug?.id ?? ''} onChange={(e) => pon(i, { perfil_id: e.target.value || null })}>
                    <option value="">Sin asignar</option>
                    {db.perfiles.filter((p) => p.id === h.perfil_id || !huecos.some((x) => x.perfil_id === p.id)).map((p) => (
                      <option key={p.id} value={p.id}>{p.nombre}{h.agente && p.agentes.includes(h.agente) ? ' ★' : ''}</option>
                    ))}
                  </select>
                  {jug && h.agente && <p className={`mt-1 text-xs ${main ? 'text-verde' : 'text-ambar'}`}>{main ? 'Está en su Main Pool' : 'Fuera de su Main Pool'}</p>}
                </div>
              </div>
            )
          })}
        </div>
        <Balance huecos={huecos} />
        <Campo nombre="Notas"><textarea className="campo" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Quién ancla, quién entra…" /></Campo>
      </Formulario>
    </Modal>
  )
}

function Composiciones({ mapa }: { mapa: Mapa }) {
  const { db, borrar } = useStore()
  const [form, setForm] = useState<Composicion | 'nueva' | null>(null)
  const lista = db.composiciones.filter((c) => c.mapa_id === mapa.id).sort((a, b) => a.creado.localeCompare(b.creado))
  const boton = <button className="btn-rojo" onClick={() => setForm('nueva')}><Plus size={17} />Crear composición</button>
  return (
    <div className="grid gap-4">
      {lista.length ? <div>{boton}</div> : <Vacio accion={boton}>Todavía no hay composiciones para {mapa.nombre}. Elegid cinco agentes y quién lleva a cada uno.</Vacio>}
      {lista.map((c) => (
        <article key={c.id} className="carta grid gap-4">
          <header className="flex items-start justify-between gap-3">
            <h2 className="pt-1 text-3xl">{c.nombre}</h2>
            <div className="-mt-1 -mr-2 flex">
              <button className="btn-icono" aria-label={`Editar ${c.nombre}`} onClick={() => setForm(c)}><Pencil size={17} /></button>
              <Borrar que={c.nombre} alBorrar={() => borrar('composiciones', c.id)} />
            </div>
          </header>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {c.huecos.map((h, i) => {
              const rol = db.agentes.find((a) => a.nombre === h.agente)?.rol
              const jug = db.perfiles.find((p) => p.id === h.perfil_id)
              const main = !!jug && !!h.agente && jug.agentes.includes(h.agente)
              return (
                <li key={i} className={`border-t-4 bg-alza p-3 ${!jug ? 'border-linea' : main ? 'border-verde' : 'border-ambar'}`}>
                  <p className="font-titulo text-3xl leading-none font-semibold">{h.agente}</p>
                  <p className="text-xs text-gris">{rol}</p>
                  <p className="mt-2 font-semibold">{jug?.nombre ?? 'Sin asignar'}</p>
                  {jug && <p className={`flex items-center gap-1 text-xs ${main ? 'text-verde' : 'text-ambar'}`}>{main ? <><Star size={12} aria-hidden />Main Pool</> : 'Fuera de su pool'}</p>}
                </li>
              )
            })}
          </ul>
          <Balance huecos={c.huecos} />
          {c.notas && <p className="max-w-[75ch] whitespace-pre-wrap">{c.notas}</p>}
        </article>
      ))}
      {form && <FormCompo mapa={mapa} compo={form === 'nueva' ? undefined : form} cerrar={() => setForm(null)} />}
    </div>
  )
}

// ── Tácticas ────────────────────────────────────────────────────────────────
function FormTactica({ mapa, inicial, cerrar }: { mapa: Mapa; inicial: Partial<Tactica>; cerrar: () => void }) {
  const { crear, editar, avisar } = useStore()
  const [t, setT] = useState({ lado: 'Ataque' as Lado, tipo: 'Default' as TipoTactica, titulo: '', descripcion: '', claves: '', ...inicial })
  return (
    <Modal titulo={inicial.id ? 'Editar táctica' : `Nueva táctica en ${mapa.nombre}`} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton="Guardar táctica" guardar={async () => {
        const datos = { lado: t.lado, tipo: t.tipo, titulo: t.titulo.trim(), descripcion: t.descripcion.trim(), claves: t.claves.trim() }
        const ok = inicial.id ? await editar('tacticas', inicial.id, datos)
          : await crear('tacticas', { id: uid(), mapa_id: mapa.id, creado: new Date().toISOString(), ...datos })
        if (ok) avisar('Táctica guardada')
        return ok
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Lado"><Elegir valor={t.lado} opciones={['Ataque', 'Defensa'] as const} cambiar={(lado) => setT({ ...t, lado })} /></Campo>
          <Campo nombre="Tipo"><Elegir valor={t.tipo} opciones={TIPOS_TACTICA} cambiar={(tipo) => setT({ ...t, tipo })} /></Campo>
        </div>
        <Campo nombre="Título"><input className="campo" required value={t.titulo} onChange={(e) => setT({ ...t, titulo: e.target.value })} placeholder="Execute a A con doble humo" /></Campo>
        <Campo nombre="Cómo se juega"><textarea className="campo min-h-32!" value={t.descripcion} onChange={(e) => setT({ ...t, descripcion: e.target.value })} /></Campo>
        <Campo nombre="Notas clave" ayuda="Una por línea"><textarea className="campo" value={t.claves} onChange={(e) => setT({ ...t, claves: e.target.value })} /></Campo>
      </Formulario>
    </Modal>
  )
}

function Tacticas({ mapa }: { mapa: Mapa }) {
  const { db, yo, crear, borrar } = useStore()
  const [lado, setLado] = useState<Lado>('Ataque')
  const [form, setForm] = useState<Partial<Tactica> | null>(null)
  const lista = db.tacticas.filter((t) => t.mapa_id === mapa.id && t.lado === lado)
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pestanas nombre="Lado" valor={lado} opciones={['Ataque', 'Defensa'] as const} cambiar={setLado} />
        <button className="btn-rojo" onClick={() => setForm({ lado })}><Plus size={17} />Añadir táctica</button>
      </div>
      {TIPOS_TACTICA.map((tipo) => {
        const deTipo = lista.filter((t) => t.tipo === tipo).sort((a, b) => a.creado.localeCompare(b.creado))
        return (
          <section key={tipo} className="grid gap-3 md:grid-cols-[8rem_1fr]">
            <h2 className="pt-1 text-3xl">{tipo}</h2>
            <div className="grid gap-3">
              {!deTipo.length && (
                <button className="flex min-h-12 items-center gap-2 border border-dashed border-linea px-4 text-left text-sm text-gris hover:text-hueso" onClick={() => setForm({ lado, tipo })}>
                  <Plus size={16} aria-hidden />Añadir {tipo} de {lado.toLowerCase()}
                </button>
              )}
              {deTipo.map((t) => {
                const saben = db.dominadas.filter((d) => d.tactica_id === t.id)
                const mia = saben.find((d) => d.perfil_id === yo!.id)
                return (
                  <article key={t.id} className="carta grid gap-3">
                    <header className="flex items-start justify-between gap-3">
                      <h3 className="pt-1 text-2xl">{t.titulo}</h3>
                      <div className="-mt-1 -mr-2 flex">
                        <button className="btn-icono" aria-label={`Editar ${t.titulo}`} onClick={() => setForm(t)}><Pencil size={17} /></button>
                        <Borrar que={t.titulo} alBorrar={() => borrar('tacticas', t.id)} />
                      </div>
                    </header>
                    {t.descripcion && <p className="max-w-[75ch] whitespace-pre-wrap">{t.descripcion}</p>}
                    {t.claves && <ul className="list-disc pl-5 marker:text-rojo">{t.claves.split('\n').filter((l) => l.trim()).map((l, i) => <li key={i}>{l}</li>)}</ul>}
                    <div className="flex flex-wrap items-center gap-3">
                      <button aria-pressed={!!mia} className={`btn ${mia ? 'bg-verde text-fondo' : 'bg-alza hover:bg-linea'}`}
                        onClick={() => mia ? borrar('dominadas', mia.id) : crear('dominadas', { id: uid(), tactica_id: t.id, perfil_id: yo!.id })}>
                        <Check size={16} aria-hidden />{mia ? 'Dominado' : 'Marcar como aprendido'}
                      </button>
                      <span className="text-sm text-gris" title={cuentaNombres(saben.map((d) => d.perfil_id), db.perfiles)}>La dominan {saben.length} de {db.perfiles.length}</span>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}
      {form && <FormTactica mapa={mapa} inicial={form} cerrar={() => setForm(null)} />}
    </div>
  )
}

export default function MapaDetalle() {
  const { id } = useParams()
  const { db, editar, borrar } = useStore()
  const ir = useNavigate()
  const [vista, setVista] = useState<'tacticas' | 'compos' | 'notas'>('tacticas')
  const [edita, setEdita] = useState(false)
  const mapa = db.mapas.find((m) => m.id === id)
  if (!mapa) return <Vacio accion={<Link to="/mapas" className="btn-gris">Ver todos los mapas</Link>}>Este mapa ya no existe.</Vacio>
  return (
    <>
      <Link to="/mapas" className="mb-4 inline-flex items-center gap-2 text-sm text-gris hover:text-hueso"><ArrowLeft size={16} aria-hidden />Todos los mapas</Link>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-7xl">{mapa.nombre}</h1>
          <p className="text-gris">{mapa.descripcion}</p>
        </div>
        <div className="flex items-center gap-1">
          <Interruptor activo={mapa.en_rotacion} cambiar={(en_rotacion) => void editar('mapas', mapa.id, { en_rotacion })}>En rotación</Interruptor>
          <button className="btn-icono ml-2" aria-label="Editar mapa" onClick={() => setEdita(true)}><Pencil size={17} /></button>
          <Borrar que="mapa con sus tácticas y composiciones" alBorrar={async () => { if (await borrar('mapas', mapa.id)) ir('/mapas') }} />
        </div>
      </header>
      <div className="mb-6">
        <Pestanas nombre="Sección del mapa" valor={vista} cambiar={setVista} opciones={[{ v: 'tacticas', t: 'Tácticas' }, { v: 'compos', t: 'Composiciones' }, { v: 'notas', t: 'Puntuaciones' }]} />
      </div>
      {vista === 'tacticas' ? <Tacticas mapa={mapa} /> : vista === 'compos' ? <Composiciones mapa={mapa} /> : <Puntuaciones mapa={mapa} />}
      {edita && <FormMapa mapa={mapa} cerrar={() => setEdita(false)} />}
    </>
  )
}
