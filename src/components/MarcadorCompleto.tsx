import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { mapaPerfilesPorRiot, normalizarRiotId } from '../lib/importarPartidas'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import type { JugadorImportable } from '../types'
import { TRICODE_EQUIPO } from './Logo'
import { FotoAgente } from './MediaValorant'

function TablaBando({
  titulo,
  jugadores,
  colorBorde,
  porRiot,
  porId,
}: {
  titulo: string
  jugadores: JugadorImportable[]
  colorBorde: string
  porRiot: ReturnType<typeof mapaPerfilesPorRiot>
  porId: Map<string, { id: string; nombre: string; riot_id: string }>
}) {
  const ordenados = [...jugadores].sort((a, b) => (b.acs ?? 0) - (a.acs ?? 0) || b.k - a.k)

  return (
    <div className={`border border-linea/50 border-l-2 bg-fondo/70 ${colorBorde}`}>
      <p className="border-b border-linea/50 px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-gris uppercase">
        {titulo}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs tabular-nums">
          <thead>
            <tr className="border-b border-linea/40 text-right text-[11px] text-gris">
              <th className="py-1.5 pr-2 pl-3 text-left font-medium">Jugador</th>
              <th className="px-2 font-medium">ACS</th>
              <th className="px-2 font-medium whitespace-nowrap">K / D / A</th>
              <th className="px-2 font-medium">K/D</th>
              <th className="px-2 font-medium">% HS</th>
              <th className="px-2 font-medium">ADR</th>
              <th className="py-1.5 pr-3 pl-2 font-medium">FK</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea/30">
            {ordenados.map((j, idx) => {
              const claveRiot = normalizarRiotId(j.riot_id)
              const perfil = (j.perfil_id ? porId.get(j.perfil_id) : undefined) ?? porRiot.get(claveRiot)
              const esSmurf = Boolean(perfil && perfil.riot_id.trim() && normalizarRiotId(perfil.riot_id) !== claveRiot)
              const kd = j.k / Math.max(j.d, 1)
              const nombreRiot = j.riot_id.split('#')[0] || j.riot_id
              return (
                <tr key={`${j.riot_id}-${idx}`} className={perfil ? 'bg-alza/45' : ''}>
                  <td className="py-1.5 pr-2 pl-3 text-left">
                    <div className="flex items-center gap-2">
                      <FotoAgente nombre={j.agente} tamano="xs" />
                      <div className="min-w-0">
                        {perfil ? (
                          <span className="inline-flex items-center gap-1.5" title={esSmurf ? `Smurf: ${j.riot_id}` : j.riot_id}>
                            <Link to={`/equipo/${perfil.id}`} className="truncate font-semibold text-hueso hover:underline">
                              {perfil.nombre}
                            </Link>
                            <span className="bg-rojo/20 px-1 py-0.2 text-[9px] font-bold tracking-wider text-rojo">
                              {TRICODE_EQUIPO}
                            </span>
                            {esSmurf && (
                              <span className="text-[10px] font-medium text-ambar">smurf</span>
                            )}
                          </span>
                        ) : (
                          <span className="block max-w-[11rem] truncate text-gris" title={j.riot_id}>
                            {nombreRiot}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-2 text-right font-semibold text-hueso">{j.acs ?? '–'}</td>
                  <td className="px-2 text-right whitespace-nowrap">
                    {j.k}/{j.d}/{j.a}
                  </td>
                  <td className={`px-2 text-right font-semibold ${kd >= 1 ? 'text-verde' : 'text-gris'}`}>
                    {num(kd, 2)}
                  </td>
                  <td className="px-2 text-right text-gris">{j.hs_pct != null ? `${num(j.hs_pct, 0)}%` : '–'}</td>
                  <td className="px-2 text-right text-gris">{j.adr ?? '–'}</td>
                  <td className="py-1.5 pr-3 pl-2 text-right text-gris">{j.fk}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Marcador completo 5 vs 5 de una partida importada, destacando automáticamente a los miembros del equipo. */
export function MarcadorCompleto({
  jugadores,
  favor,
  contra,
  rondas,
}: {
  jugadores: JugadorImportable[]
  favor: number
  contra: number
  rondas?: number
}) {
  const { db } = useStore()
  const porRiot = useMemo(() => mapaPerfilesPorRiot(db.perfiles), [db.perfiles])
  const porId = useMemo(() => new Map(db.perfiles.map((p) => [p.id, p])), [db.perfiles])
  const nuestros = jugadores.filter((j) => j.mismo_equipo)
  const rivales = jugadores.filter((j) => !j.mismo_equipo)

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 xl:grid-cols-2">
        {nuestros.length > 0 && (
          <TablaBando
            titulo={`Nuestro equipo (${favor} rondas)`}
            jugadores={nuestros}
            colorBorde={favor >= contra ? 'border-l-verde' : 'border-l-rojo'}
            porRiot={porRiot}
            porId={porId}
          />
        )}
        {rivales.length > 0 && (
          <TablaBando
            titulo={`Rival (${contra} rondas${rondas ? ` · ${rondas} totales` : ''})`}
            jugadores={rivales}
            colorBorde="border-l-linea"
            porRiot={porRiot}
            porId={porId}
          />
        )}
      </div>
    </div>
  )
}
