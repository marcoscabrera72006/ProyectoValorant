import { useEffect, useMemo, useState } from 'react'
import { Crown, Medal, Sparkles, Trophy } from 'lucide-react'
import { CARTAS_CASINO, RAREZAS_CARTA } from '../../data/cartasCasino'
import { cargarEstadoCasino, type EstadoCasinoJugador } from '../../lib/casino'
import { claveValorant, useValorantMedia } from '../../lib/valorantApi'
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
  const { rangos } = useValorantMedia()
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
        const destacada = est.cartaDestacadaId
          ? CARTAS_CASINO.find((c) => c.id === est.cartaDestacadaId) ?? null
          : null
        return {
          perfil: p,
          saldo: est.saldo,
          valorCartas,
          patrimonio: est.saldo + valorCartas,
          cartasUnicas,
          reliquias,
          sobres: est.sobresAbiertos,
          destacada,
        }
      })
      .sort((a, b) => b.patrimonio - a.patrimonio || b.reliquias - a.reliquias)
  }, [perfiles, yoId, miEstado, estadosEquipo, tickStorage])

  const podio = filas.slice(0, 3)

  return (
    <div className="grid gap-6">
      {/* Podio VIP Top 3 */}
      {podio.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {podio.map((f, idx) => {
            const esOro = idx === 0
            const esPlata = idx === 1
            const iconoRango = f.perfil.rango ? rangos[claveValorant(f.perfil.rango)] : undefined
            const pctCol = Math.round((f.cartasUnicas / CARTAS_CASINO.length) * 100)

            return (
              <div
                key={f.perfil.id}
                className={`relative grid gap-3 overflow-hidden border-2 p-5 shadow-[0_18px_45px_rgba(0,0,0,0.6)] ${
                  esOro
                    ? 'border-oro-brillo bg-[radial-gradient(ellipse_at_top,#35280e_0%,#131216_65%,#08080a_100%)]'
                    : esPlata
                      ? 'border-slate-300/60 bg-[radial-gradient(ellipse_at_top,#252830_0%,#121216_65%,#08080a_100%)]'
                      : 'border-amber-700/70 bg-[radial-gradient(ellipse_at_top,#2b1d14_0%,#121216_65%,#08080a_100%)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-black tracking-widest uppercase ${
                      esOro
                        ? 'bg-oro-brillo text-fondo'
                        : esPlata
                          ? 'bg-slate-200 text-fondo'
                          : 'bg-amber-600 text-fondo'
                    }`}
                  >
                    {esOro ? <Crown size={13} aria-hidden /> : <Medal size={13} aria-hidden />}
                    TOP {idx + 1}
                  </span>
                  {iconoRango && <img src={iconoRango} alt={f.perfil.rango ?? ''} className="size-6 object-contain" />}
                </div>

                <div className="flex items-center gap-3">
                  <Avatar perfil={f.perfil} />
                  <div className="min-w-0">
                    <p className="truncate font-titulo text-2xl leading-none font-bold text-hueso">
                      {f.perfil.nombre}
                    </p>
                    <p className="mt-0.5 text-xs text-gris">
                      {f.sobres} sobres · {f.cartasUnicas}/{CARTAS_CASINO.length} cartas ({pctCol}%)
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold tracking-widest text-gris uppercase">Patrimonio total</p>
                  <p className="font-titulo text-4xl leading-none font-bold text-oro-brillo tabular-nums">
                    {f.patrimonio.toLocaleString('es-ES')} MC
                  </p>
                  <p className="mt-0.5 text-[11px] text-gris tabular-nums">
                    {f.saldo.toLocaleString('es-ES')} MC saldo + {f.valorCartas.toLocaleString('es-ES')} MC cartas
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {f.reliquias > 0 && (
                    <span className="inline-flex items-center gap-1 border border-oro-brillo bg-oro/20 px-2 py-0.5 text-[11px] font-bold text-oro-brillo">
                      <Sparkles size={11} aria-hidden />
                      {f.reliquias} Reliquia{f.reliquias > 1 ? 's' : ''} ★
                    </span>
                  )}
                  {f.destacada && (
                    <span
                      className={`truncate border bg-fondo/80 px-2 py-0.5 text-[11px] font-semibold ${
                        RAREZAS_CARTA[f.destacada.rareza].colorBorde
                      } ${RAREZAS_CARTA[f.destacada.rareza].colorTexto}`}
                    >
                      ★ {f.destacada.nombre}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tabla completa del equipo */}
      <div className="carta grid gap-4 border-oro/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-oro-brillo" aria-hidden />
            <div>
              <h3 className="font-titulo text-2xl leading-none font-bold text-oro-brillo">
                Clasificación Completa del Club
              </h3>
              <p className="text-xs text-gris">
                Liquidez actual + valor de mercado de todas las cartas coleccionadas por cada jugador.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          {filas.map((f, idx) => {
            const esYo = f.perfil.id === yoId
            const iconoRango = f.perfil.rango ? rangos[claveValorant(f.perfil.rango)] : undefined
            const pct = Math.round((f.cartasUnicas / CARTAS_CASINO.length) * 100)

            return (
              <div
                key={f.perfil.id}
                className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 transition-colors ${
                  esYo ? 'border-oro-brillo/75 bg-oro/10' : 'border-linea/50 bg-fondo/75'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`grid size-7 place-items-center font-titulo text-xl font-bold tabular-nums ${
                      idx === 0 ? 'text-oro-brillo' : 'text-gris'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <Avatar perfil={f.perfil} />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-hueso">
                        {f.perfil.nombre} {esYo && <span className="text-xs text-oro-brillo">(tú)</span>}
                      </p>
                      {iconoRango && <img src={iconoRango} alt="" className="size-4.5 object-contain" />}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-gris">
                      <span>
                        {f.cartasUnicas}/{CARTAS_CASINO.length} cartas · {f.sobres} sobres
                      </span>
                      <div className="hidden sm:block h-1.5 w-20 overflow-hidden rounded-full bg-alza">
                        <div className="h-full bg-oro-brillo" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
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
    </div>
  )
}
