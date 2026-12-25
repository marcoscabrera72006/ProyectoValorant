import { lazy, Suspense, useState } from 'react'
import { ArrowLeft, Pencil, Plus, Star, Swords } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Balance, FormCompo } from '../components/FormCompo'
import { FormMapa } from '../components/FormMapa'
import { FondoMapa, FotoAgente } from '../components/MediaValorant'
import { PanelMetaMapa } from '../components/PanelMetaMapa'
import { PanelPartidasMapa } from '../components/PanelPartidasMapa'
import { PanelTacticas } from '../components/PanelTacticas'
import { Avatar, Borrar, Campo, Interruptor, Pestanas, Vacio } from '../components/ui'
import type { PresetCompoMeta } from '../data/composMeta'
import { MAPA_TIERS, tierDeAgente } from '../lib/agentPool'
import { useStore } from '../lib/store'
import { media, num, uid } from '../lib/util'
import type { Composicion, Mapa } from '../types'

const ChuletaMapa = lazy(() => import('../components/ChuletaMapa').then((m) => ({ default: m.ChuletaMapa })))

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
function Composiciones({ mapa }: { mapa: Mapa }) {
  const { db, borrar } = useStore()
  const [form, setForm] = useState<{ compo?: Composicion; preset?: PresetCompoMeta } | null>(null)
  const lista = db.composiciones.filter((c) => c.mapa_id === mapa.id).sort((a, b) => a.creado.localeCompare(b.creado))
  const boton = <button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Crear composición</button>
  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        {lista.length ? <div>{boton}</div> : <Vacio accion={boton}>Todavía no hay composiciones para {mapa.nombre}. Elegid cinco agentes y quién lleva a cada uno, o cargad un preset meta abajo.</Vacio>}
        {lista.map((c) => (
          <article key={c.id} className="carta grid gap-4">
            <header className="flex items-start justify-between gap-3">
              <h2 className="pt-1 text-3xl">{c.nombre}</h2>
              <div className="-mt-1 -mr-2 flex">
                <button className="btn-icono" aria-label={`Editar ${c.nombre}`} onClick={() => setForm({ compo: c })}><Pencil size={17} /></button>
                <Borrar que={c.nombre} alBorrar={() => borrar('composiciones', c.id)} />
              </div>
            </header>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {c.huecos.map((h, i) => {
                const rol = db.agentes.find((a) => a.nombre === h.agente)?.rol
                const jug = db.perfiles.find((p) => p.id === h.perfil_id)
                const tier = jug && h.agente ? tierDeAgente(jug, h.agente) : null
                const def = tier ? MAPA_TIERS[tier] : null
                return (
                  <li key={i} className={`border-t-4 bg-alza p-3 ${!jug ? 'border-linea' : def ? def.bordeTope : 'border-rojo/70'}`}>
                    <div className="flex items-center gap-2.5">
                      <FotoAgente nombre={h.agente} tamano="md" />
                      <div className="min-w-0">
                        <p className="truncate font-titulo text-3xl leading-none font-semibold">{h.agente}</p>
                        <p className="text-xs text-gris">{rol}</p>
                      </div>
                    </div>
                    <p className="mt-2 font-semibold">{jug?.nombre ?? 'Sin asignar'}</p>
                    {jug && (
                      <p className={`flex items-center gap-1 text-xs ${def ? def.texto : 'text-rojo'}`}>
                        {def ? <><Star size={12} aria-hidden />{def.nombre}</> : 'Fuera de su pool'}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
            <Balance huecos={c.huecos} mapaNombre={mapa.nombre} />
            {c.notas && <p className="max-w-[75ch] whitespace-pre-wrap">{c.notas}</p>}
          </article>
        ))}
      </div>

      <PanelMetaMapa mapa={mapa} alUsarPreset={(preset) => setForm({ preset })} />

      {form && <FormCompo mapa={mapa} compo={form.compo} presetInicial={form.preset} cerrar={() => setForm(null)} />}
    </div>
  )
}

export default function MapaDetalle() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { db, editar, borrar } = useStore()
  const ir = useNavigate()
  const [vista, setVista] = useState<'tacticas' | 'compos' | 'partidas' | 'notas'>('tacticas')
  const [edita, setEdita] = useState(false)
  const modoPartido = params.get('partido') === '1'
  const abrirPartido = () => setParams({ partido: '1' }, { replace: true })
  const cerrarPartido = () => setParams({}, { replace: true })
  const mapa = db.mapas.find((m) => m.id === id)
  if (!mapa) return <Vacio accion={<Link to="/mapas" className="btn-gris">Ver todos los mapas</Link>}>Este mapa ya no existe.</Vacio>
  const numPartidas = db.partidas.filter((p) => p.mapa_id === mapa.id).length
  return (
    <>
      <Link to="/mapas" className="mb-4 inline-flex items-center gap-2 text-sm text-gris hover:text-hueso"><ArrowLeft size={16} aria-hidden />Todos los mapas</Link>
      <header className="relative mb-6 flex flex-wrap items-end justify-between gap-4 overflow-hidden border-l-4 border-rojo bg-carta p-5 sm:p-6">
        <FondoMapa nombre={mapa.nombre} intenso />
        <div className="relative">
          <h1 className="text-7xl">{mapa.nombre}</h1>
          <p className="text-gris">{mapa.descripcion}</p>
        </div>
        <div className="relative flex flex-wrap items-center gap-2">
          <button type="button" className="btn-rojo btn-sm" onClick={abrirPartido}>
            <Swords size={14} aria-hidden />Modo Partido
          </button>
          <Interruptor activo={mapa.en_rotacion} cambiar={(en_rotacion) => void editar('mapas', mapa.id, { en_rotacion })}>En rotación</Interruptor>
          <button className="btn-icono" aria-label="Editar mapa" onClick={() => setEdita(true)}><Pencil size={17} /></button>
          <Borrar que="mapa con sus tácticas y composiciones" alBorrar={async () => { if (await borrar('mapas', mapa.id)) ir('/mapas') }} />
        </div>
      </header>
      <div className="mb-6">
        <Pestanas
          nombre="Sección del mapa"
          valor={vista}
          cambiar={setVista}
          opciones={[
            { v: 'tacticas', t: 'Tácticas' },
            { v: 'compos', t: 'Composiciones' },
            { v: 'partidas', t: `Partidas${numPartidas ? ` (${numPartidas})` : ''}` },
            { v: 'notas', t: 'Puntuaciones' },
          ]}
        />
      </div>
      {vista === 'tacticas' ? (
        <PanelTacticas mapa={mapa} />
      ) : vista === 'compos' ? (
        <Composiciones mapa={mapa} />
      ) : vista === 'partidas' ? (
        <PanelPartidasMapa mapa={mapa} />
      ) : (
        <Puntuaciones mapa={mapa} />
      )}
      {edita && <FormMapa mapa={mapa} cerrar={() => setEdita(false)} />}
      {modoPartido && (
        <Suspense fallback={null}>
          <ChuletaMapa mapa={mapa} cerrar={cerrarPartido} />
        </Suspense>
      )}
    </>
  )
}
