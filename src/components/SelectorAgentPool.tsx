import { useState } from 'react'
import { X } from 'lucide-react'
import { ROLES } from '../data/juego'
import { MAPA_TIERS, TIERS_AGENTE } from '../lib/agentPool'
import { useStore } from '../lib/store'
import type { TierAgente } from '../types'
import { FotoAgente } from './MediaValorant'
import { Rolito } from './ui'

/**
 * Selector visual de Agent Pool por 3 niveles de dominio:
 * eliges el tier activo (Dominado / Sólido / Aprendiendo) y tocas agentes para asignarlos
 * o moverlos de tier en un clic.
 */
export function SelectorAgentPool({
  tiers,
  cambiar,
}: {
  tiers: Record<string, TierAgente>
  cambiar: (nuevo: Record<string, TierAgente>) => void
}) {
  const { db } = useStore()
  const [pincel, setPincel] = useState<TierAgente>('dominado')
  const total = Object.keys(tiers).length

  const tocar = (nombre: string) => {
    const siguiente = { ...tiers }
    if (siguiente[nombre] === pincel) delete siguiente[nombre]
    else siguiente[nombre] = pincel
    cambiar(siguiente)
  }

  const quitar = (nombre: string) => {
    const siguiente = { ...tiers }
    delete siguiente[nombre]
    cambiar(siguiente)
  }

  return (
    <fieldset className="grid gap-3.5">
      <legend className="mb-1 text-sm font-medium">
        Agent Pool <span className="font-normal text-gris">({total} elegidos)</span>
      </legend>

      {/* Selector de tier activo (pincel) */}
      <div className="grid gap-1.5 bg-fondo p-3">
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Nivel de dominio a asignar">
          {TIERS_AGENTE.map((t) => {
            const activo = pincel === t.id
            const n = Object.values(tiers).filter((x) => x === t.id).length
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => setPincel(t.id)}
                className={`flex min-h-9 items-center justify-center gap-1.5 border px-2 text-xs font-semibold transition-colors ${
                  activo
                    ? `${t.fondoActivo} border-transparent`
                    : 'border-linea/60 bg-carta text-gris hover:text-hueso'
                }`}
              >
                <span>{t.nombre}</span>
                <span className={activo ? 'opacity-80' : 'text-gris/75'}>({n})</span>
              </button>
            )
          })}
        </div>
        <p className="text-xs text-gris">
          Toca un agente para ponerlo en <b className={MAPA_TIERS[pincel].texto}>{MAPA_TIERS[pincel].nombre}</b> (o vuelve a tocarlo para quitarlo).
        </p>
      </div>

      {/* Vista rápida por los 3 tiers */}
      {total > 0 && (
        <div className="grid gap-2 border border-linea/50 bg-fondo/60 p-3">
          {TIERS_AGENTE.map((t) => {
            const delTier = Object.entries(tiers)
              .filter(([, tier]) => tier === t.id)
              .map(([ag]) => ag)
              .sort((a, b) => a.localeCompare(b))
            if (!delTier.length) return null
            return (
              <div key={t.id} className="grid gap-1">
                <span className={`text-[11px] font-semibold tracking-wider uppercase ${t.texto}`}>{t.plural}</span>
                <div className="flex flex-wrap gap-1.5">
                  {delTier.map((ag) => (
                    <span key={ag} className={`ficha border-l-2 pl-1 text-xs ${t.borde}`}>
                      <FotoAgente nombre={ag} tamano="xs" />
                      {ag}
                      <button
                        type="button"
                        onClick={() => quitar(ag)}
                        aria-label={`Quitar a ${ag}`}
                        className="ml-0.5 text-gris hover:text-rojo"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Rejilla de agentes por rol */}
      {ROLES.map((r) => (
        <div key={r} className="grid gap-1.5">
          <span className="text-sm text-gris"><Rolito rol={r} /></span>
          <div className="flex flex-wrap gap-1.5">
            {db.agentes.filter((a) => a.rol === r).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((a) => {
              const tier = tiers[a.nombre]
              const def = tier ? MAPA_TIERS[tier] : null
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={Boolean(tier)}
                  onClick={() => tocar(a.nombre)}
                  title={def ? `${a.nombre} · ${def.nombre}` : `Añadir a ${a.nombre} como ${MAPA_TIERS[pincel].nombre}`}
                  className={`inline-flex min-h-9 items-center gap-2 border-l-2 pr-2.5 pl-1.5 text-sm transition-colors ${
                    def
                      ? `${def.fondoActivo} border-transparent`
                      : 'border-transparent bg-alza text-hueso hover:bg-linea'
                  }`}
                >
                  <FotoAgente nombre={a.nombre} tamano="xs" />
                  <span>{a.nombre}</span>
                  {def && (
                    <span className="text-[10px] font-bold tracking-wider uppercase opacity-75">
                      {def.corto}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </fieldset>
  )
}
