import { useEffect, useMemo, useState } from 'react'
import { Crown, Sparkles } from 'lucide-react'
import { CARTAS_CASINO } from '../../data/cartasCasino'
import { cargarEstadoCasino, type EstadoCasinoJugador } from '../../lib/casino'
import type { Perfil } from '../../types'
import { Avatar } from '../ui'

export function RankingCasino({
  perfiles,
  yoId,
  miEstado,
  estadosEquipo,
}: {
  perfiles: Perfil[]
  yoId: string | undefined
  miEstado: EstadoCasinoJugador
  estadosEquipo: Record<string, EstadoCasinoJugador>
}) {
  const [tickStorage, setTickStorage] = useState(0)

  useEffect(() => {
    const alStorage = () => setTickStorage((t) => t + 1)
    window.addEventListener('storage', alStorage)
    return () => window.removeEventListener('storage', alStorage)
  }, [])

  const filas = useMemo(() => {
    void tickStorage
    return perfiles
      .map((p) => {
        const est = p.id === yoId ? miEstado : estadosEquipo[p.id] ?? cargarEstadoCasino(p.id)
        let valorCartas = 0
        let cartasUnicas = 0
        let reliquias = 0
        for (const c of CARTAS_CASINO) {
          const cant = est.cartas[c.id] ?? 0
          if (cant > 0) {
            cartasUnicas += 1
            valorCartas += c.valorVenta * cant
            if (c.rareza === 'reliquia') reliquias += cant
          }
        }
        return {
          perfil: p,
          saldo: est.saldo,
          valorCartas,
          patrimonio: est.saldo + valorCartas,
          cartasUnicas,
          reliquias,
          sobres: est.sobresAbiertos,
        }
      })
      .sort((a, b) => b.patrimonio - a.patrimonio || b.reliquias - a.reliquias)
  }, [perfiles, yoId, miEstado, estadosEquipo, tickStorage])

  return (
    <div className="carta grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-titulo text-2xl font-bold text-oro-brillo">
            Ranking del Club (Patrimonio)
          </h3>
          <p className="text-xs text-gris">
            Suma de Melocoins + valor total de la colección de cada miembro de Er Melo.
          </p>
        </div>
      </div>

      <div className="grid gap-2">
        {filas.map((f, idx) => {
          const esYo = f.perfil.id === yoId
          return (
            <div
              key={f.perfil.id}
              className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 ${
                esYo ? 'border-oro/70 bg-oro/8' : 'border-linea/50 bg-fondo/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-7 place-items-center font-titulo text-xl font-bold ${
                    idx === 0 ? 'text-oro-brillo' : 'text-gris'
                  }`}
                >
                  {idx === 0 ? <Crown size={18} aria-hidden /> : `#${idx + 1}`}
                </span>
                <Avatar perfil={f.perfil} />
                <div>
                  <p className="font-semibold text-hueso">
                    {f.perfil.nombre} {esYo && <span className="text-xs text-oro">(tú)</span>}
                  </p>
                  <p className="text-xs text-gris">
                    {f.cartasUnicas}/{CARTAS_CASINO.length} cartas · {f.sobres} sobres
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {f.reliquias > 0 && (
                  <span className="inline-flex items-center gap-1 border border-oro-brillo bg-oro/20 px-2 py-0.5 text-xs font-bold text-oro-brillo">
                    <Sparkles size={12} aria-hidden />
                    {f.reliquias} Reliquia{f.reliquias > 1 ? 's' : ''} ★
                  </span>
                )}
                <div className="text-right">
                  <p className="font-titulo text-2xl leading-none font-bold text-oro-brillo tabular-nums">
                    {f.patrimonio.toLocaleString('es-ES')} MC
                  </p>
                  <p className="text-[11px] text-gris tabular-nums">
                    {f.saldo.toLocaleString('es-ES')} saldo + {f.valorCartas.toLocaleString('es-ES')} cartas
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
