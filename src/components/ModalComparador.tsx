import { useMemo, useState } from 'react'
import { ArrowLeftRight, Users } from 'lucide-react'
import { compararJugadores } from '../lib/comparador'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import { InsigniaRango } from './InsigniaRango'
import { FotoAgente } from './MediaValorant'
import { Avatar, Modal, Rolito, Vacio } from './ui'

function FilaMetrica({
  etiqueta,
  valA,
  valB,
  textoA,
  textoB,
  mayorEsMejor = true,
}: {
  etiqueta: string
  valA: number | null
  valB: number | null
  textoA: string
  textoB: string
  mayorEsMejor?: boolean
}) {
  const ganaA =
    valA !== null && valB !== null && valA !== valB && (mayorEsMejor ? valA > valB : valA < valB)
  const ganaB =
    valA !== null && valB !== null && valA !== valB && (mayorEsMejor ? valB > valA : valB < valA)
  const max = Math.max(valA ?? 0, valB ?? 0, 1)
  const pctA = valA !== null ? Math.max(4, Math.min(100, Math.round((valA / max) * 100))) : 0
  const pctB = valB !== null ? Math.max(4, Math.min(100, Math.round((valB / max) * 100))) : 0

  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2">
      <div className="grid gap-1 text-right">
        <span className={`font-titulo text-2xl leading-none font-bold tabular-nums ${ganaA ? 'text-verde' : 'text-hueso'}`}>
          {textoA}
        </span>
        <span className="flex justify-end bg-fondo">
          <span className={`block h-1.5 ${ganaA ? 'bg-verde' : 'bg-linea'}`} style={{ width: `${pctA}%` }} />
        </span>
      </div>

      <span className="w-24 text-center text-[11px] font-semibold tracking-wider text-gris uppercase">
        {etiqueta}
      </span>

      <div className="grid gap-1 text-left">
        <span className={`font-titulo text-2xl leading-none font-bold tabular-nums ${ganaB ? 'text-verde' : 'text-hueso'}`}>
          {textoB}
        </span>
        <span className="block bg-fondo">
          <span className={`block h-1.5 ${ganaB ? 'bg-verde' : 'bg-linea'}`} style={{ width: `${pctB}%` }} />
        </span>
      </div>
    </div>
  )
}

