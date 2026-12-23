import { useEffect, useMemo, useState } from 'react'
import { Flame, History, Pause, Pencil, Play, Plus, Square, Trophy } from 'lucide-react'
import type { PlantillaRutina } from '../data/rutinasEntreno'
import {
  combinarPlantillas,
  comparativaRutina,
  cumpleObjetivoEjercicio,
  ejerciciosDePlantilla,
  formatearMarca,
  rankingConstanciaSemanal,
  rankingPorEjercicio,
  resumenSemanalJugador,
  valorDeEjercicioEnSesion,
} from '../lib/rutinasEntreno'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, hoy } from '../lib/util'
import type { DireccionMetrica, RutinaEquipo } from '../types'
import { ComparativaSesionesRutina } from './ComparativaSesionesRutina'
import { FormRutinaEquipo } from './FormRutinaEquipo'
import { FormSesionRutina } from './FormSesionRutina'
import { Avatar, Borrar, Vacio } from './ui'

interface OpcionRanking {
  clave: string
  etiqueta: string
  rutinaId: string
  ejercicioId: string
  unidad: string
  direccion: DireccionMetrica
}

export function PanelRutinas() {
  const { db, yo, borrar } = useStore()
  const hoyIso = hoy()

  const plantillas = useMemo(() => combinarPlantillas(db.rutinas_equipo), [db.rutinas_equipo])

  const opcionesRanking = useMemo<OpcionRanking[]>(() => {
    const lista: OpcionRanking[] = []
    for (const p of plantillas) {
      const ejs = ejerciciosDePlantilla(p)
      for (const ej of ejs) {
        lista.push({
          clave: `${p.id}::${ej.id}`,
          etiqueta: ejs.length > 1 ? `${p.nombre} · ${ej.nombre}` : p.nombre,
          rutinaId: p.id,
          ejercicioId: ej.id,
          unidad: ej.unidad,
          direccion: ej.direccion,
        })
      }
    }
    return lista
  }, [plantillas])

  const [rankClave, setRankClave] = useState<string>(() => opcionesRanking[0]?.clave ?? '')
  const [filtroJugador, setFiltroJugador] = useState('')
  const [verTodoHistorial, setVerTodoHistorial] = useState(false)
  const [formSesion, setFormSesion] = useState<{ inicial?: PlantillaRutina; minutos?: number } | null>(null)
  const [formRutina, setFormRutina] = useState<RutinaEquipo | 'nueva' | null>(null)
  const [comparando, setComparando] = useState<PlantillaRutina | null>(null)
  const [crono, setCrono] = useState<{ rutina: PlantillaRutina; segundos: number; pausado: boolean } | null>(null)

  useEffect(() => {
    if (!crono || crono.pausado) return
    const id = setInterval(() => setCrono((c) => (c ? { ...c, segundos: c.segundos + 1 } : null)), 1000)
    return () => clearInterval(id)
  }, [crono?.pausado, !!crono])

  const formatoCrono = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const rankActual = opcionesRanking.find((o) => o.clave === rankClave) ?? opcionesRanking[0]
  const miResumen = useMemo(() => resumenSemanalJugador(db.sesiones_rutina, yo!.id, hoyIso), [db.sesiones_rutina, yo, hoyIso])
  const constancia = useMemo(() => rankingConstanciaSemanal(db.sesiones_rutina, db.perfiles, hoyIso), [db.sesiones_rutina, db.perfiles, hoyIso])
  const marcas = useMemo(
    () =>
      rankActual
        ? rankingPorEjercicio(db.sesiones_rutina, db.rutinas_equipo, db.perfiles, rankActual.rutinaId, rankActual.ejercicioId, rankActual.direccion)
        : [],
    [db.sesiones_rutina, db.rutinas_equipo, db.perfiles, rankActual],
  )

  const historial = useMemo(
    () =>
      [...db.sesiones_rutina]
        .filter((s) => !filtroJugador || s.perfil_id === filtroJugador)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))
        .slice(0, 15),
    [db.sesiones_rutina, filtroJugador],
  )

  const faltaSql = backend.pendientes.has('sesiones_rutina') || backend.pendientes.has('rutinas_equipo')

  return (
    <div className="grid gap-8">
      {faltaSql && (
        <p className="border-l-4 border-ambar bg-carta px-4 py-3 text-sm text-gris">
          Falta aplicar el bloque de <code className="text-hueso">supabase/schema.sql</code> en Supabase para guardar rutinas y sesiones en la nube.
        </p>
      )}

      {/* Temporizador en vivo cuando hay una rutina en marcha */}
      {crono && (
        <section className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-verde bg-carta p-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-verde uppercase">Entreno en curso</p>
            <p className="truncate font-titulo text-3xl leading-none font-semibold">{crono.rutina.nombre}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-titulo text-4xl leading-none font-semibold tabular-nums">{formatoCrono(crono.segundos)}</span>
            <button type="button" className="btn-gris" onClick={() => setCrono((c) => (c ? { ...c, pausado: !c.pausado } : null))}>
              {crono.pausado ? <><Play size={15} />Seguir</> : <><Pause size={15} />Pausar</>}
            </button>
            <button
              type="button"
              className="btn-rojo"
              onClick={() => {
                const mins = Math.max(1, Math.round(crono.segundos / 60))
                const r = crono.rutina
                setCrono(null)
                setFormSesion({ inicial: r, minutos: mins })
              }}
            >
              <Square size={14} />Terminar y apuntar
            </button>
          </div>
        </section>
      )}

      {/* Cabecera de resumen personal */}
      <section className="flex flex-wrap items-center justify-between gap-6 border-l-4 border-rojo bg-carta p-5">
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <div>
            <dt className="text-xs text-gris uppercase">Sesiones (semana)</dt>
            <dd className="font-titulo text-5xl leading-none font-semibold">{miResumen.sesionesSemana}</dd>
          </div>
          <div>
            <dt className="text-xs text-gris uppercase">Minutos</dt>
            <dd className="font-titulo text-5xl leading-none font-semibold">{miResumen.minutosSemana}</dd>
          </div>
          <div>
            <dt className="text-xs text-gris uppercase">Racha</dt>
            <dd className="flex items-center gap-1.5 font-titulo text-5xl leading-none font-semibold text-verde">
              {miResumen.rachaDias > 0 && <Flame size={24} aria-hidden />}
              {miResumen.rachaDias} {miResumen.rachaDias === 1 ? 'día' : 'días'}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-2">
          <button className="btn-gris" onClick={() => setFormRutina('nueva')}>
            <Plus size={16} />Crear rutina personalizada
          </button>
          <button className="btn-rojo" onClick={() => setFormSesion({})}>
            <Plus size={17} />Registrar sesión
          </button>
        </div>
      </section>

      {/* Rutinas + Comparativa directa (Tu media vs Media del equipo) */}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-3xl">Rutinas y comparativa</h2>
          <p className="text-sm text-gris">Tu media frente a la media del equipo en cada ejercicio.</p>
        </div>

        <ul className="grid gap-4 md:grid-cols-2">
          {plantillas.map((p) => {
            const plantillaEquipo = p.esEquipo ? db.rutinas_equipo.find((r) => r.id === p.id) : undefined
            const comp = comparativaRutina(db.sesiones_rutina, db.rutinas_equipo, p, yo!.id)
            const totalSesionesRutina = db.sesiones_rutina.filter((s) => s.rutina_id === p.id).length
            return (
              <li
                key={p.id}
                className={`carta flex flex-col justify-between gap-4 ${p.esEquipo ? 'border-t-2 border-rojo' : ''}`}
              >
                <div className="grid gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-3xl break-words">{p.nombre}</h3>
                        {p.esEquipo && <span className="ficha text-ambar">Personalizada</span>}
                      </div>
                      {p.pasos && <p className="mt-1 text-sm text-gris break-words">{p.pasos}</p>}
                    </div>
                    {plantillaEquipo && (
                      <div className="-mt-1 -mr-2 flex shrink-0">
                        <button className="btn-icono" aria-label={`Editar ${p.nombre}`} onClick={() => setFormRutina(plantillaEquipo)}>
                          <Pencil size={16} />
                        </button>
                        <Borrar que={p.nombre} alBorrar={() => borrar('rutinas_equipo', plantillaEquipo.id)} />
                      </div>
                    )}
                  </div>

                  {/* Tabla de comparativa por ejercicio */}
                  {comp.length > 0 && (
                    <table className="w-full text-sm tabular-nums">
                      <thead>
                        <tr className="border-b border-linea text-right text-xs text-gris">
                          <th className="py-1 text-left font-medium">{comp.length > 1 ? 'Ejercicio' : 'Referencia'}</th>
                          <th className="font-medium">Tu media</th>
                          <th className="font-medium">Equipo</th>
                          <th className="font-medium">Dif.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-linea/60">
                        {comp.map((c, idx) => {
                          const repetido = comp.filter((x) => x.nombre === c.nombre).length > 1
                          const serie = repetido ? comp.slice(0, idx + 1).filter((x) => x.nombre === c.nombre).length : 0
                          const cumpleObj = c.miMedia !== null && c.objetivo !== null ? cumpleObjetivoEjercicio(c.miMedia, c.objetivo, c.direccion) : null
                          const difTexto =
                            c.ventaja === null
                              ? '—'
                              : `${c.ventaja >= 0 ? '+' : ''}${c.ventaja.toLocaleString('es-ES', { maximumFractionDigits: 1 })}`
                          return (
                            <tr key={c.id} className="text-right">
                              <td className="py-1.5 pr-2 text-left font-medium text-hueso">
                                <span className="block">
                                  {comp.length > 1
                                    ? `${c.nombre}${serie > 0 ? ` (#${serie})` : ''}`
                                    : (c.miMejor !== null ? `Mejor: ${formatearMarca(c.miMejor, c.unidad)}` : 'Sin registros')}
                                </span>
                                {c.objetivo !== null && (
                                  <span className="block text-[11px] font-normal text-gris">
                                    Bien: {c.direccion === 'mayor' ? '≥' : '≤'} {formatearMarca(c.objetivo, c.unidad)}
                                  </span>
                                )}
                              </td>
                              <td className={`font-semibold ${cumpleObj === null ? 'text-hueso' : cumpleObj ? 'text-verde' : 'text-ambar'}`}>
                                {c.miMedia !== null ? formatearMarca(c.miMedia, c.unidad) : <span className="text-gris">—</span>}
                              </td>
                              <td className="text-gris">
                                {c.mediaEquipo !== null ? formatearMarca(c.mediaEquipo, c.unidad) : '—'}
                              </td>
                              <td className={`font-semibold ${c.ventaja === null ? 'text-gris' : c.ventaja >= 0 ? 'text-verde' : 'text-ambar'}`}>
                                {difTexto}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-linea pt-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gris">
                      {p.minutos ? `~${p.minutos} min` : p.categoria}
                    </span>
                    {totalSesionesRutina > 0 && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs font-medium text-hueso underline underline-offset-4 hover:text-ambar"
                        onClick={() => setComparando(p)}
                      >
                        <History size={13} aria-hidden />
                        Comparar sesiones ({totalSesionesRutina})
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="btn-icono"
                      title={`Iniciar cronómetro para ${p.nombre}`}
                      aria-label={`Iniciar cronómetro para ${p.nombre}`}
                      onClick={() => setCrono({ rutina: p, segundos: 0, pausado: false })}
                    >
                      <Play size={15} />
                    </button>
                    <button className="btn-gris" onClick={() => setFormSesion({ inicial: p })}>
                      <Plus size={15} />Registrar
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Pique entre compañeros */}
      <section className="grid items-start gap-6 lg:grid-cols-2">
        <div className="carta grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-3xl">Constancia semanal</h2>
              <p className="text-sm text-gris">Sesiones y minutos desde el lunes.</p>
            </div>
            <Trophy size={20} className="shrink-0 text-ambar" aria-hidden />
          </div>

          {constancia.length ? (
            <ol className="grid gap-1">
              {constancia.map((fila, idx) => {
                const soyYo = fila.perfil.id === yo!.id
                return (
                  <li key={fila.perfil.id} className={`flex items-center gap-3 border-l-4 px-3 py-2.5 ${soyYo ? 'border-rojo bg-alza' : 'border-transparent bg-fondo'}`}>
                    <span className={`w-6 shrink-0 pt-0.5 text-center font-titulo text-3xl leading-none font-semibold tabular-nums ${idx === 0 ? 'text-ambar' : 'text-gris'}`}>
                      {idx + 1}
                    </span>
                    <Avatar perfil={fila.perfil} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {fila.perfil.nombre}
                        {soyYo && <span className="font-normal text-gris"> (yo)</span>}
                      </p>
                      <p className="text-xs text-gris">Última: {fechaCorta(fila.ultimaFecha)}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-titulo text-2xl leading-none font-semibold">{fila.sesiones} {fila.sesiones === 1 ? 'sesión' : 'sesiones'}</p>
                      {fila.minutos > 0 && <p className="text-xs text-gris">{fila.minutos} min</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="text-sm text-gris">Nadie ha registrado sesiones esta semana todavía.</p>
          )}
        </div>

        <div className="carta grid gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-3xl">Ranking de marcas</h2>
              <p className="text-sm text-gris">Mejor marca personal por ejercicio.</p>
            </div>
            {opcionesRanking.length > 0 && (
              <select
                className="campo w-auto! max-w-full"
                aria-label="Ejercicio del ranking"
                value={rankActual?.clave ?? ''}
                onChange={(e) => setRankClave(e.target.value)}
              >
                {opcionesRanking.map((o) => (
                  <option key={o.clave} value={o.clave}>{o.etiqueta}</option>
                ))}
              </select>
            )}
          </div>

          {rankActual && marcas.length ? (
            <ol className="grid gap-1">
              {marcas.map((fila, idx) => {
                const soyYo = fila.perfil.id === yo!.id
                return (
                  <li key={fila.perfil.id} className={`flex items-center gap-3 border-l-4 px-3 py-2.5 ${soyYo ? 'border-rojo bg-alza' : 'border-transparent bg-fondo'}`}>
                    <span className={`w-6 shrink-0 pt-0.5 text-center font-titulo text-3xl leading-none font-semibold tabular-nums ${idx === 0 ? 'text-ambar' : 'text-gris'}`}>
                      {idx + 1}
                    </span>
                    <Avatar perfil={fila.perfil} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {fila.perfil.nombre}
                        {soyYo && <span className="font-normal text-gris"> (yo)</span>}
                      </p>
                      <p className="truncate text-xs text-gris">
                        {fechaCorta(fila.fecha)}{fila.notas ? ` · ${fila.notas}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 pt-0.5 font-titulo text-3xl leading-none font-semibold tabular-nums text-hueso">
                      {formatearMarca(fila.valor, rankActual.unidad)}
                    </span>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="text-sm text-gris">Sin marcas todavía en este ejercicio.</p>
          )}
        </div>
      </section>

      {/* Historial reciente */}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl">Últimas sesiones</h2>
          <select className="campo w-auto!" aria-label="Filtrar historial por jugador" value={filtroJugador} onChange={(e) => setFiltroJugador(e.target.value)}>
            <option value="">Todo el equipo</option>
            {db.perfiles.map((p) => (
              <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>
            ))}
          </select>
        </div>

        {!historial.length ? (
          <Vacio accion={<button className="btn-rojo" onClick={() => setFormSesion({})}><Plus size={16} />Registrar primera sesión</button>}>
            Todavía no hay sesiones guardadas con este filtro.
          </Vacio>
        ) : (
          <div className="grid gap-2">
            <ul className="divide-y divide-linea bg-carta px-5">
              {(verTodoHistorial ? historial : historial.slice(0, 5)).map((s) => {
                const perfil = db.perfiles.find((p) => p.id === s.perfil_id)
                const plantilla = plantillas.find((p) => p.id === s.rutina_id)
                const ejs = plantilla ? ejerciciosDePlantilla(plantilla) : []
                const resumenMarcas =
                  ejs.length > 1
                    ? ejs
                        .map((ej) => {
                          const v = valorDeEjercicioEnSesion(s, ej.id)
                          return v !== null ? `${ej.nombre}: ${formatearMarca(v, ej.unidad)}` : null
                        })
                        .filter(Boolean)
                        .join(' · ')
                    : null

                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar perfil={perfil} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{s.nombre_rutina}</p>
                        <p className="truncate text-xs text-gris">
                          {perfil?.nombre ?? 'Jugador'} · {fechaCorta(s.fecha)}
                          {s.minutos ? ` · ${s.minutos} min` : ''}
                          {s.notas ? ` · ${s.notas}` : ''}
                        </p>
                        {resumenMarcas && <p className="mt-0.5 truncate text-xs text-hueso/85">{resumenMarcas}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!resumenMarcas && s.marca !== null && (
                        <span className="ficha font-semibold text-hueso">
                          {formatearMarca(s.marca, s.unidad)}
                        </span>
                      )}
                      {plantilla && (
                        <button
                          type="button"
                          className="btn-gris py-1! text-xs!"
                          onClick={() => setComparando(plantilla)}
                        >
                          <History size={13} aria-hidden />Comparar
                        </button>
                      )}
                      <Borrar que={`sesión de ${s.nombre_rutina}`} alBorrar={() => borrar('sesiones_rutina', s.id)} />
                    </div>
                  </li>
                )
              })}
            </ul>
            {historial.length > 5 && (
              <button
                type="button"
                className="justify-self-start text-sm text-gris hover:text-hueso"
                onClick={() => setVerTodoHistorial((v) => !v)}
              >
                {verTodoHistorial ? 'Ver menos' : `Ver las ${historial.length} sesiones`}
              </button>
            )}
          </div>
        )}
      </section>

      {formSesion && <FormSesionRutina plantillas={plantillas} inicial={formSesion.inicial} minutosIniciales={formSesion.minutos} cerrar={() => setFormSesion(null)} />}
      {formRutina && <FormRutinaEquipo rutina={formRutina === 'nueva' ? undefined : formRutina} cerrar={() => setFormRutina(null)} />}
      {comparando && <ComparativaSesionesRutina plantilla={comparando} cerrar={() => setComparando(null)} />}
    </div>
  )
}
