import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { calcularTablaVlr, type FilaVlrJugador } from '../lib/statsVlr'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import type { Partida } from '../types'
import { FotoAgente } from './MediaValorant'
import { Avatar } from './ui'

type ColumnaOrden =
  | 'rating'
  | 'mapas'
  | 'acs'
  | 'kd'
  | 'kast'
  | 'adr'
  | 'kpr'
  | 'apr'
  | 'fkFd'
  | 'hs'
  | 'kMax'
  | 'k'
  | 'd'
  | 'a'

function valorOrden(f: FilaVlrJugador, col: ColumnaOrden): number {
  switch (col) {
    case 'rating': return f.rating
    case 'mapas': return f.mapas
    case 'acs': return f.acs ?? -1
    case 'kd': return f.kd
    case 'kast': return f.kast ?? -1
    case 'adr': return f.adr ?? -1
    case 'kpr': return f.kpr
    case 'apr': return f.apr
    case 'fkFd': return f.fkFdRatio ?? -1
    case 'hs': return f.hs ?? -1
    case 'kMax': return f.kMax
    case 'k': return f.k
    case 'd': return f.d
    case 'a': return f.a
  }
}

/** Tinte sutil de celda estilo VLR.gg adaptado al modo oscuro de EL MELO (solo tokens semánticos). */
function tonoCelda(valor: number | null, alto: number, bajo: number): string {
  if (valor === null) return 'text-gris'
  if (valor >= alto) return 'bg-verde/12 text-verde font-semibold'
  if (valor <= bajo) return 'bg-derrota/12 text-derrota'
  return 'bg-alza/35 text-hueso'
}

/**
 * Tabla agregada de rendimiento por jugador inspirada en VLR.gg:
 * Agentes con % de uso, Mapas, R (Rating), ACS, K:D, KAST, ADR, KPR, APR, FK:FD, HS%, KMAX, K, D, A.
 */
