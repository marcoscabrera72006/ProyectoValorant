import { useEffect, useMemo, useState } from 'react'
import { Activity, BarChart3, Download, History, Plus, TriangleAlert } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { FilaPartida } from '../components/FilaPartida'
import { ModalImportarPartidas } from '../components/ImportarPartidas'
import { PanelAnalitica } from '../components/PanelAnalitica'
import { TablaStatsVlr } from '../components/TablaStatsVlr'
import { Avatar, Cabecera, Campo, Elegir, Formulario, Interruptor, Modal, Pestanas, Vacio } from '../components/ui'
import { ROLES, TIPOS_PARTIDA } from '../data/juego'
import { estadisticas, estadisticasSoloDuoTrio } from '../lib/calculos'
import { clasificarPartida } from '../lib/importarPartidas'
import { falloRepetidoEnScrims } from '../lib/stratbook'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { hoy, num, uid } from '../lib/util'
import type { Partida, Stat, TipoPartida } from '../types'

type Linea = { agente: string; k: string; d: string; a: string }
type VistaPartidas = 'equipo' | 'solo' | 'global'
type SubVistaPartidas = 'historial' | 'stats' | 'coach'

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

function Panel({ partidas, jugadorSolo }: { partidas: Partida[]; jugadorSolo?: string | 'todos' }) {
  const { db } = useStore()
  const { total, mapas, mejor, peor } = estadisticas(db, partidas)

  return (
    <section className="mb-8 grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="carta grid content-start gap-3">
          <div>
            <p className="font-titulo text-8xl leading-[.8] font-semibold">{num(total.winrate, 0)} %</p>
            <p className="mt-2 text-gris">de winrate: {total.ganadas} {total.ganadas === 1 ? 'victoria' : 'victorias'} en {total.jugadas} {total.jugadas === 1 ? 'partida' : 'partidas'}</p>
          </div>
          {mejor && peor && (
            <p className="text-sm">Mejor mapa: <b className="text-verde">{mejor.mapa.nombre}</b> ({num(mejor.winrate, 0)} %). Peor mapa: <b className="text-derrota">{peor.mapa.nombre}</b> ({num(peor.winrate, 0)} %).</p>
          )}
        </div>
        <div className="carta grid content-start gap-2">
          <h2 className="text-2xl">Winrate por mapa</h2>
          <ul className="grid gap-2">
            {mapas.map((m) => (
              <li key={m.mapa.id} className="grid grid-cols-[5.5rem_1fr_6.5rem] items-center gap-3 text-sm">
                <span className="truncate font-semibold">{m.mapa.nombre}</span>
                <span className="h-3 bg-fondo" aria-hidden><span className="block h-full bg-hueso" style={{ width: `${m.winrate}%` }} /></span>
                <span className="text-right text-gris tabular-nums">{num(m.winrate, 0)} % ({m.ganadas}/{m.jugadas})</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl">{jugadorSolo && jugadorSolo !== 'todos' ? 'Rendimiento individual' : 'Estadísticas de plantilla'}</h2>
          <span className="text-xs text-gris">Estilo VLR.gg · pulsa cualquier columna para ordenar</span>
        </div>
        <TablaStatsVlr partidas={partidas} jugadorSolo={jugadorSolo} />
      </div>
    </section>
  )
}

function PanelSoloDuoTrio({ partidas, perfilId }: { partidas: Partida[]; perfilId: string | 'todos' }) {
  const { db } = useStore()
  const { grupos, companeros } = useMemo(() => estadisticasSoloDuoTrio(db, partidas, perfilId), [db, partidas, perfilId])

  return (
    <section className="mb-8 grid gap-4 md:grid-cols-2">
      <div className="carta grid content-start gap-3">
        <h2 className="text-2xl">Desglose Solo / Dúo / Trío</h2>
        <div className="grid grid-cols-3 gap-2">
          {grupos.map((g) => (
            <div key={g.nombre} className="border border-linea/50 bg-fondo p-3">
              <p className="text-xs font-medium text-gris">{g.nombre}</p>
              <p className={`mt-1 font-titulo text-4xl leading-none font-semibold tabular-nums ${g.jugadas ? (g.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}`}>
                {g.jugadas ? `${num(g.winrate, 0)}%` : '–'}
              </p>
              <p className="mt-1 text-xs text-gris tabular-nums">
                {g.jugadas ? `${g.ganadas}V / ${g.jugadas - g.ganadas}D` : 'Sin partidas'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {perfilId !== 'todos' && (
        <div className="carta grid content-start gap-3">
          <h2 className="text-2xl">Con quién rinde mejor en dúo/trío</h2>
          {companeros.length ? (
            <ul className="divide-y divide-linea/60">
              {companeros.slice(0, 5).map((c) => (
                <li key={c.perfil.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Avatar perfil={c.perfil} />
                    <span className="truncate font-semibold">{c.perfil.nombre}</span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums">
                    <b className={c.winrate >= 50 ? 'text-verde' : 'text-rojo'}>{num(c.winrate, 0)}%</b>
                    <span className="ml-2 text-gris">({c.ganadas}/{c.jugadas})</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gris">Cuando juegue en dúo o trío con alguien del equipo, aparecerá aquí el winrate juntos.</p>
          )}
        </div>
      )}
    </section>
  )
}

export default function Partidas() {
  const { db, yo, borrar } = useStore()
  const [params, setParams] = useSearchParams()
  const [vista, setVista] = useState<VistaPartidas>('equipo')
  const [subVista, setSubVista] = useState<SubVistaPartidas>('historial')
  const [tipo, setTipo] = useState<TipoPartida | 'Todas'>('Todas')
  const [filtroMapa, setFiltroMapa] = useState<string>('')
  const [jugadorSoloManual, setJugadorSoloManual] = useState<string | 'todos' | null>(null)
  const [form, setForm] = useState<Partida | 'nueva' | null>(null)
  const [importando, setImportando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)

  useEffect(() => {
    if (params.get('importar') === '1' && backend.importarPartidas) {
      setImportando(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  // Mapa rápido `partida_id -> stats` para clasificar Equipo (5-stack/Scrim/Torneo) vs Solo/Dúo/Trío.
  const statsPorPartida = useMemo(() => {
    const mapa = new Map<string, Stat[]>()
    for (const s of db.partida_stats) {
      const arr = mapa.get(s.partida_id) ?? []
      arr.push(s)
      mapa.set(s.partida_id, arr)
    }
    return mapa
  }, [db.partida_stats])

  const ordenadas = useMemo(
    () => [...db.partidas].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado)),
    [db.partidas],
  )

  const partidasEquipo = useMemo(
    () => ordenadas.filter((p) => clasificarPartida(p, statsPorPartida.get(p.id)?.length ?? 0) === 'equipo'),
    [ordenadas, statsPorPartida],
  )

  const partidasSoloTodas = useMemo(
    () => ordenadas.filter((p) => clasificarPartida(p, statsPorPartida.get(p.id)?.length ?? 0) === 'solo'),
    [ordenadas, statsPorPartida],
  )

  // Por defecto muestra las mías si tengo alguna; si aún no tengo pero sí hay del equipo, enseña todas.
  const jugadorSolo: string | 'todos' = useMemo(() => {
    if (jugadorSoloManual !== null) return jugadorSoloManual
    if (yo && partidasSoloTodas.some((p) => (statsPorPartida.get(p.id) ?? []).some((s) => s.perfil_id === yo.id))) {
      return yo.id
    }
    return partidasSoloTodas.length > 0 ? 'todos' : (yo?.id ?? 'todos')
  }, [jugadorSoloManual, yo, partidasSoloTodas, statsPorPartida])

  const lista = useMemo(() => {
    let base: Partida[]
    if (vista === 'equipo') {
      base = partidasEquipo.filter((p) => tipo === 'Todas' || p.tipo === tipo)
    } else if (vista === 'solo') {
      base = jugadorSolo === 'todos'
        ? partidasSoloTodas
        : partidasSoloTodas.filter((p) =>
            (statsPorPartida.get(p.id) ?? []).some((s) => s.perfil_id === jugadorSolo),
          )
    } else {
      base = ordenadas.filter((p) => tipo === 'Todas' || p.tipo === tipo)
    }
    return filtroMapa ? base.filter((p) => p.mapa_id === filtroMapa) : base
  }, [vista, tipo, jugadorSolo, filtroMapa, partidasEquipo, partidasSoloTodas, ordenadas, statsPorPartida])

  const resumenRapido = useMemo(() => {
    const ganadas = lista.filter((p) => p.favor > p.contra).length
    const empatadas = lista.filter((p) => p.favor === p.contra).length
    const perdidas = lista.length - ganadas - empatadas
    const wr = lista.length ? (100 * ganadas) / lista.length : 0
    const ultimas5 = lista.slice(0, 5).map((p) => (p.favor > p.contra ? 'V' : p.favor < p.contra ? 'D' : 'E'))
    return { ganadas, perdidas, empatadas, wr, ultimas5 }
  }, [lista])

  const patronFallo = falloRepetidoEnScrims(db.partidas)

  return (
    <>
      <Cabecera titulo="Partidas y scrims">
        <div className="flex flex-wrap gap-2">
          {backend.importarPartidas && (
            <button className="btn-gris" onClick={() => setImportando(true)}>
              <Download size={16} />Importar de Valorant
            </button>
          )}
          <button className="btn-rojo" onClick={() => setForm('nueva')}><Plus size={17} />Registrar partida</button>
        </div>
      </Cabecera>

      {vista !== 'solo' && patronFallo && (
        <p className="mb-5 flex items-center gap-2.5 border border-ambar/35 bg-carta px-4 py-3 text-sm">
          <TriangleAlert size={16} className="shrink-0 text-ambar" aria-hidden />
          <span>
            Foco sugerido para el próximo entreno: <b className="text-ambar">{patronFallo.fallo}</b> se ha repetido en los últimos {patronFallo.seguidos} scrims seguidos.
          </span>
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          nombre="Apartado de partidas"
          valor={vista}
          cambiar={setVista}
          opciones={[
            { v: 'equipo', t: `Equipo (${partidasEquipo.length})` },
            { v: 'solo', t: `Solo / Dúo / Trío (${partidasSoloTodas.length})` },
            { v: 'global', t: `Global (${ordenadas.length})` },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {vista === 'solo' ? (
            <label className="flex items-center gap-2 text-sm text-gris">
              <span>Jugador:</span>
              <select
                className="campo w-auto! py-1.5!"
                value={jugadorSolo}
                onChange={(e) => setJugadorSoloManual(e.target.value)}
                aria-label="Filtrar Solo/Dúo/Trío por jugador"
              >
                <option value="todos">Todo el equipo</option>
                {db.perfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}{p.id === yo?.id ? ' (yo)' : ''}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <Pestanas nombre="Tipo de partida" valor={tipo} cambiar={setTipo} opciones={['Todas', ...TIPOS_PARTIDA] as const} />
          )}

          <select
            className="campo w-auto! py-1.5! text-sm"
            value={filtroMapa}
            onChange={(e) => setFiltroMapa(e.target.value)}
            aria-label="Filtrar por mapa"
          >
            <option value="">Todos los mapas</option>
            {[...db.mapas]
              .sort((a, b) => Number(b.en_rotacion) - Number(a.en_rotacion) || a.nombre.localeCompare(b.nombre))
              .map((m) => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
          </select>
        </div>
      </div>

      {/* Selector de subvista: Historial limpio vs Estadísticas VLR vs Lectura táctica */}
      {lista.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-linea/60 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Vista de partidas">
            {([
              { id: 'historial', texto: `Historial (${lista.length})`, Icono: History },
              { id: 'stats', texto: 'Estadísticas VLR', Icono: BarChart3 },
              { id: 'coach', texto: 'Lectura táctica', Icono: Activity },
            ] as const).map(({ id, texto, Icono }) => {
              const activo = subVista === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activo}
                  onClick={() => setSubVista(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold transition-colors ${
                    activo
                      ? 'bg-rojo text-fondo'
                      : 'bg-carta text-gris hover:bg-alza hover:text-hueso'
                  }`}
                >
                  <Icono size={15} aria-hidden />
                  {texto}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <span className="text-gris">
              Winrate:{' '}
              <b className={resumenRapido.wr >= 50 ? 'text-verde' : 'text-derrota'}>
                {num(resumenRapido.wr, 0)}%
              </b>{' '}
              ({resumenRapido.ganadas}V / {resumenRapido.perdidas}D)
            </span>
            {resumenRapido.ultimas5.length > 0 && (
              <span className="inline-flex items-center gap-1" aria-label="Últimas 5 partidas">
                {resumenRapido.ultimas5.map((r, i) => (
                  <span
                    key={i}
                    className={`grid size-5 place-items-center text-[10px] font-bold ${
                      r === 'V'
                        ? 'bg-verde/20 text-verde'
                        : r === 'D'
                          ? 'bg-derrota/20 text-derrota'
                          : 'bg-ambar/20 text-ambar'
                    }`}
                  >
                    {r}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
      )}

      <div key={`${vista}-${subVista}`} className="vista-entrar">
        {!lista.length ? (
          <Vacio
            accion={
              filtroMapa ? (
                <button className="btn-gris" onClick={() => setFiltroMapa('')}>
                  Quitar filtro de mapa
                </button>
              ) : vista === 'solo' && jugadorSolo !== 'todos' && partidasSoloTodas.length > 0 ? (
                <button className="btn-gris" onClick={() => setJugadorSoloManual('todos')}>
                  Ver las {partidasSoloTodas.length} del equipo
                </button>
              ) : backend.importarPartidas ? (
                <button className="btn-rojo" onClick={() => setImportando(true)}>
                  <Download size={16} />Importar partidas de Valorant
                </button>
              ) : undefined
            }
          >
            {filtroMapa
              ? 'No hay partidas registradas en ese mapa para este filtro.'
              : vista === 'solo'
                ? jugadorSolo !== 'todos' && partidasSoloTodas.length > 0
                  ? `${db.perfiles.find((p) => p.id === jugadorSolo)?.nombre ?? 'Este jugador'} no tiene partidas de Solo / Dúo / Trío todavía, pero sí hay ${partidasSoloTodas.length} de otros compañeros.`
                  : 'No hay partidas de Solo / Dúo / Trío para este filtro todavía. Importa tus rankeds desde Valorant y se clasifican solas.'
                : vista === 'equipo'
                  ? 'No hay partidas de equipo (Scrim, Premier o 5-stack) con ese filtro.'
                  : 'Aún no hay partidas registradas.'}
          </Vacio>
        ) : subVista === 'historial' ? (
          <ul className="grid gap-2.5">
            {lista.map((p) => {
              const stats = [...(statsPorPartida.get(p.id) ?? [])].sort((a, b) => b.k - a.k)
              return (
                <FilaPartida
                  key={p.id}
                  partida={p}
                  stats={stats}
                  abierta={abierta === p.id}
                  alAlternar={() => setAbierta(abierta === p.id ? null : p.id)}
                  alEditar={() => setForm(p)}
                  alBorrar={() => borrar('partidas', p.id)}
                />
              )
            })}
          </ul>
        ) : subVista === 'stats' ? (
          <>
            <Panel partidas={lista} jugadorSolo={vista === 'solo' ? jugadorSolo : undefined} />
            {vista === 'solo' && <PanelSoloDuoTrio partidas={lista} perfilId={jugadorSolo} />}
          </>
        ) : lista.length >= 2 ? (
          <PanelAnalitica partidas={lista} />
        ) : (
          <Vacio>Hace falta un mínimo de 2 partidas en este filtro para generar la lectura táctica y detector de tilt.</Vacio>
        )}
      </div>
      {form && <FormPartida partida={form === 'nueva' ? undefined : form} cerrar={() => setForm(null)} />}
      {importando && <ModalImportarPartidas cerrar={() => setImportando(false)} />}
    </>
  )
}
