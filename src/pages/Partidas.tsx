import { useMemo, useState } from 'react'
import { ChevronDown, Download, Pencil, Plus, TriangleAlert } from 'lucide-react'
import { ModalImportarPartidas } from '../components/ImportarPartidas'
import { Marcador } from '../components/Marcador'
import { MarcadorCompleto } from '../components/MarcadorCompleto'
import { FotoAgente } from '../components/MediaValorant'
import { RepasoScrim } from '../components/RepasoScrim'
import { Avatar, Borrar, Cabecera, Campo, Elegir, Formulario, Interruptor, Modal, Pestanas, Vacio } from '../components/ui'
import { ROLES, TIPOS_PARTIDA } from '../data/juego'
import { estadisticas, estadisticasSoloDuoTrio } from '../lib/calculos'
import { clasificarPartida, etiquetaGrupo } from '../lib/importarPartidas'
import { falloRepetidoEnScrims } from '../lib/stratbook'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, hoy, num, uid } from '../lib/util'
import type { Partida, Stat, TipoPartida } from '../types'

type Linea = { agente: string; k: string; d: string; a: string }
type VistaPartidas = 'equipo' | 'solo' | 'global'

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
  const { total, mapas, mejor, peor, jugadores } = estadisticas(db, partidas)
  const hayAvanzadas = jugadores.some((j) => j.acs !== null || j.hs !== null)
  const jugadoresVisibles = jugadorSolo && jugadorSolo !== 'todos'
    ? jugadores.filter((j) => j.perfil.id === jugadorSolo)
    : jugadores

  return (
    <section className="mb-8 grid gap-8 lg:grid-cols-2">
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
        <h2 className="mb-2 text-2xl">{jugadorSolo && jugadorSolo !== 'todos' ? 'Rendimiento individual' : 'Por jugador'}</h2>
        {jugadoresVisibles.length ? (
          <div className="overflow-x-auto">
            <table className="w-full tabular-nums">
              <thead>
                <tr className="text-right text-sm text-gris">
                  <th className="py-1 pr-2 text-left font-medium">Jugador</th>
                  <th className="px-1.5 font-medium whitespace-nowrap">Part.</th>
                  <th className="px-1.5 font-medium whitespace-nowrap">K/D/A</th>
                  <th className="px-1.5 font-medium whitespace-nowrap">K/D</th>
                  {hayAvanzadas && <th className="px-1.5 font-medium whitespace-nowrap">ACS</th>}
                  {hayAvanzadas && <th className="pl-1.5 font-medium whitespace-nowrap">% HS</th>}
                </tr>
              </thead>
              <tbody>
                {jugadoresVisibles.map((j) => (
                  <tr key={j.perfil.id} className="border-t border-linea text-right">
                    <th scope="row" className="max-w-[9.5rem] truncate py-2 pr-2 text-left font-semibold">{j.perfil.nombre}</th>
                    <td className="px-1.5 whitespace-nowrap">{j.partidas}</td>
                    <td className="px-1.5 whitespace-nowrap">{j.k}/{j.d}/{j.a}</td>
                    <td className={`pt-1 px-1.5 font-titulo text-2xl leading-none font-semibold whitespace-nowrap ${j.kd >= 1 ? 'text-verde' : ''}`}>{num(j.kd, 2)}</td>
                    {hayAvanzadas && <td className="px-1.5 whitespace-nowrap text-gris">{j.acs != null ? num(j.acs, 0) : '–'}</td>}
                    {hayAvanzadas && <td className="pl-1.5 whitespace-nowrap text-gris">{j.hs != null ? `${num(j.hs, 0)}%` : '–'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-gris">Apunta el K/D/A o importa partidas de Valorant y aquí saldrá la media.</p>}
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
              <p className="text-xs font-semibold tracking-wider text-gris uppercase">{g.nombre}</p>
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
  const { db, yo, editar, borrar, avisar } = useStore()
  const [vista, setVista] = useState<VistaPartidas>('equipo')
  const [tipo, setTipo] = useState<TipoPartida | 'Todas'>('Todas')
  const [jugadorSoloManual, setJugadorSoloManual] = useState<string | 'todos' | null>(null)
  const [form, setForm] = useState<Partida | 'nueva' | null>(null)
  const [importando, setImportando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)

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
    if (vista === 'equipo') {
      return partidasEquipo.filter((p) => tipo === 'Todas' || p.tipo === tipo)
    }
    if (vista === 'solo') {
      if (jugadorSolo === 'todos') return partidasSoloTodas
      return partidasSoloTodas.filter((p) =>
        (statsPorPartida.get(p.id) ?? []).some((s) => s.perfil_id === jugadorSolo),
      )
    }
    return ordenadas.filter((p) => tipo === 'Todas' || p.tipo === tipo)
  }, [vista, tipo, jugadorSolo, partidasEquipo, partidasSoloTodas, ordenadas, statsPorPartida])

  const patronFallo = falloRepetidoEnScrims(db.partidas)

  return (
    <>
      <Cabecera titulo="Partidas y scrims" texto="Apartado compartido de equipo, Solo/Dúo/Trío por jugador y estadísticas globales.">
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
        <p className="mb-5 flex items-center gap-2 border-l-4 border-ambar bg-carta px-4 py-3 text-sm">
          <TriangleAlert size={16} className="shrink-0 text-ambar" aria-hidden />
          <span>
            Foco sugerido para el próximo entreno: <b className="text-ambar">{patronFallo.fallo}</b> se ha repetido en los últimos {patronFallo.seguidos} scrims seguidos.
          </span>
        </p>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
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
      </div>

      {lista.length ? (
        <>
          <Panel partidas={lista} jugadorSolo={vista === 'solo' ? jugadorSolo : undefined} />
          {vista === 'solo' && <PanelSoloDuoTrio partidas={lista} perfilId={jugadorSolo} />}
        </>
      ) : (
        <Vacio
          accion={
            vista === 'solo' && jugadorSolo !== 'todos' && partidasSoloTodas.length > 0 ? (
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
          {vista === 'solo'
            ? jugadorSolo !== 'todos' && partidasSoloTodas.length > 0
              ? `${db.perfiles.find((p) => p.id === jugadorSolo)?.nombre ?? 'Este jugador'} no tiene partidas de Solo / Dúo / Trío todavía, pero sí hay ${partidasSoloTodas.length} de otros compañeros.`
              : 'No hay partidas de Solo / Dúo / Trío para este filtro todavía. Importa tus rankeds desde Valorant y se clasifican solas.'
            : vista === 'equipo'
              ? 'No hay partidas de equipo (Scrim, Premier o 5-stack) con ese filtro.'
              : 'Aún no hay partidas registradas.'}
        </Vacio>
      )}

      {lista.length > 0 && <h2 className="mb-2 text-3xl">Historial</h2>}
      <ul className="divide-y divide-linea">
        {lista.map((p) => {
          const stats = [...(statsPorPartida.get(p.id) ?? [])].sort((a, b) => b.k - a.k)
          const grupo = etiquetaGrupo(p, stats.length)
          const tieneCompleto = Boolean(p.resumen?.jugadores?.length)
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
                      {grupo && <span className="ficha py-0! text-[11px]">{grupo}</span>}
                      {tieneCompleto && <span className="ficha py-0! text-[11px] text-verde">5v5</span>}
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {p.notas ? <p className="whitespace-pre-wrap">{p.notas}</p> : <span />}
                    {(p.tipo === 'Ranked' || p.tipo === 'Amistoso') && (
                      <button
                        type="button"
                        className="btn-gris btn-sm"
                        onClick={async () => {
                          const actual = clasificarPartida(p, stats.length)
                          const nuevo = actual === 'equipo' ? 'solo' : 'equipo'
                          const resumenNuevo = {
                            rondas: p.resumen?.rondas ?? Math.max(1, p.favor + p.contra),
                            jugadores: p.resumen?.jugadores ?? [],
                            ambito: nuevo,
                          } as const
                          if (await editar('partidas', p.id, { resumen: resumenNuevo })) {
                            avisar(nuevo === 'equipo' ? 'Movida al apartado Equipo (Stack)' : 'Movida al apartado Solo / Dúo / Trío')
                          }
                        }}
                      >
                        {clasificarPartida(p, stats.length) === 'equipo'
                          ? 'Mover a Solo / Dúo / Trío'
                          : 'Marcar como Stack de Equipo'}
                      </button>
                    )}
                  </div>
                  {tieneCompleto ? (
                    <MarcadorCompleto
                      jugadores={p.resumen!.jugadores}
                      favor={p.favor}
                      contra={p.contra}
                      rondas={p.resumen!.rondas}
                    />
                  ) : stats.length ? (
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