export function TablaStatsVlr({
  partidas,
  jugadorSolo,
}: {
  partidas: Partida[]
  jugadorSolo?: string | 'todos'
}) {
  const { db } = useStore()
  const [orden, setOrden] = useState<ColumnaOrden>('rating')
  const [asc, setAsc] = useState(false)

  const filas = useMemo(() => {
    const base = calcularTablaVlr(db, partidas)
    const filtradas = jugadorSolo && jugadorSolo !== 'todos'
      ? base.filter((f) => f.perfil.id === jugadorSolo)
      : base
    return [...filtradas].sort((a, b) => {
      const va = valorOrden(a, orden)
      const vb = valorOrden(b, orden)
      return (asc ? va - vb : vb - va) || b.rating - a.rating
    })
  }, [db, partidas, jugadorSolo, orden, asc])

  const pulsarColumna = (col: ColumnaOrden) => {
    if (orden === col) setAsc((x) => !x)
    else {
      setOrden(col)
      setAsc(false)
    }
  }

  const th = (col: ColumnaOrden, etiqueta: string, titulo: string) => {
    const activo = orden === col
    return (
      <th key={col} className="px-2 py-2 text-center font-semibold whitespace-nowrap">
        <button
          type="button"
          title={titulo}
          onClick={() => pulsarColumna(col)}
          className={`inline-flex items-center gap-0.5 text-[11px] tracking-wider uppercase transition-colors ${
            activo ? 'text-rojo' : 'text-gris hover:text-hueso'
          }`}
        >
          {etiqueta}
          {activo && (asc ? <ChevronUp size={11} aria-hidden /> : <ChevronDown size={11} aria-hidden />)}
        </button>
      </th>
    )
  }

  if (!filas.length) {
    return (
      <p className="border border-dashed border-linea/70 p-4 text-sm text-gris">
        Apunta el K/D/A o importa partidas de Valorant y aquí saldrá la tabla completa estilo VLR.gg.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto border border-linea/60 bg-carta">
      <table className="w-full border-collapse text-xs tabular-nums">
        <thead>
          <tr className="border-b border-linea bg-fondo/80 text-[11px] tracking-wider text-gris uppercase">
            <th className="py-2 pr-3 pl-3 text-left font-semibold">Jugador</th>
            <th className="px-2 py-2 text-left font-semibold whitespace-nowrap">Agentes</th>
            {th('mapas', 'Mapas', 'Mapas jugados')}
            {th('rating', 'R', 'Rating estilo VLR.gg (media ~1.00)')}
            {th('acs', 'ACS', 'Puntuación media de combate')}
            {th('kd', 'K:D', 'Ratio Bajas / Muertes')}
            {th('kast', 'KAST', '% de rondas con Kill, Assist, Survive o Traded')}
            {th('adr', 'ADR', 'Daño medio por ronda')}
            {th('kpr', 'KPR', 'Bajas por ronda')}
            {th('apr', 'APR', 'Asistencias por ronda')}
            {th('fkFd', 'FK:FD', 'Ratio de Primeras Bajas entre Primeras Muertes')}
            {th('hs', 'HS%', 'Porcentaje de Headshot')}
            {th('kMax', 'KMAX', 'Máximo de bajas en un solo mapa')}
            {th('k', 'K', 'Bajas totales')}
            {th('d', 'D', 'Muertes totales')}
            {th('a', 'A', 'Asistencias totales')}
          </tr>
        </thead>
        <tbody className="divide-y divide-linea/45">
          {filas.map((f) => (
            <tr key={f.perfil.id} className="transition-colors hover:bg-alza/35">
              <th scope="row" className="py-2 pr-3 pl-3 text-left font-normal whitespace-nowrap">
                <Link to={`/equipo/${f.perfil.id}`} className="inline-flex items-center gap-2 hover:underline">
                  <Avatar perfil={f.perfil} />
                  <span className="min-w-0">
                    <span className="block max-w-[9rem] truncate font-semibold text-hueso">{f.perfil.nombre}</span>
                    <span className="block text-[10px] text-gris">{f.perfil.rol_principal}</span>
                  </span>
                </Link>
              </th>

              <td className="px-2 py-1.5 whitespace-nowrap">
                {f.agentesTop.length > 0 ? (
                  <div className="flex items-center gap-1.5">
                    {f.agentesTop.map((ag) => (
                      <div key={ag.agente} className="flex flex-col items-center" title={`${ag.agente} (${ag.mapas} ${ag.mapas === 1 ? 'mapa' : 'mapas'} · ${ag.pct}%)`}>
                        <span className="text-[9px] leading-none text-gris">{ag.pct}%</span>
                        <FotoAgente nombre={ag.agente} tamano="xs" className="mt-0.5" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-gris">–</span>
                )}
              </td>

              <td className="px-2 py-2 text-center text-hueso">{f.mapas}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.rating, 1.15, 0.88)}`}>{num(f.rating, 2)}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.acs, 230, 175)}`}>{f.acs != null ? num(f.acs, 0) : '–'}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.kd, 1.15, 0.9)}`}>{num(f.kd, 2)}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.kast, 74, 62)}`}>{f.kast != null ? `${num(f.kast, 0)}%` : '–'}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.adr, 150, 118)}`}>{f.adr != null ? num(f.adr, 1) : '–'}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.kpr, 0.82, 0.6)}`}>{num(f.kpr, 2)}</td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.apr, 0.35, 0.15)}`}>{num(f.apr, 2)}</td>
              <td
                className={`px-2 py-2 text-center ${tonoCelda(f.fkFdRatio, 1.25, 0.8)}`}
                title={f.fk != null && f.fd != null ? `${f.fk} FK / ${f.fd} FD (${f.fkDiff! >= 0 ? '+' : ''}${f.fkDiff})` : 'Importa partidas nuevas para registrar FD'}
              >
                {f.fkFdRatio != null ? num(f.fkFdRatio, 2) : f.fk != null ? `${f.fk}:–` : '–'}
              </td>
              <td className={`px-2 py-2 text-center ${tonoCelda(f.hs, 28, 17)}`}>{f.hs != null ? `${num(f.hs, 0)}%` : '–'}</td>
              <td className="px-2 py-2 text-center font-semibold text-ambar">{f.kMax}</td>
              <td className="px-2 py-2 text-center text-hueso/90">{f.k}</td>
              <td className="px-2 py-2 text-center text-gris">{f.d}</td>
              <td className="px-2 py-2 text-center text-gris">{f.a}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
