import { useMemo, useState } from 'react'
import { Check, ExternalLink, Radar, RotateCcw, Search, ShieldBan, Swords, Target, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { analizarRivalDesdePartidas, type InformeRival } from '../lib/scoutingRival'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { normaliza, num } from '../lib/util'
import { rankingVetoRotacion, type CategoriaVeto } from '../lib/veto'
import { FondoMapa, FotoAgente } from './MediaValorant'
import { Modal, Vacio } from './ui'

type EstadoVeto = 'abierto' | 'ban_nuestro' | 'ban_rival' | 'pick'

const ETIQUETA_CAT: Record<CategoriaVeto, { texto: string; clase: string }> = {
  pick: { texto: 'Pick fuerte', clase: 'text-verde border-verde/40' },
  neutro: { texto: 'Situacional', clase: 'text-ambar border-ambar/40' },
  ban: { texto: 'Ban prioritario', clase: 'text-rojo border-rojo/40' },
  sin_datos: { texto: 'Sin datos', clase: 'text-gris border-linea/60' },
}

/**
 * Asistente interactivo de Pick & Ban para Premier o scrims.
 * Ordena los mapas en rotación por rendimiento real (winrate + nota + pilares tácticos)
 * y permite marcar bans/picks en directo durante el veto.
 */
export function ModalVetoMapas({ cerrar }: { cerrar: () => void }) {
  const { db, avisar } = useStore()
  const ranking = useMemo(() => rankingVetoRotacion(db), [db])
  const [estados, setEstados] = useState<Record<string, EstadoVeto>>({})
  const [riotRival, setRiotRival] = useState('')
  const [cargandoScout, setCargandoScout] = useState(false)
  const [errorScout, setErrorScout] = useState<string | null>(null)
  const [informe, setInforme] = useState<InformeRival | null>(null)

  const fijar = (id: string, estado: EstadoVeto) => {
    setEstados((prev) => ({ ...prev, [id]: prev[id] === estado ? 'abierto' : estado }))
  }

  const buscarRival = async (e: React.FormEvent) => {
    e.preventDefault()
    const limpio = riotRival.trim()
    if (!limpio.includes('#')) {
      setErrorScout('Escribe el Riot ID completo con #TAG (ej. Rival#EUW).')
      return
    }
    if (!backend.importarPartidas) {
      setErrorScout('La conexión con HenrikDev no está activa en este entorno.')
      return
    }
    setCargandoScout(true)
    setErrorScout(null)
    try {
      const partidas = await backend.importarPartidas(limpio, 'all')
      if (!partidas.length) {
        setErrorScout('No se encontraron partidas recientes para ese Riot ID.')
        setInforme(null)
      } else {
        const rotacion = ranking.map((r) => r.mapa.nombre)
        setInforme(analizarRivalDesdePartidas(limpio, partidas, rotacion))
        avisar(`Scouting listo: ${partidas.length} partidas analizadas`)
      }
    } catch (err) {
      setErrorScout(err instanceof Error ? err.message : 'No se pudo consultar al rival.')
      setInforme(null)
    } finally {
      setCargandoScout(false)
    }
  }

  const premarcarSugeridos = () => {
    if (!informe) return
    const nuevos: Record<string, EstadoVeto> = {}
    for (const r of ranking) {
      const consejo = informe.consejosMapa[normaliza(r.mapa.nombre)]
      if (consejo?.tipo === 'ban' && r.categoria !== 'pick') {
        nuevos[r.mapa.id] = 'ban_nuestro'
      } else if (r.categoria === 'ban') {
        nuevos[r.mapa.id] = 'ban_nuestro'
      }
    }
    setEstados(nuevos)
  }

  const abiertos = ranking.filter((r) => (estados[r.mapa.id] ?? 'abierto') === 'abierto')
  const picks = ranking.filter((r) => estados[r.mapa.id] === 'pick')
  const decisivo = abiertos.length === 1 ? abiertos[0] : null
  const hayMarcados = Object.values(estados).some((e) => e !== 'abierto')

  return (
    <Modal titulo="Asistente de veto (Pick & Ban)" cerrar={cerrar} grande>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-linea/50 bg-fondo px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Abiertos: <b className="text-hueso tabular-nums">{abiertos.length}</b>/{ranking.length}
            </span>
            {picks.length > 0 && (
              <span className="text-verde">
                Pick: <b>{picks.map((p) => p.mapa.nombre).join(', ')}</b>
              </span>
            )}
            {decisivo && (
              <span className="text-ambar">
                Decisivo: <b>{decisivo.mapa.nombre}</b>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(decisivo || picks[0]) && (
              <Link
                to={`/mapas/${(picks[0] ?? decisivo)!.mapa.id}?partido=1`}
                onClick={cerrar}
                className="btn-rojo btn-sm"
              >
                <Swords size={13} aria-hidden />Modo Partido: {(picks[0] ?? decisivo)!.mapa.nombre}
              </Link>
            )}
            {hayMarcados && (
              <button type="button" className="btn-gris btn-sm" onClick={() => setEstados({})}>
                <RotateCcw size={13} aria-hidden />Reiniciar
              </button>
            )}
          </div>
        </div>

        {/* Scouting Express de Rival (HenrikDev) */}
        <section className="grid gap-3 border border-linea/60 bg-fondo/80 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radar size={16} className="text-rojo" aria-hidden />
              <span className="text-xs font-semibold tracking-wider text-hueso uppercase">Scouting Express de Rival</span>
              <span className="text-xs text-gris">Pega 1 Riot ID rival de Premier para cruzar sus mapas</span>
            </div>
            {informe && (
              <button type="button" className="btn-gris btn-sm" onClick={premarcarSugeridos}>
                Pre-marcar bans sugeridos
              </button>
            )}
          </div>

          <form className="flex flex-wrap gap-2" onSubmit={(e) => void buscarRival(e)}>
            <input
              className="campo min-w-52 flex-1"
              value={riotRival}
              onChange={(e) => setRiotRival(e.target.value)}
              placeholder="Riot ID del rival (ej. CapitánRival#EUW)"
              aria-label="Riot ID del rival"
            />
            <button type="submit" className="btn-rojo btn-sm" disabled={cargandoScout || !riotRival.trim()}>
              <Search size={14} aria-hidden />
              {cargandoScout ? 'Analizando…' : 'Analizar rival'}
            </button>
          </form>

          {errorScout && <p className="text-xs text-ambar">{errorScout}</p>}

          {informe && (
            <div className="grid gap-2.5 border-t border-linea/50 pt-3 sm:grid-cols-3">
              <div className="border border-linea/45 bg-carta p-2.5 text-xs">
                <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-gris uppercase">
                  <Target size={12} className="text-rojo" aria-hidden />Carry detectado
                </p>
                {informe.carry ? (
                  <>
                    <p className="mt-1 truncate text-sm font-semibold text-hueso">{informe.carry.nombre}</p>
                    <p className="mt-0.5 text-gris tabular-nums">
                      {informe.carry.acsMedio} ACS · {num(informe.carry.kdMedio, 2)} K/D
                      {informe.carry.hsMedio !== null ? ` · ${informe.carry.hsMedio}% HS` : ''}
                    </p>
                    {informe.carry.agentes.length > 0 && (
                      <div className="mt-1.5 flex items-center gap-1">
                        {informe.carry.agentes.map((ag) => <FotoAgente key={ag} nombre={ag} tamano="xs" />)}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-1 text-gris">Sin datos suficientes</p>
                )}
              </div>

              <div className="border border-linea/45 bg-carta p-2.5 text-xs">
                <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-gris uppercase">
                  <Users size={12} className="text-ambar" aria-hidden />Stack frecuente ({informe.partidasAnalizadas} part.)
                </p>
                <p className="mt-1 text-gris tabular-nums">
                  Winrate reciente:{' '}
                  <b className={informe.winrateGlobal >= 50 ? 'text-verde' : 'text-rojo'}>
                    {num(informe.winrateGlobal, 0)}% ({informe.ganadas}V/{informe.partidasAnalizadas - informe.ganadas}D)
                  </b>
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-hueso/85">
                  {informe.companerosFrecuentes.length > 0
                    ? informe.companerosFrecuentes.map((c) => c.nombre).join(' · ')
                    : 'SoloQ / sin stack repetido'}
                </p>
              </div>

              <div className="border border-linea/45 bg-carta p-2.5 text-xs">
                <p className="text-[10px] font-semibold tracking-wider text-gris uppercase">Agentes más usados</p>
                {informe.agentesFrecuentes.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {informe.agentesFrecuentes.map((a) => (
                      <span key={a.agente} className="inline-flex items-center gap-1 bg-alza px-1.5 py-0.5 text-[11px] tabular-nums">
                        <FotoAgente nombre={a.agente} tamano="xs" />
                        {a.veces}×
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-gris">–</p>
                )}
              </div>
            </div>
          )}
        </section>

        <p className="text-xs text-gris">
          Ordenados de mejor a peor según vuestro <b className="text-hueso">winrate de equipo</b>, <b className="text-hueso">nota media</b> y <b className="text-hueso">pilares tácticos cubiertos</b>. Toca Ban o Pick en directo mientras vetáis.
        </p>

        {!ranking.length ? (
          <Vacio>No hay mapas marcados en rotación competitiva todavía.</Vacio>
        ) : (
          <ul className="grid gap-2">
            {ranking.map((r) => {
              const est = estados[r.mapa.id] ?? 'abierto'
              const tachado = est === 'ban_nuestro' || est === 'ban_rival'
              const esPick = est === 'pick'
              const cat = ETIQUETA_CAT[r.categoria]

              return (
                <li
                  key={r.mapa.id}
                  className={`group relative overflow-hidden border transition-all ${
                    esPick
                      ? 'border-verde bg-carta'
                      : tachado
                        ? 'border-linea/30 bg-fondo/60 opacity-45'
                        : 'border-linea/50 bg-carta'
                  }`}
                >
                  <FondoMapa nombre={r.mapa.nombre} fila />
                  <div className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`font-titulo text-3xl leading-none font-bold uppercase ${tachado ? 'line-through' : ''}`}>
                          {r.mapa.nombre}
                        </span>
                        <span className={`ficha py-0! text-[11px] ${cat.clase}`}>{cat.texto}</span>
                        {informe?.consejosMapa[normaliza(r.mapa.nombre)] && (() => {
                          const c = informe.consejosMapa[normaliza(r.mapa.nombre)]
                          const cl = c.tipo === 'ban' ? 'border-rojo/50 text-rojo' : c.tipo === 'pick' ? 'border-verde/50 text-verde' : 'border-ambar/50 text-ambar'
                          return <span className={`ficha py-0! text-[11px] ${cl}`}>{c.texto}</span>
                        })()}
                        {esPick && <span className="bg-verde px-1.5 py-0.5 text-[10px] font-bold text-fondo uppercase">PICK</span>}
                        {est === 'ban_nuestro' && <span className="bg-rojo px-1.5 py-0.5 text-[10px] font-bold text-fondo uppercase">BAN NUESTRO</span>}
                        {est === 'ban_rival' && <span className="bg-linea px-1.5 py-0.5 text-[10px] font-bold text-hueso uppercase">BAN RIVAL</span>}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gris tabular-nums">
                        <span>
                          Winrate:{' '}
                          <b className={r.winrate !== null ? (r.winrate >= 50 ? 'text-verde' : 'text-rojo') : 'text-gris'}>
                            {r.winrate !== null ? `${num(r.winrate, 0)}% (${r.ganadas}V/${r.jugadas - r.ganadas}D)` : '–'}
                          </b>
                        </span>
                        <span>Nota: <b className="text-hueso">{r.nota !== null ? num(r.nota) : '–'}</b></span>
                        <span>Pilares: <b className={r.pilaresCubiertos === 4 ? 'text-verde' : 'text-hueso'}>{r.pilaresCubiertos}/4</b></span>
                      </div>
                    </div>

                    {r.agentesCompo.length > 0 && (
                      <div className="hidden items-center gap-1 md:flex" title="Composición principal">
                        {r.agentesCompo.map((ag, i) => <FotoAgente key={`${ag}-${i}`} nombre={ag} tamano="xs" />)}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        className={`btn-sm ${est === 'ban_nuestro' ? 'btn-rojo' : 'btn-gris'}`}
                        onClick={() => fijar(r.mapa.id, 'ban_nuestro')}
                      >
                        <ShieldBan size={13} aria-hidden />Ban EM
                      </button>
                      <button
                        type="button"
                        className={`btn-sm ${est === 'ban_rival' ? 'bg-linea text-hueso inline-flex items-center gap-1 font-semibold' : 'btn-gris'}`}
                        onClick={() => fijar(r.mapa.id, 'ban_rival')}
                      >
                        Ban rival
                      </button>
                      <button
                        type="button"
                        className={`btn-sm ${esPick ? 'btn-verde' : 'btn-gris'}`}
                        onClick={() => fijar(r.mapa.id, 'pick')}
                      >
                        <Check size={13} aria-hidden />Pick
                      </button>
                      <Link
                        to={`/mapas/${r.mapa.id}?partido=1`}
                        onClick={cerrar}
                        className="btn-icono size-8!"
                        title={`Abrir Modo Partido de ${r.mapa.nombre}`}
                        aria-label={`Abrir Modo Partido de ${r.mapa.nombre}`}
                      >
                        <ExternalLink size={14} />
                      </Link>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Modal>
  )
}
