import { useMemo, useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { estadisticas } from '../lib/calculos'
import { clasificarPartida } from '../lib/importarPartidas'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { num } from '../lib/util'
import type { Mapa, Stat } from '../types'
import { FilaPartida } from './FilaPartida'
import { ModalImportarPartidas } from './ImportarPartidas'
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

          <ul className="grid gap-2.5">
            {visibles.map((p) => {
              const stats = [...(statsPorPartida.get(p.id) ?? [])].sort((a, b) => b.k - a.k)
              return (
                <FilaPartida
                  key={p.id}
                  partida={p}
                  stats={stats}
                  abierta={abierta === p.id}
                  alAlternar={() => setAbierta(abierta === p.id ? null : p.id)}
                />
              )
            })}
          </ul>
        </>
      )}

      {importando && <ModalImportarPartidas cerrar={() => setImportando(false)} />}
    </div>
  )
}
