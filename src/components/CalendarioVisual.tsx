import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Pencil, Plus, Users } from 'lucide-react'
import { TIPOS_EVENTO } from '../data/juego'
import { proximos } from '../lib/calculos'
import {
  celdasMes,
  celdasSemana,
  DIAS_CORTOS,
  ESTILO_TIPO_EVENTO,
  eventosPorDia,
  nombreMes,
  rangoSemana,
} from '../lib/calendario'
import { useStore } from '../lib/store'
import { deISO, fechaLarga, hoy, lunesDe, sumaDias } from '../lib/util'
import type { Evento } from '../types'
import { RSVPBotones } from './RSVP'
import { Borrar, Modal, Pestanas, Vacio } from './ui'

type VistaCalendario = 'mes' | 'semana' | 'lista'

export function CalendarioVisual({ abrir }: { abrir: (e: Partial<Evento>) => void }) {
  const { db, borrar } = useStore()
  const hoyIso = hoy()
  const hoyDate = deISO(hoyIso)

  const [vista, setVista] = useState<VistaCalendario>('mes')
  const [anio, setAnio] = useState(hoyDate.getFullYear())
  const [mes, setMes] = useState(hoyDate.getMonth())
  const [semanaLunes, setSemanaLunes] = useState(() => lunesDe(hoyIso))
  const [diaElegido, setDiaElegido] = useState<string>(hoyIso)
  const [eventoActivoId, setEventoActivoId] = useState<string | null>(null)
  const [filtroLista, setFiltroLista] = useState<'proximos' | 'pasados'>('proximos')

  const porDia = useMemo(() => eventosPorDia(db.eventos), [db.eventos])
  const celdasDelMes = useMemo(() => celdasMes(anio, mes, hoyIso), [anio, mes, hoyIso])
  const celdasDeSemana = useMemo(() => celdasSemana(semanaLunes, hoyIso), [semanaLunes, hoyIso])

  const eventoActivo = eventoActivoId ? db.eventos.find((e) => e.id === eventoActivoId) ?? null : null
  const eventosDiaMovil = porDia.get(diaElegido) ?? []

  const mover = (dir: -1 | 1) => {
    if (vista === 'mes') {
      const d = new Date(anio, mes + dir, 1)
      setAnio(d.getFullYear())
      setMes(d.getMonth())
    } else if (vista === 'semana') {
      setSemanaLunes((prev) => sumaDias(prev, dir * 7))
    }
  }

  const irAHoy = () => {
    setAnio(hoyDate.getFullYear())
    setMes(hoyDate.getMonth())
    setSemanaLunes(lunesDe(hoyIso))
    setDiaElegido(hoyIso)
  }

  const confirmadosDe = (eventoId: string) =>
    db.asistencias.filter((a) => a.evento_id === eventoId && a.estado === 'Voy').length

  const mapaDe = (mapaId: string | null) => db.mapas.find((m) => m.id === mapaId)?.nombre

  const futuros = proximos(db.eventos)
  const listaEventos =
    filtroLista === 'proximos'
      ? futuros
      : db.eventos.filter((e) => !futuros.includes(e)).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora))

  return (
    <section className="mb-12 grid gap-4">
      {/* Barra superior estilo Google Calendar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {vista !== 'lista' && (
            <>
              <button type="button" className="btn-gris py-1.5! text-xs!" onClick={irAHoy}>
                Hoy
              </button>
              <div className="flex items-center">
                <button type="button" className="btn-icono" aria-label={vista === 'mes' ? 'Mes anterior' : 'Semana anterior'} onClick={() => mover(-1)}>
                  <ChevronLeft size={20} />
                </button>
                <button type="button" className="btn-icono" aria-label={vista === 'mes' ? 'Mes siguiente' : 'Semana siguiente'} onClick={() => mover(1)}>
                  <ChevronRight size={20} />
                </button>
              </div>
              <h2 className="pt-0.5 text-3xl sm:text-4xl">
                {vista === 'mes' ? nombreMes(anio, mes) : rangoSemana(semanaLunes)}
              </h2>
            </>
          )}
          {vista === 'lista' && <h2 className="text-3xl sm:text-4xl">Agenda</h2>}
        </div>

        <Pestanas
          nombre="Vista del calendario"
          valor={vista}
          cambiar={setVista}
          opciones={[
            { v: 'mes', t: 'Mes' },
            { v: 'semana', t: 'Semana' },
            { v: 'lista', t: 'Lista' },
          ]}
        />
      </div>

      {/* Leyenda compacta por tipo de evento */}
      {vista !== 'lista' && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gris">
          {TIPOS_EVENTO.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span className={`size-2.5 ${ESTILO_TIPO_EVENTO[t].punto}`} aria-hidden />
              {t}
            </span>
          ))}
          <span className="ml-auto hidden sm:inline">Pulsa un evento para confirmar asistencia o el botón + de un día para crear uno.</span>
        </div>
      )}

      {/* ── VISTA MENSUAL ──────────────────────────────────────────────────── */}
      {vista === 'mes' && (
        <div className="grid gap-4">
          <div className="border border-linea bg-linea">
            {/* Cabecera L..D */}
            <div className="grid grid-cols-7 gap-px border-b border-linea bg-linea">
              {DIAS_CORTOS.map((d) => (
                <div key={d} className="bg-fondo py-2 text-center text-xs font-semibold tracking-wider text-gris uppercase">
                  {d}
                </div>
              ))}
            </div>

            {/* Cuadrícula de días */}
            <div className="grid grid-cols-7 gap-px bg-linea">
              {celdasDelMes.map((c) => {
                const evs = porDia.get(c.iso) ?? []
                const seleccionado = diaElegido === c.iso

                return (
                  <div
                    key={c.iso}
                    onClick={() => setDiaElegido(c.iso)}
                    className={`group relative flex min-h-20 flex-col gap-1 p-1.5 transition-colors sm:min-h-28 sm:p-2 ${
                      c.esMesActual ? 'bg-carta' : 'bg-fondo/80'
                    } ${seleccionado ? 'ring-1 ring-inset ring-hueso/60' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`inline-grid min-w-6 place-items-center px-1 text-xs font-semibold tabular-nums ${
                          c.esHoy
                            ? 'bg-rojo text-fondo'
                            : c.esMesActual
                              ? 'text-hueso'
                              : 'text-gris/45'
                        }`}
                      >
                        {c.dia}
                      </span>
                      <button
                        type="button"
                        aria-label={`Crear evento el ${fechaLarga(c.iso)}`}
                        title="Añadir evento este día"
                        onClick={(e) => {
                          e.stopPropagation()
                          abrir({ fecha: c.iso })
                        }}
                        className="hidden size-6 place-items-center text-gris opacity-0 transition-opacity hover:bg-alza hover:text-hueso group-hover:opacity-100 focus:opacity-100 sm:grid"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    {/* Eventos en escritorio (pastillas con hora y título) */}
                    <div className="hidden flex-col gap-1 sm:flex">
                      {evs.slice(0, 3).map((ev) => {
                        const est = ESTILO_TIPO_EVENTO[ev.tipo]
                        const van = confirmadosDe(ev.id)
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEventoActivoId(ev.id)
                            }}
                            title={`${ev.hora} · ${ev.titulo} (${van}/${db.perfiles.length} confirmados)`}
                            className={`flex w-full items-center gap-1.5 border-l-2 px-1.5 py-1 text-left text-[11px] leading-tight transition-colors ${est.borde} ${est.fondo} ${est.texto}`}
                          >
                            <span className="shrink-0 font-semibold tabular-nums">{ev.hora}</span>
                            <span className="min-w-0 flex-1 truncate">{ev.titulo}</span>
                          </button>
                        )
                      })}
                      {evs.length > 3 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDiaElegido(c.iso)
                          }}
                          className="px-1 text-left text-[11px] text-gris hover:text-hueso"
                        >
                          +{evs.length - 3} más
                        </button>
                      )}
                    </div>

                    {/* Puntos compactos en móvil */}
                    {evs.length > 0 && (
                      <div className="mt-auto flex flex-wrap gap-1 sm:hidden">
                        {evs.map((ev) => (
                          <span key={ev.id} className={`size-2 ${ESTILO_TIPO_EVENTO[ev.tipo].punto}`} />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Panel rápido del día seleccionado (muy útil en móvil y cuando hay >3 eventos) */}
          <div className="carta grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-2xl">{fechaLarga(diaElegido)}</h3>
              <button type="button" className="btn-gris py-1.5! text-xs!" onClick={() => abrir({ fecha: diaElegido })}>
                <Plus size={14} />Añadir este día
              </button>
            </div>
            {eventosDiaMovil.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {eventosDiaMovil.map((ev) => {
                  const est = ESTILO_TIPO_EVENTO[ev.tipo]
                  const van = confirmadosDe(ev.id)
                  const m = mapaDe(ev.mapa_id)
                  return (
                    <li key={ev.id}>
                      <button
                        type="button"
                        onClick={() => setEventoActivoId(ev.id)}
                        className={`flex w-full items-center justify-between gap-3 border-l-4 bg-fondo px-3.5 py-2.5 text-left transition-colors hover:bg-alza ${est.borde}`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{ev.titulo}</p>
                          <p className="text-xs text-gris">
                            {ev.hora} · {ev.tipo}{m ? ` · ${m}` : ''}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-gris">
                          <Users size={13} aria-hidden />{van}/{db.perfiles.length}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-gris">Sin eventos programados para este día.</p>
            )}
          </div>
        </div>
      )}

      {/* ── VISTA SEMANAL ──────────────────────────────────────────────────── */}
      {vista === 'semana' && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {celdasDeSemana.map((c, idx) => {
            const evs = porDia.get(c.iso) ?? []
            return (
              <div
                key={c.iso}
                className={`flex min-h-52 flex-col justify-between gap-3 bg-carta p-3 ${
                  c.esHoy ? 'border-t-4 border-rojo' : 'border-t-4 border-linea'
                }`}
              >
                <div className="grid gap-2.5">
                  <div className="flex items-baseline justify-between border-b border-linea pb-2">
                    <span className="text-xs font-semibold text-gris uppercase">{DIAS_CORTOS[idx]}</span>
                    <span className={`font-titulo text-3xl leading-none font-semibold tabular-nums ${c.esHoy ? 'text-rojo' : 'text-hueso'}`}>
                      {c.dia}
                    </span>
                  </div>

                  {evs.length ? (
                    <div className="grid gap-2">
                      {evs.map((ev) => {
                        const est = ESTILO_TIPO_EVENTO[ev.tipo]
                        const van = confirmadosDe(ev.id)
                        const m = mapaDe(ev.mapa_id)
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setEventoActivoId(ev.id)}
                            className={`grid gap-1 border-l-3 p-2 text-left transition-colors ${est.borde} ${est.fondo}`}
                          >
                            <span className="font-titulo text-xl leading-none font-semibold tabular-nums">{ev.hora}</span>
                            <span className="text-xs font-semibold leading-snug break-words">{ev.titulo}</span>
                            <span className="text-[11px] text-gris">
                              {[m, `${van}/${db.perfiles.length} van`].filter(Boolean).join(' · ')}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gris/60">Libre</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => abrir({ fecha: c.iso })}
                  className="inline-flex items-center justify-center gap-1 border border-dashed border-linea py-1.5 text-xs text-gris hover:border-hueso hover:text-hueso"
                >
                  <Plus size={13} />Añadir
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* ── VISTA LISTA (clásica) ──────────────────────────────────────────── */}
      {vista === 'lista' && (
        <div className="grid gap-4">
          <div>
            <Pestanas
              nombre="Qué eventos ver"
              valor={filtroLista}
              cambiar={setFiltroLista}
              opciones={[{ v: 'proximos', t: 'Próximos' }, { v: 'pasados', t: 'Pasados' }]}
            />
          </div>
          {!listaEventos.length && (
            <Vacio accion={filtroLista === 'proximos' && <button className="btn-rojo" onClick={() => abrir({})}>Crear evento</button>}>
              {filtroLista === 'proximos'
                ? 'No hay nada previsto. Mira la cuadrícula de disponibilidad abajo: donde sale en verde, coincidís cinco o más.'
                : 'Aún no hay eventos pasados.'}
            </Vacio>
          )}
          <div className="grid gap-4">
            {listaEventos.map((e) => (
              <article key={e.id} className={`carta grid gap-4 border-l-4 md:grid-cols-[9rem_1fr] ${ESTILO_TIPO_EVENTO[e.tipo].borde}`}>
                <div>
                  <p className="font-titulo text-5xl leading-none font-semibold">{e.hora}</p>
                  <p className="text-sm text-gris">{fechaLarga(e.fecha)}</p>
                </div>
                <div className="grid min-w-0 gap-3">
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="pt-1 text-3xl break-words">{e.titulo}</h3>
                      <p className="text-sm text-gris">{[e.titulo !== e.tipo && e.tipo, mapaDe(e.mapa_id)].filter(Boolean).join(' en ')}</p>
                    </div>
                    <div className="-mt-1 -mr-2 flex">
                      <button className="btn-icono" aria-label={`Editar ${e.titulo}`} onClick={() => abrir(e)}><Pencil size={17} /></button>
                      <Borrar que={e.titulo} alBorrar={() => borrar('eventos', e.id)} />
                    </div>
                  </header>
                  {e.foco && <p className="max-w-[70ch] whitespace-pre-wrap">{e.foco}</p>}
                  <RSVPBotones evento={e} detalle />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Modal de detalle y RSVP al pulsar cualquier evento en el calendario */}
      {eventoActivo && (
        <Modal titulo={eventoActivo.titulo} cerrar={() => setEventoActivoId(null)}>
          <div className="grid gap-4">
            <div className={`flex flex-wrap items-center justify-between gap-3 border-l-4 bg-fondo px-4 py-3 ${ESTILO_TIPO_EVENTO[eventoActivo.tipo].borde}`}>
              <div>
                <p className="font-titulo text-4xl leading-none font-semibold tabular-nums">{eventoActivo.hora}</p>
                <p className="text-sm text-gris">{fechaLarga(eventoActivo.fecha)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="ficha">{eventoActivo.tipo}</span>
                {mapaDe(eventoActivo.mapa_id) && (
                  <span className="ficha">
                    <MapPin size={12} aria-hidden />{mapaDe(eventoActivo.mapa_id)}
                  </span>
                )}
              </div>
            </div>

            {eventoActivo.foco && <p className="whitespace-pre-wrap text-hueso/90">{eventoActivo.foco}</p>}

            <RSVPBotones evento={eventoActivo} detalle />

            <div className="flex items-center justify-end gap-2 border-t border-linea pt-3">
              <button
                type="button"
                className="btn-gris"
                onClick={() => {
                  const ev = eventoActivo
                  setEventoActivoId(null)
                  abrir(ev)
                }}
              >
                <Pencil size={15} />Editar
              </button>
              <Borrar
                que={eventoActivo.titulo}
                alBorrar={async () => {
                  const ok = await borrar('eventos', eventoActivo.id)
                  if (ok) setEventoActivoId(null)
                  return ok
                }}
              />
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
