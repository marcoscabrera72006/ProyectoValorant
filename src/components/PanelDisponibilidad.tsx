import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Copy, Eraser, Plus, Sparkles } from 'lucide-react'
import { DIAS, FRANJAS } from '../data/juego'
import { DIAS_CORTOS, rangoSemana } from '../lib/calendario'
import { useStore } from '../lib/store'
import { deISO, hoy, lunesDe, sumaDias, uid } from '../lib/util'
import type { Evento } from '../types'
import { Avatar, Pestanas } from './ui'

const HORA_FRANJA = { Mañana: '11:30', Tarde: '18:00', Noche: '21:30', Late: '00:00' } as const

export function PanelDisponibilidad({ abrir }: { abrir: (e: Partial<Evento>) => void }) {
  const { db, yo, guardar, avisar } = useStore()
  const hoyIso = hoy()
  const [semana, setSemana] = useState(() => lunesDe(hoyIso))
  const [quien, setQuien] = useState(yo!.id)
  const [modo, setModo] = useState<'rejilla' | 'equipo'>('rejilla')

  const jugador = db.perfiles.find((p) => p.id === quien) ?? yo!
  const deSemana = useMemo(
    () => db.disponibilidad.filter((d) => d.semana === semana && db.perfiles.some((p) => p.id === d.perfil_id)),
    [db.disponibilidad, db.perfiles, semana],
  )
  const miosDb = deSemana.find((d) => d.perfil_id === jugador.id)?.huecos ?? []
  const [miosLocal, setMiosLocal] = useState<string[]>(miosDb)
  const miosRef = useRef<string[]>(miosDb)
  const claveMiosDb = `${jugador.id}|${semana}|${miosDb.join(',')}`
  useEffect(() => {
    setMiosLocal(miosDb)
    miosRef.current = miosDb
  }, [claveMiosDb])
  const mios = miosLocal
  const anterior = db.disponibilidad.find((d) => d.semana === sumaDias(semana, -7) && d.perfil_id === jugador.id)?.huecos ?? []

  const pon = (huecos: string[]) => {
    const limpios = [...new Set(huecos)]
    miosRef.current = limpios
    setMiosLocal(limpios)
    return guardar('disponibilidad', { id: uid(), perfil_id: jugador.id, semana, huecos: limpios }, ['perfil_id', 'semana'])
  }

  const quienes = (h: string) =>
    deSemana
      .filter((d) => (d.perfil_id === jugador.id ? mios.includes(h) : d.huecos.includes(h)))
      .map((d) => db.perfiles.find((p) => p.id === d.perfil_id)!)
      .filter(Boolean)

  const toggleHueco = (h: string) => {
    const actual = miosRef.current
    const si = actual.includes(h)
    void pon(si ? actual.filter((x) => x !== h) : [...actual, h])
  }

  const aplicarAtajo = (lista: string[], mensaje: string) => {
    const todosYa = lista.every((h) => mios.includes(h))
    const siguientes = todosYa ? mios.filter((h) => !lista.includes(h)) : [...mios, ...lista]
    void pon(siguientes).then((ok) => {
      if (ok) avisar(todosYa ? `${mensaje} quitado` : `${mensaje} marcado`)
    })
  }

  const buenos = useMemo(
    () =>
      DIAS.flatMap((d, i) =>
        FRANJAS.map((f) => {
          const h = `${i}-${f.id}`
          const lista = quienes(h)
          return { h, dia: d, diaCorto: DIAS_CORTOS[i], i, f: f.id, n: lista.length }
        }),
      )
        .filter((x) => x.n >= 5 && sumaDias(semana, x.i) >= hoyIso)
        .sort((a, b) => b.n - a.n || a.i - b.i),
    [deSemana, db.perfiles, semana, hoyIso],
  )

  const nochesLV = [0, 1, 2, 3, 4].map((i) => `${i}-Noche`)
  const finde = ['5-Tarde', '5-Noche', '6-Tarde', '6-Noche']
  const soyYo = jugador.id === yo!.id

  return (
    <section className="carta grid gap-5">
      {/* Cabecera: título + navegación semanal */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linea pb-4">
        <div>
          <h2 className="text-3xl">Disponibilidad semanal</h2>
          <p className="text-sm text-gris">
            Pulsa tus huecos libres. Cuando coincidís 5 o más, se marca en verde listo para montar evento.
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn-gris py-1.5! text-xs!"
            onClick={() => setSemana(lunesDe(hoyIso))}
          >
            Esta semana
          </button>
          <button className="btn-icono" aria-label="Semana anterior" onClick={() => setSemana(sumaDias(semana, -7))}>
            <ChevronLeft size={20} />
          </button>
          <span className="min-w-36 text-center text-sm font-semibold tabular-nums">{rangoSemana(semana)}</span>
          <button className="btn-icono" aria-label="Semana siguiente" onClick={() => setSemana(sumaDias(semana, 7))}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Controles + atajos rápidos en 1 clic */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Pestanas
            nombre="Vista de disponibilidad"
            valor={modo}
            cambiar={setModo}
            opciones={[
              { v: 'rejilla', t: 'Cuadrícula' },
              { v: 'equipo', t: 'Por jugador' },
            ]}
          />
          {modo === 'rejilla' && (
            <select className="campo w-auto!" aria-label="Marcar disponibilidad de" value={jugador.id} onChange={(e) => setQuien(e.target.value)}>
              {db.perfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}
                </option>
              ))}
            </select>
          )}
        </div>

        {modo === 'rejilla' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" className="btn-gris py-1.5! text-xs!" onClick={() => aplicarAtajo(nochesLV, 'Noches L–V')}>
              Noches L–V
            </button>
            <button type="button" className="btn-gris py-1.5! text-xs!" onClick={() => aplicarAtajo(finde, 'Finde')}>
              Finde
            </button>
            {anterior.length > 0 && (
              <button
                type="button"
                className="btn-gris py-1.5! text-xs!"
                onClick={async () => {
                  if (await pon(anterior)) avisar('Copiada la semana anterior')
                }}
              >
                <Copy size={13} />Copiar anterior
              </button>
            )}
            {mios.length > 0 && (
              <button
                type="button"
                className="btn-gris py-1.5! text-xs! text-gris hover:text-rojo"
                onClick={async () => {
                  if (await pon([])) avisar('Semana vaciada')
                }}
              >
                <Eraser size={13} />Limpiar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Franja destacada cuando hay huecos con 5+ jugadores */}
      {buenos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-l-4 border-verde bg-fondo px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-verde">
            <Sparkles size={15} aria-hidden />Hay equipo:
          </span>
          {buenos.slice(0, 5).map((b) => (
            <button
              key={b.h}
              type="button"
              className="btn-gris py-1! text-xs!"
              onClick={() =>
                abrir({
                  fecha: sumaDias(semana, b.i + (b.f === 'Late' ? 1 : 0)),
                  hora: HORA_FRANJA[b.f],
                })
              }
            >
              <Plus size={13} aria-hidden />
              {b.diaCorto} {b.f} ({b.n})
            </button>
          ))}
        </div>
      )}

      {/* ── VISTA CUADRÍCULA (Lunes a Domingo en columnas, 3 franjas en filas) ── */}
      {modo === 'rejilla' ? (
        <div className="overflow-x-auto">
          <div className="grid min-w-[46rem] grid-cols-[6.5rem_repeat(7,minmax(0,1fr))] gap-1.5">
            {/* Cabecera de días */}
            <div />
            {DIAS.map((d, i) => {
              const iso = sumaDias(semana, i)
              const esHoy = iso === hoyIso
              const numDia = deISO(iso).getDate()
              const huecosDia = FRANJAS.map((f) => `${i}-${f.id}`)
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => aplicarAtajo(huecosDia, d)}
                  title={`Marcar o quitar todo el ${d}`}
                  className={`flex items-baseline justify-between border-b-2 px-2 pb-1.5 text-left transition-colors hover:bg-alza/60 ${
                    esHoy ? 'border-rojo' : 'border-linea'
                  }`}
                >
                  <span className={`text-xs font-semibold uppercase ${esHoy ? 'text-rojo' : 'text-gris'}`}>
                    {DIAS_CORTOS[i]}
                  </span>
                  <span className={`font-titulo text-2xl leading-none font-semibold tabular-nums ${esHoy ? 'text-rojo' : 'text-hueso'}`}>
                    {numDia}
                  </span>
                </button>
              )
            })}

            {/* Filas por franja (Tarde, Noche, Late) */}
            {FRANJAS.map((f) => {
              const huecosFila = DIAS.map((_, i) => `${i}-${f.id}`)
              return (
                <div key={f.id} className="contents">
                  <button
                    type="button"
                    onClick={() => aplicarAtajo(huecosFila, f.id)}
                    title={`Marcar o quitar ${f.id} toda la semana`}
                    className="flex flex-col justify-center bg-fondo px-2.5 py-2 text-left transition-colors hover:bg-alza"
                  >
                    <span className="text-sm font-semibold text-hueso">{f.id}</span>
                    <span className="text-[11px] text-gris">{f.horas}</span>
                  </button>

                  {DIAS.map((d, i) => {
                    const h = `${i}-${f.id}`
                    const gente = quienes(h)
                    const n = gente.length
                    const marcado = mios.includes(h)
                    const completo = n >= 5
                    const porcentaje = Math.min(100, Math.round((n / 5) * 100))

                    return (
                      <button
                        key={h}
                        type="button"
                        aria-pressed={marcado}
                        title={gente.map((p) => p.nombre).join(', ') || 'Nadie todavía'}
                        aria-label={`${d} ${f.id}: ${n} disponibles. ${jugador.nombre} ${marcado ? 'puede' : 'no ha marcado'}`}
                        onClick={() => toggleHueco(h)}
                        className={`relative flex min-h-20 flex-col justify-between overflow-hidden border p-2 text-left transition-colors ${
                          completo
                            ? 'border-verde/70 bg-verde/15 hover:bg-verde/25'
                            : marcado
                              ? 'border-hueso/80 bg-alza hover:bg-linea/70'
                              : n > 0
                                ? 'border-linea/70 bg-fondo hover:bg-alza/60'
                                : 'border-linea/40 bg-fondo/60 hover:bg-alza/40'
                        }`}
                      >
                        {/* Barra inferior de progreso hacia 5 jugadores */}
                        <span
                          aria-hidden
                          className={`absolute bottom-0 left-0 h-0.5 ${completo ? 'bg-verde' : 'bg-hueso/35'}`}
                          style={{ width: `${porcentaje}%` }}
                        />

                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`font-titulo text-2xl leading-none font-semibold tabular-nums ${
                              completo ? 'text-verde' : n > 0 ? 'text-hueso' : 'text-gris/45'
                            }`}
                          >
                            {n}
                            <span className="font-sans text-[10px] font-normal text-gris">/5</span>
                          </span>
                          {marcado && (
                            <span className={`inline-flex items-center gap-0.5 px-1 py-0.5 text-[10px] font-semibold ${completo ? 'bg-verde text-fondo' : 'bg-hueso text-fondo'}`}>
                              <Check size={10} strokeWidth={3} aria-hidden />
                              {soyYo ? 'Yo' : 'Sí'}
                            </span>
                          )}
                        </div>

                        {/* Nombres cortos de quién puede */}
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {gente.slice(0, 3).map((p) => (
                            <span
                              key={p.id}
                              className={`max-w-full truncate px-1 text-[10px] leading-4 ${
                                p.id === jugador.id ? 'bg-fondo/80 font-semibold text-hueso' : 'bg-carta/90 text-gris'
                              }`}
                            >
                              {p.nombre.slice(0, 6)}
                            </span>
                          ))}
                          {gente.length > 3 && (
                            <span className="px-1 text-[10px] leading-4 font-semibold text-gris">
                              +{gente.length - 3}
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* ── VISTA POR JUGADOR ───────────────────────────────────────────── */
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-sm">
            <thead>
              <tr className="border-b border-linea text-left text-xs text-gris uppercase">
                <th className="pb-2 font-semibold">Jugador</th>
                {DIAS.map((d, i) => (
                  <th key={d} scope="col" className="pb-2 font-semibold">
                    {DIAS_CORTOS[i]} {deISO(sumaDias(semana, i)).getDate()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {db.perfiles.map((p) => {
                const hs = deSemana.find((d) => d.perfil_id === p.id)?.huecos ?? []
                return (
                  <tr key={p.id} className="align-top">
                    <th scope="row" className="py-2.5 pr-3 text-left font-semibold">
                      <span className="inline-flex items-center gap-2">
                        <Avatar perfil={p} />
                        <span className="truncate">{p.nombre}</span>
                      </span>
                    </th>
                    {DIAS.map((d, i) => (
                      <td key={d} className="py-2.5 pr-2">
                        <div className="flex flex-wrap gap-1">
                          {FRANJAS.filter((f) => hs.includes(`${i}-${f.id}`)).map((f) => (
                            <span key={f.id} className="ficha text-xs">
                              {f.id}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
