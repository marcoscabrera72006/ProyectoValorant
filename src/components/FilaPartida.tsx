import { lazy, Suspense, useState } from 'react'
import { ChevronDown, ImageDown, Pencil } from 'lucide-react'
import { clasificarPartida, etiquetaGrupo } from '../lib/importarPartidas'
import { useStore } from '../lib/store'
import { fechaCorta } from '../lib/util'
import type { Partida, Stat } from '../types'
import { Marcador } from './Marcador'
import { FondoMapa, FotoAgente } from './MediaValorant'
import { Borrar } from './ui'

const MarcadorCompleto = lazy(() => import('./MarcadorCompleto').then((m) => ({ default: m.MarcadorCompleto })))
const ModalTarjetaPartido = lazy(() => import('./ModalTarjetaPartido').then((m) => ({ default: m.ModalTarjetaPartido })))
const RepasoScrim = lazy(() => import('./RepasoScrim').then((m) => ({ default: m.RepasoScrim })))

/**
 * Tarjeta visual de una partida en el historial:
 * muestra el splash del mapa de fondo, marcador, chapas de grupo y las compos
 * (agentes de nuestro equipo vs rival cuando tiene 5v5) de un vistazo.
 */
export function FilaPartida({
  partida: p,
  stats,
  abierta,
  alAlternar,
  alEditar,
  alBorrar,
  mostrarMapaFondo = true,
}: {
  partida: Partida
  stats: Stat[]
  abierta: boolean
  alAlternar: () => void
  alEditar?: () => void
  alBorrar?: () => unknown
  mostrarMapaFondo?: boolean
}) {
  const { db, editar, avisar } = useStore()
  const [verTarjeta, setVerTarjeta] = useState(false)
  const nombreMapa = db.mapas.find((m) => m.id === p.mapa_id)?.nombre
  const grupo = etiquetaGrupo(p, stats.length)
  const tieneCompleto = Boolean(p.resumen?.jugadores?.length)

  // Agentes para la vista rápida: si hay 5v5 mostramos ambos bandos; si es manual, los nuestros desde `stats`.
  const agentesNuestros = tieneCompleto
    ? p.resumen!.jugadores.filter((j) => j.mismo_equipo).map((j) => j.agente).filter(Boolean).slice(0, 5)
    : stats.map((s) => s.agente).filter((a): a is string => Boolean(a)).slice(0, 5)
  const agentesRivales = tieneCompleto
    ? p.resumen!.jugadores.filter((j) => !j.mismo_equipo).map((j) => j.agente).filter(Boolean).slice(0, 5)
    : []

  const ganada = p.favor > p.contra
  const empatada = p.favor === p.contra
  const acentoBorde = ganada ? 'border-l-verde' : empatada ? 'border-l-ambar' : 'border-l-derrota'

  return (
    <li
      style={{ contain: 'layout style' }}
      className={`group overflow-hidden border border-linea/50 border-l-2 bg-carta transition-colors hover:border-linea ${acentoBorde}`}
    >
      <div className="relative">
        {mostrarMapaFondo && nombreMapa && <FondoMapa nombre={nombreMapa} fila />}
        <div className="relative flex items-center gap-2 px-3 py-3 sm:px-4">
          <button
            type="button"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2.5 text-left sm:flex-nowrap"
            aria-expanded={abierta}
            onClick={alAlternar}
          >
            <Marcador p={p} />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                {mostrarMapaFondo && nombreMapa && (
                  <span className="font-titulo text-2xl leading-none font-bold text-hueso uppercase">
                    {nombreMapa}
                  </span>
                )}
                <b className="truncate font-semibold text-hueso/90">{p.rival}</b>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gris">
                <span>{[p.tipo, fechaCorta(p.fecha)].filter(Boolean).join(' · ')}</span>
                {grupo && <span className="ficha py-0! text-[11px]">{grupo}</span>}
                {tieneCompleto && <span className="ficha py-0! text-[11px] text-verde">5v5</span>}
                {p.fallos_scrim?.map((f) => (
                  <span key={f} className="ficha py-0! text-[11px] text-ambar">{f}</span>
                ))}
              </div>
            </div>

            {agentesNuestros.length > 0 && (
              <div className="hidden items-center gap-2 md:flex" aria-label="Composiciones de la partida">
                <div className="flex items-center gap-1">
                  {agentesNuestros.map((ag, i) => (
                    <FotoAgente key={`n-${ag}-${i}`} nombre={ag} tamano="sm" />
                  ))}
                </div>
                {agentesRivales.length > 0 && (
                  <>
                    <span className="text-[10px] font-bold tracking-widest text-gris/80 uppercase">vs</span>
                    <div className="flex items-center gap-1 opacity-80">
                      {agentesRivales.map((ag, i) => (
                        <FotoAgente key={`r-${ag}-${i}`} nombre={ag} tamano="sm" />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <ChevronDown
              size={18}
              className={`ml-auto shrink-0 text-gris transition-transform sm:ml-0 ${abierta ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>

          {(alEditar || alBorrar) && (
            <div className="flex shrink-0 items-center">
              {alEditar && (
                <button
                  type="button"
                  className="btn-icono"
                  aria-label={`Editar partida contra ${p.rival}`}
                  onClick={alEditar}
                >
                  <Pencil size={17} />
                </button>
              )}
              {alBorrar && <Borrar que={`partida contra ${p.rival}`} alBorrar={alBorrar} />}
            </div>
          )}
        </div>
      </div>

      {abierta && (
        <div className="grid gap-3 border-t border-linea/50 bg-fondo/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {p.notas ? <p className="text-sm whitespace-pre-wrap text-hueso/90">{p.notas}</p> : <span />}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn-gris btn-sm"
                onClick={() => setVerTarjeta(true)}
              >
                <ImageDown size={13} aria-hidden />Tarjeta PNG
              </button>
              {(p.tipo === 'Ranked' || p.tipo === 'Amistoso') && (
                <button
                  type="button"
                  className="btn-gris btn-sm"
                  onClick={async () => {
                    const actual = clasificarPartida(p, stats.length)
                    const nuevo = actual === 'equipo' ? 'solo' : 'equipo'
                    const resumenNuevo = {
                      rondas: p.resumen?.rondas ?? Math.max(1, p.favor + p.contra),
                      jugadores: p.resumen?.jugadores ?? [],
                      ambito: nuevo,
                    } as const
                    if (await editar('partidas', p.id, { resumen: resumenNuevo })) {
                      avisar(nuevo === 'equipo' ? 'Movida al apartado Equipo (Stack)' : 'Movida al apartado Solo / Dúo / Trío')
                    }
                  }}
                >
                  {clasificarPartida(p, stats.length) === 'equipo'
                    ? 'Mover a Solo / Dúo / Trío'
                    : 'Marcar como Stack de Equipo'}
                </button>
              )}
            </div>
          </div>

          {verTarjeta && (
            <Suspense fallback={null}>
              <ModalTarjetaPartido partida={p} stats={stats} cerrar={() => setVerTarjeta(false)} />
            </Suspense>
          )}

          {tieneCompleto ? (
            <Suspense fallback={<p className="text-xs text-gris">Cargando marcador 5v5…</p>}>
              <MarcadorCompleto
                jugadores={p.resumen!.jugadores}
                favor={p.favor}
                contra={p.contra}
                rondas={p.resumen!.rondas}
              />
            </Suspense>
          ) : stats.length ? (
            <div className="overflow-x-auto">
              <table className="w-full max-w-xl text-sm tabular-nums">
                <thead>
                  <tr className="text-right text-gris">
                    <th className="pr-2 text-left font-medium">Jugador</th>
                    <th className="pr-2 text-left font-medium">Agente</th>
                    <th className="px-1 font-medium">K</th>
                    <th className="px-1 font-medium">D</th>
                    <th className="pl-1 font-medium">A</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s) => (
                    <tr key={s.id} className="border-t border-linea/40 text-right">
                      <td className="max-w-[10rem] truncate py-1.5 pr-2 text-left font-semibold">
                        {db.perfiles.find((x) => x.id === s.perfil_id)?.nombre}
                      </td>
                      <td className="pr-2 text-left whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <FotoAgente nombre={s.agente} tamano="xs" />
                          {s.agente ?? '–'}
                        </span>
                      </td>
                      <td className="px-1">{s.k}</td>
                      <td className="px-1">{s.d}</td>
                      <td className="pl-1">{s.a}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gris">Sin K/D/A apuntado.</p>
          )}
          {(p.tipo === 'Scrim' || p.tipo === 'Torneo') && (
            <Suspense fallback={null}>
              <RepasoScrim partida={p} />
            </Suspense>
          )}
        </div>
      )}
    </li>
  )
}
