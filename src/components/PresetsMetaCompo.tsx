import { useState } from 'react'
import { ChevronDown, Sparkles, Star } from 'lucide-react'
import { COMPOS_META, META_ACTUALIZADO, META_PARTIDAS_ANALIZADAS, type PresetCompoMeta } from '../data/composMeta'
import { encajeMainPool, ordenarAgentesPorRol } from '../lib/composMeta'
import { useStore } from '../lib/store'
import type { Mapa } from '../types'
import { FotoAgente } from './MediaValorant'

/**
 * Selector de composiciones meta de VLR.gg para el mapa actual.
 * Al pulsar una compo rellena los 5 agentes para asignar jugadores en un segundo.
 */
export function PresetsMetaCompo({
  mapa,
  inicialAbierto,
  alElegir,
}: {
  mapa: Mapa
  inicialAbierto: boolean
  alElegir: (preset: PresetCompoMeta) => void
}) {
  const { db } = useStore()
  const [abierto, setAbierto] = useState(inicialAbierto)
  const presets = COMPOS_META[mapa.nombre] ?? []
  if (!presets.length) return null

  return (
    <section className="grid gap-3 border-l-4 border-ambar bg-fondo p-3.5">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="flex flex-wrap items-center justify-between gap-2 text-left"
      >
        <span className="inline-flex items-center gap-2 font-titulo text-2xl leading-none font-semibold">
          <Sparkles size={16} className="text-ambar" aria-hidden />
          Presets Meta · {mapa.nombre}
        </span>
        <span className="inline-flex items-center gap-2 text-xs text-gris">
          {META_PARTIDAS_ANALIZADAS > 0
            ? `VLR.gg (${META_PARTIDAS_ANALIZADAS} partidas · ${META_ACTUALIZADO})`
            : `Referencia VCT · ${META_ACTUALIZADO}`}
          <ChevronDown size={15} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden />
        </span>
      </button>

      {abierto && (
        <div className="grid gap-2 sm:grid-cols-2">
          {presets.map((preset) => {
            const ordenados = ordenarAgentesPorRol(preset.agentes, db.agentes)
            const encaje = encajeMainPool(ordenados, db.agentes, db.perfiles)
            return (
              <button
                key={ordenados.join('-')}
                type="button"
                onClick={() => alElegir({ ...preset, agentes: ordenados })}
                className="grid gap-2 border border-linea/70 bg-carta p-2.5 text-left transition-colors hover:border-ambar hover:bg-alza"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <span className="font-semibold text-hueso">
                    {preset.uso !== null ? `${preset.uso} % uso` : preset.fuente}
                    {preset.winrate !== null && (
                      <span className="ml-1.5 font-normal text-gris">· {preset.winrate} % WR</span>
                    )}
                  </span>
                  <span className={`inline-flex items-center gap-1 ${encaje >= 4 ? 'text-verde' : 'text-gris'}`}>
                    <Star size={11} aria-hidden />
                    {encaje}/5 Main Pool
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {ordenados.map((ag) => (
                    <div key={ag} className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
                      <FotoAgente nombre={ag} tamano="sm" />
                      <span className="w-full truncate text-center text-[10px] text-gris">{ag}</span>
                    </div>
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
