import { useState } from 'react'
import { ChevronDown, Download, Pencil, Plus, TriangleAlert } from 'lucide-react'
import { ModalImportarPartidas } from '../components/ImportarPartidas'
import { Marcador } from '../components/Marcador'
import { FotoAgente } from '../components/MediaValorant'
import { RepasoScrim } from '../components/RepasoScrim'
import { Borrar, Cabecera, Campo, Elegir, Formulario, Interruptor, Modal, Pestanas, Vacio } from '../components/ui'
import { ROLES, TIPOS_PARTIDA } from '../data/juego'
import { estadisticas } from '../lib/calculos'
import { falloRepetidoEnScrims } from '../lib/stratbook'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, hoy, num, uid } from '../lib/util'
import type { Partida, Stat, TipoPartida } from '../types'

type Linea = { agente: string; k: string; d: string; a: string }

function FormPartida({ partida, cerrar }: { partida?: Partida; cerrar: () => void }) {
  const { db, crear, editar, guardar, borrar, avisar } = useStore()
  const previas = db.partida_stats.filter((s) => s.partida_id === partida?.id)
  // Si algo falla a medias, reintentar no debe crear una segunda partida.
  const [id] = useState(() => partida?.id ?? uid())
  const [p, setP] = useState({ fecha: hoy(), rival: '', mapa_id: null as string | null, tipo: 'Scrim' as TipoPartida, ot: false, notas: '', ...partida, favor: String(partida?.favor ?? ''), contra: String(partida?.contra ?? '') })
  const [lineas, setLineas] = useState<Record<string, Linea>>(() => Object.fromEntries(previas.map((s) => [s.perfil_id, { agente: s.agente ?? '', k: String(s.k), d: String(s.d), a: String(s.a) }])))
  const marcador = (c: 'favor' | 'contra', v: string) => {
    const n = { ...p, [c]: v }
    setP({ ...n, ot: Number(n.favor) >= 12 && Number(n.contra) >= 12 })
  }
  const linea = (perfil: string, c: Partial<Linea>) => setLineas({ ...lineas, [perfil]: { ...(lineas[perfil] ?? { agente: '', k: '', d: '', a: '' }), ...c } })
  return (
    <Modal titulo={partida ? 'Editar partida' : 'Registrar partida'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton={partida ? 'Guardar cambios' : 'Registrar partida'} guardar={async () => {
        const datos = { fecha: p.fecha, rival: p.rival.trim(), mapa_id: p.mapa_id || null, tipo: p.tipo, favor: Number(p.favor), contra: Number(p.contra), ot: p.ot, notas: p.notas.trim() }
        const existe = db.partidas.some((x) => x.id === id)
        if (!(existe ? await editar('partidas', id, datos) : await crear('partidas', { id, creado: new Date().toISOString(), ...datos }))) return false
        for (const perfil of db.perfiles) {
          const l = lineas[perfil.id]
          const previa = previas.find((s) => s.perfil_id === perfil.id)
          const juega = l && (l.k !== '' || l.d !== '' || l.a !== '')
          if (juega) {
            const s: Stat = { id: previa?.id ?? uid(), partida_id: id, perfil_id: perfil.id, agente: l.agente || null, k: Number(l.k), d: Number(l.d), a: Number(l.a) }
            if (!(await guardar('partida_stats', s, ['partida_id', 'perfil_id']))) return false
          } else if (previa && !(await borrar('partida_stats', previa.id))) return false
        }
        avisar('Partida guardada')
        return true
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Rival"><input className="campo" required value={p.rival} onChange={(e) => setP({ ...p, rival: e.target.value })} placeholder="Nombre del equipo, o Ranked" /></Campo>
          <Campo nombre="Tipo"><Elegir valor={p.tipo} opciones={TIPOS_PARTIDA} cambiar={(tipo) => setP({ ...p, tipo })} /></Campo>
          <Campo nombre="Mapa"><Elegir valor={p.mapa_id ?? ''} vacio="Elige el mapa" required cambiar={(mapa_id) => setP({ ...p, mapa_id: mapa_id || null })} opciones={db.mapas.map((m) => ({ v: m.id, t: m.nombre }))} /></Campo>
          <Campo nombre="Fecha"><input type="date" className="campo" required value={p.fecha} onChange={(e) => setP({ ...p, fecha: e.target.value })} /></Campo>
          <Campo nombre="Rondas nuestras"><input type="number" min={0} max={99} className="campo" required value={p.favor} onChange={(e) => marcador('favor', e.target.value)} placeholder="13" /></Campo>
          <Campo nombre="Rondas del rival"><input type="number" min={0} max={99} className="campo" required value={p.contra} onChange={(e) => marcador('contra', e.target.value)} placeholder="9" /></Campo>
        </div>
        <Interruptor activo={p.ot} cambiar={(ot) => setP({ ...p, ot })}>Hubo prórroga (OT)</Interruptor>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">K/D/A <span className="font-normal text-gris">(deja en blanco a quien no jugó)</span></legend>
          {db.perfiles.map((j) => {
            const l = lineas[j.id] ?? { agente: '', k: '', d: '', a: '' }
            return (
              <div key={j.id} className="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 sm:grid-cols-[7rem_1fr_4.5rem_4.5rem_4.5rem]">
                <span className="col-span-1 truncate text-sm font-semibold">{j.nombre}</span>
                <select className="campo col-span-2 sm:col-span-1" aria-label={`Agente de ${j.nombre}`} value={l.agente} onChange={(e) => linea(j.id, { agente: e.target.value })}>
                  <option value="">Agente</option>
                  {ROLES.map((r) => <optgroup key={r} label={r}>{db.agentes.filter((a) => a.rol === r).map((a) => <option key={a.id}>{a.nombre}</option>)}</optgroup>)}
                </select>
                {(['k', 'd', 'a'] as const).map((c) => (
                  <input key={c} type="number" min={0} max={199} className="campo" value={l[c]} placeholder={c.toUpperCase()} aria-label={`${{ k: 'Bajas', d: 'Muertes', a: 'Asistencias' }[c]} de ${j.nombre}`} onChange={(e) => linea(j.id, { [c]: e.target.value })} />
                ))}
              </div>
            )
          })}
        </fieldset>
        <Campo nombre="Notas"><textarea className="campo" value={p.notas} onChange={(e) => setP({ ...p, notas: e.target.value })} placeholder="Qué funcionó y qué no" /></Campo>
      </Formulario>
    </Modal>
  )
}

function Panel({ partidas }: { partidas: Partida[] }) {
  const { db } = useStore()
  const { total, mapas, mejor, peor, jugadores } = estadisticas(db, partidas)
  return (
    <section className="mb-10 grid gap-8 lg:grid-cols-2">
      <div className="grid content-start gap-6">
        <div>
          <p className="font-titulo text-8xl leading-[.8] font-semibold">{num(total.winrate, 0)} %</p>
          <p className="mt-2 text-gris">de winrate: {total.ganadas} {total.ganadas === 1 ? 'victoria' : 'victorias'} en {total.jugadas} {total.jugadas === 1 ? 'partida' : 'partidas'}</p>
        </div>
        {mejor && peor && (
          <p>Mejor mapa: <b className="text-verde">{mejor.mapa.nombre}</b> ({num(mejor.winrate, 0)} %). Peor mapa: <b className="text-rojo">{peor.mapa.nombre}</b> ({num(peor.winrate, 0)} %).</p>
        )}
        <div>
          <h2 className="mb-2 text-2xl">Winrate por mapa</h2>
          <ul className="grid gap-2">
            {mapas.map((m) => (
              <li key={m.mapa.id} className="grid grid-cols-[5.5rem_1fr_6.5rem] items-center gap-3 text-sm">
                <span className="truncate font-semibold">{m.mapa.nombre}</span>
                <span className="h-3 bg-carta" aria-hidden><span className="block h-full bg-hueso" style={{ width: `${m.winrate}%` }} /></span>
                <span className="text-right text-gris tabular-nums">{num(m.winrate, 0)} % ({m.ganadas}/{m.jugadas})</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div>
        <h2 className="mb-2 text-2xl">Por jugador</h2>
        {jugadores.length ? (
          <div className="overflow-x-auto">
            <table className="w-full tabular-nums">
              <thead><tr className="text-right text-sm text-gris"><th className="py-1 pr-2 text-left font-medium">Jugador</th><th className="px-1 font-medium whitespace-nowrap">Partidas</th><th className="px-1 font-medium whitespace-nowrap">K/D/A</th><th className="pl-1 font-medium whitespace-nowrap">K/D medio</th></tr></thead>
              <tbody>
                {jugadores.map((j) => (
                  <tr key={j.perfil.id} className="border-t border-linea text-right">
                    <th scope="row" className="max-w-[10rem] truncate py-2 pr-2 text-left font-semibold">{j.perfil.nombre}</th><td className="px-1 whitespace-nowrap">{j.partidas}</td><td className="px-1 whitespace-nowrap">{j.k}/{j.d}/{j.a}</td>
                    <td className={`pt-1 pl-1 font-titulo text-2xl leading-none font-semibold whitespace-nowrap ${j.kd >= 1 ? 'text-verde' : ''}`}>{num(j.kd, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-gris">Apunta el K/D/A en las partidas y aquí saldrá la media de cada uno.</p>}
      </div>
    </section>
  )
}

export default function Partidas() {
  const { db, borrar } = useStore()
  const [tipo, setTipo] = useState<TipoPartida | 'Todas'>('Todas')
  const [form, setForm] = useState<Partida | 'nueva' | null>(null)
  const [importando, setImportando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const lista = db.partidas.filter((p) => tipo === 'Todas' || p.tipo === tipo).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))
  const patronFallo = falloRepetidoEnScrims(db.partidas)
  return (
    <>
      <Cabecera titulo="Partidas y scrims" texto="Registra el resultado y las estadísticas salen solas.">
        <div className="flex flex-wrap gap-2">
          {backend.importarPartidas && (
            <button className="btn-gris" onClick={() => setImportando(true)}>
              <Download size={16} />Importar de Valorant
            </button>
          )}
          <button className="btn-rojo" onClick={() => setForm('nueva')}><Plus size={17} />Registrar partida</button>
        </div>
      </Cabecera>
      {patronFallo && (
        <p className="mb-5 flex items-center gap-2 border-l-4 border-ambar bg-carta px-4 py-3 text-sm">
          <TriangleAlert size={16} className="shrink-0 text-ambar" aria-hidden />
          <span>
            Foco sugerido para el próximo entreno: <b className="text-ambar">{patronFallo.fallo}</b> se ha repetido en los últimos {patronFallo.seguidos} scrims seguidos.
          </span>
        </p>
      )}
      <div className="mb-6"><Pestanas nombre="Tipo de partida" valor={tipo} cambiar={setTipo} opciones={['Todas', ...TIPOS_PARTIDA] as const} /></div>
      {lista.length ? <Panel partidas={lista} /> : <Vacio>{tipo === 'Todas' ? 'Aún no hay partidas. Registra la primera y empezamos a sacar números.' : `No hay partidas de tipo ${tipo}.`}</Vacio>}
      {lista.length > 0 && <h2 className="mb-2 text-3xl">Historial</h2>}
      <ul className="divide-y divide-linea">
        {lista.map((p) => {
          const stats = db.partida_stats.filter((s) => s.partida_id === p.id).sort((a, b) => b.k - a.k)
          const ver = abierta === p.id
          return (
            <li key={p.id} className="py-3">
              <div className="flex items-center gap-3">
                <button className="flex min-w-0 flex-1 items-center gap-4 text-left" aria-expanded={ver} onClick={() => setAbierta(ver ? null : p.id)}>
                  <Marcador p={p} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{p.rival}</b>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-gris">
                      <span>{[db.mapas.find((m) => m.id === p.mapa_id)?.nombre, p.tipo, fechaCorta(p.fecha)].filter(Boolean).join(', ')}</span>
                      {p.fallos_scrim?.map((f) => <span key={f} className="ficha py-0! text-[11px] text-ambar">{f}</span>)}
                    </span>
                  </span>
                  <ChevronDown size={18} className={`shrink-0 text-gris transition-transform ${ver ? 'rotate-180' : ''}`} aria-hidden />
                </button>
                <button className="btn-icono" aria-label={`Editar partida contra ${p.rival}`} onClick={() => setForm(p)}><Pencil size={17} /></button>
                <Borrar que={`partida contra ${p.rival}`} alBorrar={() => borrar('partidas', p.id)} />
              </div>
              {ver && (
                <div className="mt-3 grid gap-3 border-l-2 border-linea pl-4">
                  {p.notas && <p className="whitespace-pre-wrap">{p.notas}</p>}
                  {stats.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full max-w-xl text-sm tabular-nums">
                        <thead><tr className="text-right text-gris"><th className="pr-2 text-left font-medium">Jugador</th><th className="pr-2 text-left font-medium">Agente</th><th className="px-1 font-medium">K</th><th className="px-1 font-medium">D</th><th className="pl-1 font-medium">A</th></tr></thead>
                        <tbody>{stats.map((s) => <tr key={s.id} className="text-right"><td className="max-w-[10rem] truncate py-1 pr-2 text-left font-semibold">{db.perfiles.find((x) => x.id === s.perfil_id)?.nombre}</td><td className="pr-2 text-left whitespace-nowrap"><span className="inline-flex items-center gap-1.5"><FotoAgente nombre={s.agente} tamano="xs" />{s.agente ?? '–'}</span></td><td className="px-1">{s.k}</td><td className="px-1">{s.d}</td><td className="pl-1">{s.a}</td></tr>)}</tbody>
                      </table>
                    </div>
                  ) : <p className="text-sm text-gris">Sin K/D/A apuntado.</p>}
                  {(p.tipo === 'Scrim' || p.tipo === 'Torneo') && <RepasoScrim partida={p} />}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {form && <FormPartida partida={form === 'nueva' ? undefined : form} cerrar={() => setForm(null)} />}
      {importando && <ModalImportarPartidas cerrar={() => setImportando(false)} />}
    </>
  )
}
