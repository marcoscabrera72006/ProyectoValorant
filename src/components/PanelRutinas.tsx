import { useEffect, useMemo, useState } from 'react'
import { Flame, History, Pause, Play, Plus, Square, Trophy } from 'lucide-react'
import { XP } from '../data/niveles'
import type { PlantillaRutina } from '../data/rutinasEntreno'
import {
  combinarPlantillas,
  comparativaRutina,
  ejerciciosDePlantilla,
  formatearMarca,
  rankingConstanciaSemanal,
  rankingPorEjercicio,
  resumenSemanalJugador,
  sesionesDeRutinaOrdenadas,
  valorDeEjercicioEnSesion,
} from '../lib/rutinasEntreno'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, hoy, uid } from '../lib/util'
import type { DireccionMetrica, RutinaEquipo } from '../types'
import { ComparativaSesionesRutina } from './ComparativaSesionesRutina'
import { FormRutinaEquipo } from './FormRutinaEquipo'
import { FormSesionRutina } from './FormSesionRutina'
import { HojaRutinaPersonalizada } from './HojaRutinaPersonalizada'
import { MiNivel } from './MiNivel'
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
  const { db, yo, crear, borrar, avisar } = useStore()
  const hoyIso = hoy()

  const plantillas = useMemo(() => combinarPlantillas(db.rutinas_equipo), [db.rutinas_equipo])
  const personalizadas = useMemo(() => plantillas.filter((p) => p.esEquipo), [plantillas])
  const ejerciciosBase = useMemo(() => plantillas.filter((p) => !p.esEquipo), [plantillas])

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
  const [rapido, setRapido] = useState<Record<string, string>>({})
  const [guardandoId, setGuardandoId] = useState<string | null>(null)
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

  const guardarBaseRapido = async (p: PlantillaRutina) => {
    if (guardandoId) return
    const texto = (rapido[p.id] ?? '').trim()
    const valor = Number(texto)
    if (!texto || !Number.isFinite(valor)) {
      avisar(`Escribe tu marca en ${p.nombre}.`, true)
      return
    }
    setGuardandoId(p.id)
    const ok = await crear('sesiones_rutina', {
      id: uid(),
      perfil_id: yo!.id,
      rutina_id: p.id,
      nombre_rutina: p.nombre,
      fecha: hoyIso,
      minutos: p.minutos,
      marca: valor,
      unidad: p.unidad,
      direccion: p.direccion,
      notas: '',
      creado: new Date().toISOString(),
    })
    setGuardandoId(null)
    if (ok) {
      setRapido((prev) => ({ ...prev, [p.id]: '' }))
      avisar(`${p.nombre}: ${formatearMarca(valor, p.unidad)} (+${XP.rutina} XP)`)
    }
  }

  const faltaSql = backend.pendientes.has('sesiones_rutina') || backend.pendientes.has('rutinas_equipo')

  return (
    <div className="grid gap-6">
      <MiNivel />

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

      {/* Resumen personal + botón crear personalizada */}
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
          <button className="btn-rojo" onClick={() => setFormRutina('nueva')}>
            <Plus size={16} />Publicar rutina para el equipo
          </button>
          <button className="btn-gris" onClick={() => setFormSesion({})}>
            <Plus size={16} />Sesión libre
          </button>
        </div>
      </section>

      {/* 1. Rutinas publicadas por el equipo en formato hoja */}
      {personalizadas.length > 0 && (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-3xl">Rutinas del equipo</h2>
            <p className="text-sm text-gris">Publicadas para que las haga todo el equipo: rellena tus huecos y compara con los compis.</p>
          </div>

          {personalizadas.map((p) => {
            const plantillaEquipo = db.rutinas_equipo.find((r) => r.id === p.id)
            if (!plantillaEquipo) return null
            return (
              <HojaRutinaPersonalizada
                key={p.id}
                plantilla={p}
                rutinaEquipo={plantillaEquipo}
                alEditar={() => setFormRutina(plantillaEquipo)}
                alIniciarCrono={() => setCrono({ rutina: p, segundos: 0, pausado: false })}
                alVerTodas={() => setComparando(p)}
              />
            )
          })}
        </section>
      )}

      {/* 2. Ejercicios base en una sola hoja de filas */}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-3xl">Ejercicios sueltos</h2>
          <p className="text-sm text-gris">Escribe el resultado en el hueco y pulsa + (también suma los de tus rutinas personalizadas).</p>
        </div>

        <div className="bg-carta">
          <div className="hidden grid-cols-[minmax(170px,1.2fr)_minmax(190px,1.5fr)_auto_84px_84px_auto] items-center gap-3 border-b border-linea px-5 py-2.5 text-xs font-semibold text-gris uppercase lg:grid">
            <span>Ejercicio</span>
            <span>Últimas marcas</span>
            <span>Apuntar</span>
            <span className="text-right">Tu media</span>
            <span className="text-right">Equipo</span>
            <span className="sr-only">Acciones</span>
          </div>

          <ul className="divide-y divide-linea">
            {ejerciciosBase.map((p) => {
              const comp = comparativaRutina(db.sesiones_rutina, db.rutinas_equipo, p, yo!.id)[0]
              const misSesiones = sesionesDeRutinaOrdenadas(db.sesiones_rutina, p.id, yo!.id)
              const ultimas4 = misSesiones.slice(-4)
              const totalSesiones = db.sesiones_rutina.filter((s) => s.rutina_id === p.id).length

              return (
                <li
                  key={p.id}
                  className="grid items-center gap-3 px-5 py-3 transition-colors hover:bg-alza/40 lg:grid-cols-[minmax(170px,1.2fr)_minmax(190px,1.5fr)_auto_84px_84px_auto]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-hueso">{p.nombre}</p>
                    <p className="text-xs text-gris">
                      {p.minutos ? `~${p.minutos} min` : p.categoria} · {p.direccion === 'mayor' ? 'Más es mejor' : 'Menos tiempo'}
                    </p>
                  </div>

                  {/* Últimas marcas como casillas en fila */}
                  <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                    {ultimas4.length ? (
                      ultimas4.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setComparando(p)}
                          title={`${fechaCorta(s.fecha)} · Pulsa para ver todas`}
                          className="h-8 min-w-11 border border-linea bg-fondo px-2 text-xs font-semibold text-hueso hover:border-hueso"
                        >
                          {s.marca !== null ? s.marca.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : '—'}
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-gris">Sin marcas</span>
                    )}
                  </div>

                  {/* Hueco inline para apuntar rápido */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      void guardarBaseRapido(p)
                    }}
                    className="flex items-center"
                  >
                    <input
                      type="number"
                      step="any"
                      className="h-8 w-16 border border-linea bg-fondo px-2 text-center text-xs text-hueso placeholder:text-gris focus:border-hueso focus:outline-none"
                      value={rapido[p.id] ?? ''}
                      onChange={(e) => setRapido((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder={p.unidad || 'dato'}
                      aria-label={`Nuevo resultado en ${p.nombre}`}
                    />
                    <button
                      type="submit"
                      disabled={guardandoId === p.id}
                      title={`Guardar marca (+${XP.rutina} XP)`}
                      aria-label={`Guardar en ${p.nombre}`}
                      className="grid size-8 place-items-center bg-rojo text-hueso hover:brightness-110"
                    >
                      <Plus size={15} />
                    </button>
                  </form>

                  <p className="flex items-baseline justify-between gap-2 text-sm font-semibold tabular-nums text-hueso lg:block lg:text-right">
                    <span className="text-xs font-normal text-gris lg:hidden">Tu media</span>
                    <span>{comp?.miMedia != null ? formatearMarca(comp.miMedia, p.unidad) : <span className="text-gris">—</span>}</span>
                  </p>

                  <p className="flex items-baseline justify-between gap-2 text-sm tabular-nums text-gris lg:block lg:text-right">
                    <span className="text-xs lg:hidden">Equipo</span>
                    <span>{comp?.mediaEquipo != null ? formatearMarca(comp.mediaEquipo, p.unidad) : '—'}</span>
                  </p>

                  <div className="-mr-2 flex items-center justify-end">
                    {totalSesiones > 0 && (
                      <button
                        type="button"
                        className="btn-icono"
                        title={`Comparar sesiones (${totalSesiones})`}
                        aria-label={`Comparar sesiones de ${p.nombre}`}
                        onClick={() => setComparando(p)}
                      >
                        <History size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-icono"
                      title={`Iniciar cronómetro para ${p.nombre}`}
                      aria-label={`Iniciar cronómetro para ${p.nombre}`}
                      onClick={() => setCrono({ rutina: p, segundos: 0, pausado: false })}
                    >
                      <Play size={15} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* 3. Pique entre compañeros */}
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

      {/* 4. Historial reciente */}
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
