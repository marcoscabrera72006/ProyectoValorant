import { useMemo, useState } from 'react'
import { ChevronDown, Download, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { estadisticas } from '../lib/calculos'
import { clasificarPartida, etiquetaGrupo } from '../lib/importarPartidas'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, num } from '../lib/util'
import type { Mapa, Stat } from '../types'
import { ModalImportarPartidas } from './ImportarPartidas'
import { Marcador } from './Marcador'
import { MarcadorCompleto } from './MarcadorCompleto'
import { FotoAgente } from './MediaValorant'
import { RepasoScrim } from './RepasoScrim'
import { Pestanas, Vacio } from './ui'

type FiltroMapa = 'equipo' | 'solo' | 'global'

/** Pestaña sincronizada con el historial de Partidas para un mapa concreto. */
export function PanelPartidasMapa({ mapa }: { mapa: Mapa }) {
  const { db } = useStore()
  const [filtro, setFiltro] = useState<FiltroMapa>('equipo')
  const [abierta, setAbierta] = useState<string | null>(null)
  const [importando, setImportando] = useState(false)

  const statsPorPartida = useMemo(() => {
    const m = new Map<string, Stat[]>()
    for (const s of db.partida_stats) {
      const arr = m.get(s.partida_id) ?? []
      arr.push(s)
      m.set(s.partida_id, arr)
    }
    return m
  }, [db.partida_stats])

  const delMapa = useMemo(
    () =>
      db.partidas
        .filter((p) => p.mapa_id === mapa.id)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado)),
    [db.partidas, mapa.id],
  )

  const deEquipo = useMemo(
    () => delMapa.filter((p) => clasificarPartida(p, statsPorPartida.get(p.id)?.length ?? 0) === 'equipo'),
    [delMapa, statsPorPartida],
  )
  const deSolo = useMemo(
    () => delMapa.filter((p) => clasificarPartida(p, statsPorPartida.get(p.id)?.length ?? 0) === 'solo'),
    [delMapa, statsPorPartida],
  )

  const visibles = filtro === 'equipo' ? deEquipo : filtro === 'solo' ? deSolo : delMapa
  const { total, jugadores } = useMemo(() => estadisticas(db, visibles), [db, visibles])
  const hayAvanzadas = jugadores.some((j) => j.acs !== null || j.hs !== null)

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          nombre={`Partidas en ${mapa.nombre}`}
          valor={filtro}
          cambiar={setFiltro}
          opciones={[
            { v: 'equipo', t: `Equipo (${deEquipo.length})` },
            { v: 'solo', t: `Solo / Dúo / Trío (${deSolo.length})` },
            { v: 'global', t: `Global (${delMapa.length})` },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {backend.importarPartidas && (
            <button type="button" className="btn-gris btn-sm" onClick={() => setImportando(true)}>
              <Download size={14} />Importar de Valorant
            </button>
          )}
          <Link to="/partidas" className="btn-gris btn-sm">
            <ExternalLink size={14} />Abrir Partidas
          </Link>
        </div>
      </div>

      {!visibles.length ? (
        <Vacio
          accion={
            backend.importarPartidas ? (
              <button type="button" className="btn-rojo" onClick={() => setImportando(true)}>
                <Download size={16} />Importar partidas de Valorant
              </button>
            ) : (
              <Link to="/partidas" className="btn-gris">Registrar en Partidas</Link>
            )
          }
        >
          {delMapa.length === 0
            ? `Todavía no hay partidas apuntadas en ${mapa.nombre}. Cuando importéis o registréis una en Partidas, saldrá aquí automáticamente.`
            : `No hay partidas de ${filtro === 'equipo' ? 'Equipo' : 'Solo / Dúo / Trío'} en ${mapa.nombre}.`}
        </Vacio>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.3fr]">
            <div className="carta grid content-center gap-2">
              <p className="text-xs font-semibold tracking-wider text-gris uppercase">
                Winrate en {mapa.nombre}
              </p>
              <p className={`font-titulo text-7xl leading-[.82] font-semibold tabular-nums ${total.winrate >= 50 ? 'text-verde' : 'text-rojo'}`}>
                {num(total.winrate, 0)} %
              </p>
              <p className="text-sm text-gris">
                {total.ganadas} {total.ganadas === 1 ? 'victoria' : 'victorias'} y {total.jugadas - total.ganadas}{' '}
                {total.jugadas - total.ganadas === 1 ? 'derrota' : 'derrotas'} ({total.jugadas}{' '}
                {total.jugadas === 1 ? 'partida' : 'partidas'})
              </p>
            </div>

            <div className="carta grid content-start gap-2">
              <h2 className="text-2xl">Rendimiento en {mapa.nombre}</h2>
              {jugadores.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm tabular-nums">
                    <thead>
                      <tr className="text-right text-xs text-gris">
                        <th className="py-1 pr-2 text-left font-medium">Jugador</th>
                        <th className="px-1.5 font-medium">Part.</th>
                        <th className="px-1.5 font-medium">K/D/A</th>
                        <th className="px-1.5 font-medium">K/D</th>
                        {hayAvanzadas && <th className="px-1.5 font-medium">ACS</th>}
                        {hayAvanzadas && <th className="pl-1.5 font-medium">% HS</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {jugadores.map((j) => (
                        <tr key={j.perfil.id} className="border-t border-linea/60 text-right">
                          <th scope="row" className="max-w-[9rem] truncate py-1.5 pr-2 text-left font-semibold">
                            <Link to={`/equipo/${j.perfil.id}`} className="hover:underline">{j.perfil.nombre}</Link>
                          </th>
                          <td className="px-1.5">{j.partidas}</td>
                          <td className="px-1.5 whitespace-nowrap">{j.k}/{j.d}/{j.a}</td>
                          <td className={`px-1.5 font-semibold ${j.kd >= 1 ? 'text-verde' : ''}`}>{num(j.kd, 2)}</td>
                          {hayAvanzadas && <td className="px-1.5 text-gris">{j.acs != null ? num(j.acs, 0) : '–'}</td>}
                          {hayAvanzadas && <td className="pl-1.5 text-gris">{j.hs != null ? `${num(j.hs, 0)}%` : '–'}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gris">Sin estadísticas individuales registradas en estas partidas.</p>
              )}
            </div>
          </div>

          <ul className="divide-y divide-linea">
            {visibles.map((p) => {
              const stats = [...(statsPorPartida.get(p.id) ?? [])].sort((a, b) => b.k - a.k)
              const grupo = etiquetaGrupo(p, stats.length)
              const tieneCompleto = Boolean(p.resumen?.jugadores?.length)
              const ver = abierta === p.id
              return (
                <li key={p.id} className="py-3">
                  <button
                    type="button"
                    className="flex w-full items-center gap-4 text-left"
                    aria-expanded={ver}
                    onClick={() => setAbierta(ver ? null : p.id)}
                  >
                    <Marcador p={p} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate font-semibold">{p.rival}</b>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-gris">
                        <span>{[p.tipo, fechaCorta(p.fecha)].filter(Boolean).join(', ')}</span>
                        {grupo && <span className="ficha py-0! text-[11px]">{grupo}</span>}
                        {tieneCompleto && <span className="ficha py-0! text-[11px] text-verde">5v5</span>}
                        {p.fallos_scrim?.map((f) => <span key={f} className="ficha py-0! text-[11px] text-ambar">{f}</span>)}
                      </span>
                    </span>
                    <ChevronDown size={18} className={`shrink-0 text-gris transition-transform ${ver ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  {ver && (
                    <div className="mt-3 grid gap-3 border-l-2 border-linea pl-4">
                      {p.notas && <p className="whitespace-pre-wrap">{p.notas}</p>}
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
                            <thead>
                              <tr className="text-right text-gris">
                                <th className="pr-2 text-left font-medium">Jugador</th>
                                <th className="pr-2 text-left font-medium">Agente</th>
                                <th className="px-1 font-medium">K</th>
                                <th className="px-1 font-medium">D</th>
                                <th className="pl-1 font-medium">A</th>
                              </tr>
                            </thead>
                            <tbody>
                              {stats.map((s) => (
                                <tr key={s.id} className="text-right">
                                  <td className="max-w-[10rem] truncate py-1 pr-2 text-left font-semibold">
                                    {db.perfiles.find((x) => x.id === s.perfil_id)?.nombre}
                                  </td>
                                  <td className="pr-2 text-left whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5">
                                      <FotoAgente nombre={s.agente} tamano="xs" />
                                      {s.agente ?? '–'}
                                    </span>
                                  </td>
                                  <td className="px-1">{s.k}</td>
                                  <td className="px-1">{s.d}</td>
                                  <td className="pl-1">{s.a}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-gris">Sin K/D/A apuntado.</p>
                      )}
                      {(p.tipo === 'Scrim' || p.tipo === 'Torneo') && <RepasoScrim partida={p} />}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      {importando && <ModalImportarPartidas cerrar={() => setImportando(false)} />}
    </div>
  )
}