/** Comparador cara a cara (Head-to-Head) entre dos jugadores del equipo. */
export function ModalComparador({ cerrar, inicialA }: { cerrar: () => void; inicialA?: string }) {
  const { db, yo } = useStore()
  const defectoA = inicialA ?? yo?.id ?? db.perfiles[0]?.id ?? ''
  const defectoB = db.perfiles.find((p) => p.id !== defectoA)?.id ?? defectoA

  const [idA, setIdA] = useState(defectoA)
  const [idB, setIdB] = useState(defectoB)

  const comp = useMemo(() => compararJugadores(db, idA, idB), [db, idA, idB])

  return (
    <Modal titulo="Comparador cara a cara" cerrar={cerrar} grande>
      {db.perfiles.length < 2 ? (
        <Vacio>Necesitáis al menos 2 jugadores en la plantilla para comparar estadísticas.</Vacio>
      ) : (
        <div className="grid gap-5">
          {/* Selectores */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-fondo p-3">
            <select
              className="campo py-1.5!"
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              aria-label="Jugador A"
            >
              {db.perfiles.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>

            <button
              type="button"
              className="btn-icono"
              title="Intercambiar jugadores"
              aria-label="Intercambiar jugadores"
              onClick={() => { setIdA(idB); setIdB(idA) }}
            >
              <ArrowLeftRight size={16} />
            </button>

            <select
              className="campo py-1.5!"
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              aria-label="Jugador B"
            >
              {db.perfiles.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>

          {comp && (
            <>
              {/* Cabeceras de ambos jugadores */}
              <div className="grid grid-cols-2 gap-3">
                {[comp.a, comp.b].map((lado, idx) => (
                  <div key={`${lado.perfil.id}-${idx}`} className="flex items-center gap-3 border border-linea/50 bg-fondo p-3">
                    <Avatar perfil={lado.perfil} grande />
                    <div className="min-w-0">
                      <p className="truncate font-titulo text-2xl leading-none font-bold">{lado.perfil.nombre}</p>
                      <p className="mt-1 text-xs text-gris"><Rolito rol={lado.perfil.rol_principal} /></p>
                      <div className="mt-1.5">
                        <InsigniaRango rango={lado.perfil.rango} rr={lado.perfil.rr} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Química juntos */}
              {idA !== idB && (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-linea/50 border-l-4 border-l-rojo bg-fondo px-4 py-3 text-sm">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Users size={15} className="text-rojo" aria-hidden />
                    Química juntos
                  </span>
                  {comp.juntas.jugadas > 0 ? (
                    <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
                      <span>
                        <b className={`text-sm ${comp.juntas.winrate >= 50 ? 'text-verde' : 'text-rojo'}`}>
                          {num(comp.juntas.winrate, 0)}% WR
                        </b>{' '}
                        <span className="text-gris">({comp.juntas.ganadas}V / {comp.juntas.jugadas - comp.juntas.ganadas}D en {comp.juntas.jugadas} part.)</span>
                      </span>
                      {comp.juntas.mejorMapa && (
                        <span className="text-gris">
                          Mejor mapa juntos: <b className="text-hueso">{comp.juntas.mejorMapa.nombre}</b> ({num(comp.juntas.mejorMapa.winrate, 0)}%)
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-xs text-gris">Aún no tienen partidas registradas juntos.</span>
                  )}
                </div>
              )}

              {/* Barras enfrentadas */}
              <div className="divide-y divide-linea/40 border border-linea/50 bg-carta px-4 py-1">
                <FilaMetrica
                  etiqueta="Winrate"
                  valA={comp.a.resumen.winrate}
                  valB={comp.b.resumen.winrate}
                  textoA={comp.a.resumen.winrate !== null ? `${num(comp.a.resumen.winrate, 0)}%` : '–'}
                  textoB={comp.b.resumen.winrate !== null ? `${num(comp.b.resumen.winrate, 0)}%` : '–'}
                />
                <FilaMetrica
                  etiqueta="K/D medio"
                  valA={comp.a.resumen.kd}
                  valB={comp.b.resumen.kd}
                  textoA={comp.a.resumen.kd !== null ? num(comp.a.resumen.kd, 2) : '–'}
                  textoB={comp.b.resumen.kd !== null ? num(comp.b.resumen.kd, 2) : '–'}
                />
                {(comp.a.resumen.acs !== null || comp.b.resumen.acs !== null) && (
                  <FilaMetrica
                    etiqueta="ACS medio"
                    valA={comp.a.resumen.acs}
                    valB={comp.b.resumen.acs}
                    textoA={comp.a.resumen.acs !== null ? num(comp.a.resumen.acs, 0) : '–'}
                    textoB={comp.b.resumen.acs !== null ? num(comp.b.resumen.acs, 0) : '–'}
                  />
                )}
                {(comp.a.resumen.hs !== null || comp.b.resumen.hs !== null) && (
                  <FilaMetrica
                    etiqueta="% HS"
                    valA={comp.a.resumen.hs}
                    valB={comp.b.resumen.hs}
                    textoA={comp.a.resumen.hs !== null ? `${num(comp.a.resumen.hs, 0)}%` : '–'}
                    textoB={comp.b.resumen.hs !== null ? `${num(comp.b.resumen.hs, 0)}%` : '–'}
                  />
                )}
                {(comp.a.resumen.adr !== null || comp.b.resumen.adr !== null) && (
                  <FilaMetrica
                    etiqueta="ADR medio"
                    valA={comp.a.resumen.adr}
                    valB={comp.b.resumen.adr}
                    textoA={comp.a.resumen.adr !== null ? num(comp.a.resumen.adr, 0) : '–'}
                    textoB={comp.b.resumen.adr !== null ? num(comp.b.resumen.adr, 0) : '–'}
                  />
                )}
                <FilaMetrica
                  etiqueta="Partidas"
                  valA={comp.a.resumen.jugadas.length || null}
                  valB={comp.b.resumen.jugadas.length || null}
                  textoA={String(comp.a.resumen.jugadas.length)}
                  textoB={String(comp.b.resumen.jugadas.length)}
                />
                {(comp.a.resumen.aim.Gridshot || comp.b.resumen.aim.Gridshot) && (
                  <FilaMetrica
                    etiqueta="Gridshot"
                    valA={comp.a.resumen.aim.Gridshot?.puntos ?? null}
                    valB={comp.b.resumen.aim.Gridshot?.puntos ?? null}
                    textoA={comp.a.resumen.aim.Gridshot ? num(comp.a.resumen.aim.Gridshot.puntos, 0) : '–'}
                    textoB={comp.b.resumen.aim.Gridshot ? num(comp.b.resumen.aim.Gridshot.puntos, 0) : '–'}
                  />
                )}
                {(comp.a.edpi !== null || comp.b.edpi !== null) && (
                  <FilaMetrica
                    etiqueta="eDPI"
                    valA={comp.a.edpi}
                    valB={comp.b.edpi}
                    textoA={comp.a.edpi !== null ? num(comp.a.edpi, 0) : '–'}
                    textoB={comp.b.edpi !== null ? num(comp.b.edpi, 0) : '–'}
                  />
                )}
              </div>

              {/* Solape de Main Pool */}
              <div className="grid gap-2 border border-linea/50 bg-fondo p-3.5 text-xs">
                <p className="font-semibold tracking-wider text-gris uppercase">
                  Main Pool compartido {comp.agentesComunes.length > 0 && `(${comp.agentesComunes.length})`}
                </p>
                {comp.agentesComunes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {comp.agentesComunes.map((ag) => (
                      <span key={ag} className="ficha pl-1"><FotoAgente nombre={ag} tamano="xs" />{ag}</span>
                    ))}
                  </div>
                ) : (
                  <p className="text-gris">No comparten agentes en su Main Pool (cero solape de picks).</p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
