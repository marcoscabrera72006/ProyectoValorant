import { useMemo } from 'react'
import { Activity, Sparkles, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react'
import { analizarPartidasCoach } from '../lib/analiticaEquipo'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import type { Partida } from '../types'
import { FotoAgente } from './MediaValorant'

/** Bloque de analítica táctica automática: lectura de forma, cierre bajo presión y winrate por agente. */
export function PanelAnalitica({ partidas }: { partidas: Partida[] }) {
  const { db } = useStore()
  const { agentes, apretadas, holgadas, tendencia, tilt, hallazgos } = useMemo(
    () => analizarPartidasCoach(db, partidas),
    [db, partidas],
  )

  if (!partidas.length) return null

  return (
    <section className="mb-8 grid gap-4">
      <div className="flex items-center gap-2">
        <Activity size={17} className="text-rojo" aria-hidden />
        <h2 className="text-2xl">Lectura táctica</h2>
      </div>

      {/* Hallazgos automáticos */}
      {hallazgos.length > 0 && (
        <div className="grid gap-2.5 md:grid-cols-2">
          {hallazgos.map((h, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 border border-linea/50 border-l-4 bg-carta p-3.5 text-sm ${
                h.tipo === 'positivo' ? 'border-l-verde' : h.tipo === 'aviso' ? 'border-l-ambar' : 'border-l-linea'
              }`}
            >
              {h.tipo === 'positivo' ? (
                <Sparkles size={16} className="mt-0.5 shrink-0 text-verde" aria-hidden />
              ) : (
                <TriangleAlert size={16} className="mt-0.5 shrink-0 text-ambar" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-hueso">{h.titulo}</p>
                <p className="mt-0.5 text-xs text-gris">{h.detalle}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.3fr]">
        {/* Cierre bajo presión y tendencia */}
        <div className="carta grid content-start gap-3">
          <h3 className="text-xl uppercase">Cierre y tendencia</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="border border-linea/50 bg-fondo p-3">
              <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Finales apretados</p>
              <p className={`mt-1 font-titulo text-4xl leading-none font-bold tabular-nums ${apretadas.jugadas ? (apretadas.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}`}>
                {apretadas.jugadas ? `${num(apretadas.winrate, 0)}%` : '–'}
              </p>
              <p className="mt-1 text-xs text-gris tabular-nums">
                {apretadas.jugadas ? `${apretadas.ganadas}V / ${apretadas.jugadas - apretadas.ganadas}D (≤3 rdas o OT)` : 'Sin finales apretados'}
              </p>
            </div>
            <div className="border border-linea/50 bg-fondo p-3">
              <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Partidos holgados</p>
              <p className={`mt-1 font-titulo text-4xl leading-none font-bold tabular-nums ${holgadas.jugadas ? (holgadas.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}`}>
                {holgadas.jugadas ? `${num(holgadas.winrate, 0)}%` : '–'}
              </p>
              <p className="mt-1 text-xs text-gris tabular-nums">
                {holgadas.jugadas ? `${holgadas.ganadas}V / ${holgadas.jugadas - holgadas.ganadas}D (≥5 rdas)` : 'Sin partidos holgados'}
              </p>
            </div>
          </div>

          {tendencia && (
            <div className="flex items-center justify-between gap-2 border border-linea/50 bg-fondo px-3 py-2 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-gris">
                {tendencia.delta >= 0 ? (
                  <TrendingUp size={14} className="text-verde" aria-hidden />
                ) : (
                  <TrendingDown size={14} className="text-rojo" aria-hidden />
                )}
                Últimas 5 vs anteriores
              </span>
              <span className={tendencia.delta >= 0 ? 'font-semibold text-verde' : 'font-semibold text-rojo'}>
                {num(tendencia.recientes, 0)}% ({tendencia.delta >= 0 ? '+' : ''}{tendencia.delta} pts)
              </span>
            </div>
          )}

          {tilt.haySesionesMultiples && (
            <div className="grid gap-2 border-t border-linea/50 pt-3">
              <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Fatiga y tilt por sesión del día</p>
              <div className="grid grid-cols-3 gap-1.5 text-xs tabular-nums">
                {tilt.bloques.map((b) => (
                  <div key={b.etiqueta} className="border border-linea/45 bg-fondo p-2">
                    <p className="truncate text-[10px] text-gris">{b.etiqueta}</p>
                    <p className={`mt-0.5 font-titulo text-2xl leading-none font-bold ${b.jugadas ? (b.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}`}>
                      {b.jugadas ? `${num(b.winrate, 0)}%` : '–'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-gris">{b.jugadas ? `${b.ganadas}V/${b.jugadas - b.ganadas}D` : '–'}</p>
                  </div>
                ))}
              </div>
              {(tilt.trasVictoria.jugadas > 0 || tilt.trasDerrota.jugadas > 0) && (
                <div className="grid grid-cols-2 gap-1.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between border border-linea/45 bg-fondo px-2.5 py-1.5">
                    <span className="text-gris">Tras ganar</span>
                    <b className={tilt.trasVictoria.jugadas ? (tilt.trasVictoria.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}>
                      {tilt.trasVictoria.jugadas ? `${num(tilt.trasVictoria.winrate, 0)}% (${tilt.trasVictoria.ganadas}/${tilt.trasVictoria.jugadas})` : '–'}
                    </b>
                  </div>
                  <div className="flex items-center justify-between border border-linea/45 bg-fondo px-2.5 py-1.5">
                    <span className="text-gris">Tras perder</span>
                    <b className={tilt.trasDerrota.jugadas ? (tilt.trasDerrota.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}>
                      {tilt.trasDerrota.jugadas ? `${num(tilt.trasDerrota.winrate, 0)}% (${tilt.trasDerrota.ganadas}/${tilt.trasDerrota.jugadas})` : '–'}
                    </b>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Winrate por agente */}
        <div className="carta grid content-start gap-3">
          <h3 className="text-xl uppercase">Rendimiento por agente</h3>
          {agentes.length > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {agentes.slice(0, 8).map((a) => (
                <li key={a.agente} className="flex items-center gap-2.5 border border-linea/45 bg-fondo p-2 text-xs tabular-nums">
                  <FotoAgente nombre={a.agente} tamano="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <b className="truncate text-sm font-semibold text-hueso">{a.agente}</b>
                      <span className={a.winrate >= 50 ? 'font-semibold text-verde' : 'font-semibold text-rojo'}>
                        {num(a.winrate, 0)}%
                      </span>
                    </div>
                    <div className="mt-1 h-1 bg-carta">
                      <div className={a.winrate >= 50 ? 'h-full bg-verde' : 'h-full bg-rojo'} style={{ width: `${a.winrate}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-gris">
                      {a.ganadas}V/{a.partidas - a.ganadas}D · {num(a.kd, 2)} K/D
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gris">Apunta agentes en las partidas (o impórtalas de Valorant) para ver qué picks os funcionan mejor.</p>
          )}
        </div>
      </div>
    </section>
  )
}
