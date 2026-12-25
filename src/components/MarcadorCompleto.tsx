import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { mapaPerfilesPorRiot, normalizarRiotId } from '../lib/importarPartidas'
import { statsMarcadorVlr } from '../lib/statsVlr'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import type { JugadorImportable } from '../types'
import { TRICODE_EQUIPO } from './Logo'
import { FotoAgente } from './MediaValorant'

function formatoDiff(n: number) {
  if (n > 0) return { texto: `+${n}`, clase: 'text-verde font-semibold' }
  if (n < 0) return { texto: String(n), clase: 'text-derrota font-semibold' }
  return { texto: '0', clase: 'text-gris' }
}

function TablaBando({
  titulo,
  jugadores,
  rondas,
  colorBorde,
  porRiot,
  porId,
}: {
  titulo: string
  jugadores: JugadorImportable[]
  rondas: number
  colorBorde: string
  porRiot: ReturnType<typeof mapaPerfilesPorRiot>
  porId: Map<string, { id: string; nombre: string; riot_id: string }>
}) {
  const filas = jugadores
    .map((j) => ({ j, vlr: statsMarcadorVlr(j, rondas) }))
    .sort((a, b) => b.vlr.rating - a.vlr.rating || (b.j.acs ?? 0) - (a.j.acs ?? 0))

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
              <th className="px-1.5 font-medium" title="Rating estilo VLR.gg">R</th>
              <th className="px-1.5 font-medium" title="Average Combat Score">ACS</th>
              <th className="px-1.5 font-medium whitespace-nowrap">K / D / A</th>
              <th className="px-1.5 font-medium" title="Diferencial Bajas - Muertes">+/−</th>
              <th className="px-1.5 font-medium" title="% de rondas con Kill, Assist, Survive o Traded">KAST</th>
              <th className="px-1.5 font-medium" title="Daño medio por ronda">ADR</th>
              <th className="px-1.5 font-medium">HS%</th>
              <th className="px-1.5 font-medium" title="First Kills">FK</th>
              <th className="px-1.5 font-medium" title="First Deaths">FD</th>
              <th className="py-1.5 pr-3 pl-1.5 font-medium" title="Diferencial FK - FD">+/−</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea/30">
            {filas.map(({ j, vlr }, idx) => {
              const claveRiot = normalizarRiotId(j.riot_id)
              const perfil = (j.perfil_id ? porId.get(j.perfil_id) : undefined) ?? porRiot.get(claveRiot)
              const esSmurf = Boolean(perfil && perfil.riot_id.trim() && normalizarRiotId(perfil.riot_id) !== claveRiot)
              const nombreRiot = j.riot_id.split('#')[0] || j.riot_id
              const diffKd = formatoDiff(vlr.kdDiff)
              const diffFk = vlr.fkDiff !== null ? formatoDiff(vlr.fkDiff) : null
              const claseR = vlr.rating >= 1.15 ? 'text-verde font-semibold' : vlr.rating < 0.85 ? 'text-derrota' : 'text-hueso font-semibold'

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
                          <span className="block max-w-[9.5rem] truncate text-gris" title={j.riot_id}>
                            {nombreRiot}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className={`px-1.5 text-right ${claseR}`}>{num(vlr.rating, 2)}</td>
                  <td className="px-1.5 text-right font-semibold text-hueso">{j.acs ?? '–'}</td>
                  <td className="px-1.5 text-right whitespace-nowrap">
                    {j.k} / {j.d} / {j.a}
                  </td>
                  <td className={`px-1.5 text-right ${diffKd.clase}`}>{diffKd.texto}</td>
                  <td className="px-1.5 text-right text-gris">{j.kast != null ? `${num(j.kast, 0)}%` : '–'}</td>
                  <td className="px-1.5 text-right text-gris">{j.adr ?? '–'}</td>
                  <td className="px-1.5 text-right text-gris">{j.hs_pct != null ? `${num(j.hs_pct, 0)}%` : '–'}</td>
                  <td className="px-1.5 text-right text-hueso">{j.fk}</td>
                  <td className="px-1.5 text-right text-gris">{j.fd != null ? j.fd : '–'}</td>
                  <td className={`py-1.5 pr-3 pl-1.5 text-right ${diffFk ? diffFk.clase : 'text-gris'}`}>
                    {diffFk ? diffFk.texto : '–'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Marcador completo 5 vs 5 estilo VLR.gg, destacando automáticamente a los miembros del equipo. */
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
  const totalRondas = Math.max(1, rondas ?? favor + contra)

  return (
    <div className="grid gap-3">
      {nuestros.length > 0 && (
        <TablaBando
          titulo={`Nuestro equipo (${favor} rondas)`}
          jugadores={nuestros}
          rondas={totalRondas}
          colorBorde={favor >= contra ? 'border-l-verde' : 'border-l-derrota'}
          porRiot={porRiot}
          porId={porId}
        />
      )}
      {rivales.length > 0 && (
        <TablaBando
          titulo={`Rival (${contra} rondas · ${totalRondas} totales)`}
          jugadores={rivales}
          rondas={totalRondas}
          colorBorde="border-l-linea"
          porRiot={porRiot}
          porId={porId}
        />
      )}
    </div>
  )
}
