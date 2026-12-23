import { useState } from 'react'
import { ChevronDown, ExternalLink, Plus, Star } from 'lucide-react'
import {
  COMPOS_META,
  META_ACTUALIZADO,
  META_TORNEOS,
  PICKRATES_META,
  type PresetCompoMeta,
} from '../data/composMeta'
import { encajeMainPool, ordenarAgentesPorRol } from '../lib/composMeta'
import { useStore } from '../lib/store'
import { fechaCorta } from '../lib/util'
import type { Mapa } from '../types'
import { FotoAgente } from './MediaValorant'

/**
 * Panel táctico con el meta real de VLR.gg (Tier 1/2) para un mapa concreto:
 * pickrate por agente, composiciones más jugadas con winrate y enlaces a los partidos reales.
 */
export function PanelMetaMapa({
  mapa,
  alUsarPreset,
}: {
  mapa: Mapa
  alUsarPreset: (preset: PresetCompoMeta) => void
}) {
  const { db } = useStore()
  const [abierta, setAbierta] = useState<string | null>(null)

  const compos = COMPOS_META[mapa.nombre] ?? []
  const pickrates = PICKRATES_META[mapa.nombre] ?? []
  if (!compos.length && !pickrates.length) return null

  const muestraMapa = compos[0]?.totalMapa ?? 0

  return (
    <section className="carta grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-2 border-b border-linea pb-4">
        <div>
          <h2 className="text-3xl">Meta Tier 1/2 en {mapa.nombre}</h2>
          <p className="text-sm text-gris">
            Datos reales de VLR.gg{muestraMapa ? ` (${muestraMapa} composiciones analizadas)` : ''} · Actualizado {fechaCorta(META_ACTUALIZADO)}
          </p>
        </div>
        {META_TORNEOS.length > 0 && (
          <p className="max-w-md truncate text-xs text-gris" title={META_TORNEOS.join(' · ')}>
            {META_TORNEOS.slice(0, 3).join(' · ')}{META_TORNEOS.length > 3 ? ` +${META_TORNEOS.length - 3}` : ''}
          </p>
        )}
      </header>

      {/* 1. Pickrate de agentes en este mapa */}
      {pickrates.length > 0 && (
        <div className="grid gap-3">
          <h3 className="text-2xl">Pickrate por agente</h3>
          <ol className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-5">
            {pickrates.map((pk, idx) => {
              const rol = db.agentes.find((a) => a.nombre === pk.agente)?.rol
              return (
                <li key={pk.agente} className="relative flex items-center gap-2.5 bg-fondo px-3 py-2">
                  <span
                    aria-hidden
                    className={`absolute bottom-0 left-0 h-0.5 ${idx < 3 ? 'bg-rojo' : 'bg-linea'}`}
                    style={{ width: `${Math.min(100, pk.uso)}%` }}
                  />
                  <FotoAgente nombre={pk.agente} tamano="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold leading-tight">{pk.agente}</p>
                    {rol && <p className="truncate text-[11px] text-gris">{rol}</p>}
                  </div>
                  <span className="shrink-0 pt-0.5 font-titulo text-2xl leading-none font-semibold tabular-nums">
                    {pk.uso}%
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      )}

      {/* 2. Top composiciones con winrate y partidos en VLR */}
      {compos.length > 0 && (
        <div className="grid gap-3">
          <h3 className="text-2xl">Composiciones más jugadas</h3>
          <ol className="grid gap-2">
            {compos.map((compo, idx) => {
              const ordenados = ordenarAgentesPorRol(compo.agentes, db.agentes)
              const clave = ordenados.join('-')
              const encaje = encajeMainPool(ordenados, db.agentes, db.perfiles)
              const verPartidos = abierta === clave
              const wrBueno = (compo.winrate ?? 0) >= 50

              return (
                <li
                  key={clave}
                  className={`grid gap-3 border-l-4 bg-fondo p-4 ${wrBueno ? 'border-verde' : 'border-ambar'}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {/* Puesto + 5 agentes */}
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`w-6 shrink-0 pt-0.5 text-center font-titulo text-4xl leading-none font-semibold tabular-nums ${idx === 0 ? 'text-ambar' : 'text-gris'}`}>
                        {idx + 1}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {ordenados.map((ag) => (
                          <div key={ag} className="flex w-12 flex-col items-center gap-0.5">
                            <FotoAgente nombre={ag} tamano="sm" />
                            <span className="w-full truncate text-center text-[11px] text-gris">{ag}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Números clave + acciones */}
                    <div className="flex flex-wrap items-center gap-4 tabular-nums">
                      <dl className="flex items-center gap-5 text-right">
                        <div>
                          <dt className="text-[11px] text-gris uppercase">Uso</dt>
                          <dd className="font-titulo text-2xl leading-none font-semibold">
                            {compo.uso ?? 0}% <span className="font-sans text-xs font-normal text-gris">({compo.veces}×)</span>
                          </dd>
                        </div>
                        {compo.winrate !== null && (
                          <div>
                            <dt className="text-[11px] text-gris uppercase">Winrate</dt>
                            <dd className={`font-titulo text-2xl leading-none font-semibold ${wrBueno ? 'text-verde' : 'text-ambar'}`}>
                              {compo.winrate}%
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-[11px] text-gris uppercase">Equipo</dt>
                          <dd className={`inline-flex items-center gap-1 text-xs font-semibold ${encaje >= 4 ? 'text-verde' : 'text-hueso'}`}>
                            <Star size={12} aria-hidden />{encaje}/5 pool
                          </dd>
                        </div>
                      </dl>

                      <div className="flex items-center gap-2">
                        {compo.partidos?.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setAbierta(verPartidos ? null : clave)}
                            aria-expanded={verPartidos}
                            className="btn-gris py-1.5! text-xs!"
                          >
                            Partidos ({compo.partidos.length})
                            <ChevronDown size={14} className={`transition-transform ${verPartidos ? 'rotate-180' : ''}`} aria-hidden />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => alUsarPreset({ ...compo, agentes: ordenados })}
                          className="btn-rojo py-1.5! text-xs!"
                        >
                          <Plus size={14} />Usar preset
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Desplegable con partidos reales en VLR.gg */}
                  {verPartidos && compo.partidos?.length > 0 && (
                    <ul className="divide-y divide-linea border-t border-linea pt-2 text-xs">
                      {compo.partidos.map((p, pIdx) => (
                        <li key={`${p.url}-${pIdx}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span className="font-semibold text-hueso">{p.equipo}</span>
                            <span className="text-gris">vs {p.rival}</span>
                            {p.marcador && (
                              <span className={`font-semibold tabular-nums ${p.gano ? 'text-verde' : 'text-rojo'}`}>
                                {p.marcador}
                              </span>
                            )}
                            {p.parche && <span className="ficha py-0! text-[11px]">{p.parche}</span>}
                            <span className="text-gris">
                              {[p.torneo, p.fecha ? fechaCorta(p.fecha) : ''].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 font-medium text-hueso underline underline-offset-4 hover:text-ambar"
                          >
                            VLR.gg <ExternalLink size={12} aria-hidden />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </section>
  )
}
