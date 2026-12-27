import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { CalendarCheck2, ClipboardList, Crosshair, Download, Flame, Map as MapIcon, Target, TriangleAlert } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { EscudoAnimado } from '../components/EscudoAnimado'
import { FilaPartida } from '../components/FilaPartida'
import { Wordmark } from '../components/Logo'

const ModalImportarPartidas = lazy(() =>
  import('../components/ImportarPartidas').then((m) => ({ default: m.ModalImportarPartidas })),
)
const ModalInformeSemanal = lazy(() =>
  import('../components/ModalInformeSemanal').then((m) => ({ default: m.ModalInformeSemanal })),
)
import { FondoMapa } from '../components/MediaValorant'
import { RSVPBotones } from '../components/RSVP'
import { Avatar, Vacio } from '../components/ui'
import { ANIMOS, DIAS, FRANJAS } from '../data/juego'
import { balance, estadisticas, mediasMapas, proximos } from '../lib/calculos'
import { clasificarPartida } from '../lib/importarPartidas'
import { evaluarObjetivo, textoMeta } from '../lib/objetivos'
import { falloRepetidoEnScrims } from '../lib/stratbook'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, fechaLarga, hoy, lunesDe, num, sumaDias } from '../lib/util'
import type { Stat } from '../types'

const COLOR_ANIMO = ['bg-derrota', 'bg-ambar', 'bg-gris', 'bg-verde', 'bg-oro'] as const
const retraso = (ms: number) => ({ '--retraso': `${ms}ms` }) as CSSProperties

export default function Inicio() {
  const { db, yo } = useStore()
  const [params, setParams] = useSearchParams()
  const [abierta, setAbierta] = useState<string | null>(null)
  const [importando, setImportando] = useState(false)
  const [informe, setInforme] = useState(false)

  useEffect(() => {
    if (params.get('informe') === '1') {
      setInforme(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  const prox = proximos(db.eventos)[0]
  const nombreMapa = (id: string | null) => db.mapas.find((m) => m.id === id)?.nombre

  const statsPorPartida = useMemo(() => {
    const m = new Map<string, Stat[]>()
    for (const s of db.partida_stats) {
      const arr = m.get(s.partida_id) ?? []
      arr.push(s)
      m.set(s.partida_id, arr)
    }
    return m
  }, [db.partida_stats])

  const partidasOrdenadas = useMemo(
    () => [...db.partidas].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado)),
    [db.partidas],
  )
  const ultimas = partidasOrdenadas.slice(0, 4)
  const partidasEquipo = useMemo(
    () => partidasOrdenadas.filter((p) => clasificarPartida(p, statsPorPartida.get(p.id)?.length ?? 0) === 'equipo'),
    [partidasOrdenadas, statsPorPartida],
  )
  const baseRacha = partidasEquipo.length ? partidasEquipo : partidasOrdenadas
  const resumenForma = useMemo(() => balance(baseRacha), [baseRacha])
  const racha5 = baseRacha.slice(0, 5)

  // Mejor hueco de disponibilidad esta semana (de hoy en adelante, prioriza el primero con >= 5 jugadores).
  const mejorHueco = useMemo(() => {
    const hoyIso = hoy()
    const semana = lunesDe(hoyIso)
    const deSemana = db.disponibilidad.filter((d) => d.semana === semana && db.perfiles.some((p) => p.id === d.perfil_id))
    let candidato: { dia: string; franja: string; cuantos: number } | null = null
    for (let dIdx = 0; dIdx < DIAS.length; dIdx++) {
      if (sumaDias(semana, dIdx) < hoyIso) continue
      for (const f of FRANJAS) {
        const clave = `${dIdx}-${f.id}`
        const cuantos = deSemana.filter((d) => d.huecos.includes(clave)).length
        if (cuantos >= 5) return { dia: DIAS[dIdx], franja: f.id, cuantos, hayCinco: true }
        if (cuantos > 0 && (!candidato || cuantos > candidato.cuantos)) {
          candidato = { dia: DIAS[dIdx], franja: f.id, cuantos }
        }
      }
    }
    return candidato ? { ...candidato, hayCinco: false } : null
  }, [db.disponibilidad, db.perfiles])

  // Líder de la semana actual de Aim.
  const liderAim = useMemo(() => {
    const ordenado = [...db.aim_semana].sort((a, b) => b.puntos - a.puntos || b.precision - a.precision)[0]
    if (!ordenado) return null
    const perfil = db.perfiles.find((p) => p.id === ordenado.perfil_id)
    return perfil ? { perfil, puntos: ordenado.puntos } : null
  }, [db.aim_semana, db.perfiles])

  // Objetivos activos del jugador actual (`yo`).
  const misObjetivos = useMemo(() => {
    if (!yo) return []
    return db.objetivos
      .filter((o) => o.perfil_id === yo.id && o.estado === 'Activo')
      .map((o) => ({
        objetivo: o,
        ev: evaluarObjetivo(o, db.registros_objetivo.filter((r) => r.objetivo_id === o.id)),
      }))
      .slice(0, 3)
  }, [db.objetivos, db.registros_objetivo, yo])

  // Top 3 mapas: por winrate real si hay partidas, o por nota del equipo si aún no hay partidas.
  const topMapas = useMemo(() => {
    const stats = estadisticas(db, baseRacha)
    if (stats.mapas.length > 0) {
      return stats.mapas.slice(0, 3).map((m) => ({
        mapa: m.mapa,
        dato: `${num(m.winrate, 0)}%`,
        sub: `${m.ganadas}V / ${m.jugadas - m.ganadas}D`,
        positivo: m.winrate >= 50,
      }))
    }
    return mediasMapas(db).slice(0, 3).map((m) => ({
      mapa: m.mapa,
      dato: num(m.media),
      sub: `${m.votos} ${m.votos === 1 ? 'voto' : 'votos'}`,
      positivo: m.media >= 7,
    }))
  }, [db, baseRacha])

  const patronFallo = useMemo(() => falloRepetidoEnScrims(db.partidas), [db.partidas])
  const ultimaEntrada = useMemo(
    () =>
      db.diario
        .filter((e) => e.publica)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))[0] ?? null,
    [db.diario],
  )

  return (
    <div className="grid gap-8">
      {/* ── Hero: Wordmark EL MELO + Próximo partido + Escudo animado ── */}
      <section className="grid items-center gap-8 border-b border-linea/60 pb-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14">
        <div className="grid gap-6">
          <h1>
            <span className="sr-only">Er Melo</span>
            <Wordmark className="h-auto w-[min(100%,24rem)] sm:w-[min(100%,29rem)] lg:w-[min(100%,33rem)]" destacarM animado />
          </h1>
          {prox ? (
            <div className="hero-tarjeta grid gap-4 border border-linea/70 bg-carta p-5">
              <div>
                <p className="text-sm text-gris">{fechaLarga(prox.fecha)} a las {prox.hora}{nombreMapa(prox.mapa_id) && `, en ${nombreMapa(prox.mapa_id)}`}</p>
                <h2 className="mt-1 text-4xl"><Link to="/calendario" className="hover:underline">{prox.titulo}</Link></h2>
                {prox.foco && <p className="mt-1 text-hueso/90">{prox.foco}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <RSVPBotones evento={prox} />
                <div className="flex flex-wrap gap-2">
                  {prox.mapa_id && nombreMapa(prox.mapa_id) && (
                    <Link to={`/mapas/${prox.mapa_id}?partido=1`} className="btn-gris btn-sm">
                      <MapIcon size={13} aria-hidden />Modo Partido: {nombreMapa(prox.mapa_id)}
                    </Link>
                  )}
                  <Link to="/entrenamiento?ver=aim" className="btn-gris btn-sm">
                    <Crosshair size={13} aria-hidden />Calentar 60 s
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="hero-tarjeta bg-carta">
              <Vacio accion={<Link to="/calendario" className="btn-rojo">Ir al calendario</Link>}>No hay nada en la agenda. Mirad cuándo coincidís cinco y montad un scrim.</Vacio>
            </div>
          )}
        </div>
        <EscudoAnimado className="mx-auto w-44 sm:w-52 lg:mx-0 lg:w-72" />
      </section>

      {/* ── Tira de pulso operativo (4 accesos rápidos con datos reales) ── */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Pulso del equipo">
        <Link
          to="/partidas"
          className="carta tarjeta-sutil subir-suave group grid gap-2 p-4"
          style={retraso(40)}
        >
          <span className="flex items-center justify-between text-xs font-medium text-gris">
            <span>{partidasEquipo.length ? 'Winrate equipo' : 'Winrate global'}</span>
            <Flame size={15} strokeWidth={1.75} className="text-gris" aria-hidden />
          </span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-titulo text-4xl leading-none font-bold tabular-nums">
              {resumenForma.jugadas ? `${num(resumenForma.winrate, 0)}%` : '–'}
            </span>
            {racha5.length > 0 && (
              <span className="flex gap-1" aria-label="Últimos resultados">
                {racha5.map((p) => {
                  const g = p.favor > p.contra
                  const e = p.favor === p.contra
                  return (
                    <span
                      key={p.id}
                      className={`grid size-5 place-items-center text-[10px] font-bold ${
                        g ? 'bg-verde/20 text-verde' : e ? 'bg-ambar/20 text-ambar' : 'bg-derrota/20 text-derrota'
                      }`}
                    >
                      {g ? 'V' : e ? 'E' : 'D'}
                    </span>
                  )
                })}
              </span>
            )}
          </div>
          <span className="truncate text-xs text-gris">
            {resumenForma.jugadas ? `${resumenForma.ganadas}V / ${resumenForma.jugadas - resumenForma.ganadas}D en ${resumenForma.jugadas} part.` : 'Sin partidas aún'}
          </span>
        </Link>

        <Link
          to="/calendario"
          className="carta tarjeta-sutil subir-suave group grid gap-2 p-4"
          style={retraso(90)}
        >
          <span className="flex items-center justify-between text-xs font-medium text-gris">
            <span>Disponibilidad</span>
            <CalendarCheck2 size={15} strokeWidth={1.75} className="text-gris" aria-hidden />
          </span>
          <span className={`truncate font-titulo text-3xl leading-none font-bold ${mejorHueco?.hayCinco ? 'text-verde' : 'text-hueso'}`}>
            {mejorHueco ? `${mejorHueco.dia.slice(0, 3)} · ${mejorHueco.franja}` : 'Sin marcar'}
          </span>
          <span className="truncate text-xs text-gris">
            {mejorHueco
              ? mejorHueco.hayCinco
                ? `Hay equipo (${mejorHueco.cuantos} libres)`
                : `Máximo ${mejorHueco.cuantos} esta semana`
              : 'Marca tus horas esta semana'}
          </span>
        </Link>

        <Link
          to="/entrenamiento?ver=aim"
          className="carta tarjeta-sutil subir-suave group grid gap-2 p-4"
          style={retraso(140)}
        >
          <span className="flex items-center justify-between text-xs font-medium text-gris">
            <span>Líder aim semanal</span>
            <Crosshair size={15} strokeWidth={1.75} className="text-gris" aria-hidden />
          </span>
          <span className="truncate font-titulo text-3xl leading-none font-bold text-hueso">
            {liderAim ? liderAim.perfil.nombre : 'Sin marcas'}
          </span>
          <span className="truncate text-xs text-gris tabular-nums">
            {liderAim ? `${num(liderAim.puntos, 0)} puntos esta semana` : 'Haz 60 s de calentamiento'}
          </span>
        </Link>

        <Link
          to={patronFallo ? '/partidas' : '/entrenamiento?ver=objetivos'}
          className="carta tarjeta-sutil subir-suave group grid gap-2 p-4"
          style={retraso(190)}
        >
          <span className="flex items-center justify-between text-xs font-medium text-gris">
            <span>{patronFallo ? 'Foco en scrims' : 'Tus objetivos'}</span>
            {patronFallo ? <TriangleAlert size={15} strokeWidth={1.75} className="text-ambar" aria-hidden /> : <Target size={15} strokeWidth={1.75} className="text-gris" aria-hidden />}
          </span>
          <span className={`truncate font-titulo text-3xl leading-none font-bold ${patronFallo ? 'text-ambar' : 'text-hueso'}`}>
            {patronFallo
              ? patronFallo.fallo
              : misObjetivos.length
                ? `${misObjetivos.length} ${misObjetivos.length === 1 ? 'activo' : 'activos'}`
                : 'Sin foco'}
          </span>
          <span className="truncate text-xs text-gris">
            {patronFallo
              ? `Repetido en ${patronFallo.seguidos} scrims seguidos`
              : misObjetivos.length
                ? misObjetivos[0].objetivo.titulo
                : 'Añade un objetivo de partida'}
          </span>
        </Link>
      </section>

      {/* ── Cuerpo principal: Últimas partidas (izquierda) + Objetivos y Map Pool (derecha) ── */}
      <div className="grid items-start gap-8 lg:grid-cols-[1.45fr_1fr]">
        <section className="grid gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-3xl">Últimas partidas</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn-gris btn-sm" onClick={() => setInforme(true)}>
                <ClipboardList size={13} aria-hidden />Informe Discord
              </button>
              {backend.importarPartidas && (
                <button type="button" className="btn-gris btn-sm" onClick={() => setImportando(true)}>
                  <Download size={13} />Importar
                </button>
              )}
              <Link to="/partidas" className="pl-1 text-sm text-gris underline underline-offset-4 hover:text-hueso">Ver todas</Link>
            </div>
          </div>
          {ultimas.length ? (
            <ul className="grid gap-2.5">
              {ultimas.map((p) => {
                const stats = [...(statsPorPartida.get(p.id) ?? [])].sort((a, b) => b.k - a.k)
                return (
                  <FilaPartida
                    key={p.id}
                    partida={p}
                    stats={stats}
                    abierta={abierta === p.id}
                    alAlternar={() => setAbierta(abierta === p.id ? null : p.id)}
                  />
                )
              })}
            </ul>
          ) : (
            <Vacio accion={<Link to="/partidas" className="btn-gris">Registrar una partida</Link>}>Aún no hay partidas apuntadas.</Vacio>
          )}
        </section>

        <div className="grid gap-6">
          {/* Tus objetivos activos */}
          <section className="carta grid gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-2xl">Tus objetivos hoy</h2>
              <Link to="/entrenamiento?ver=objetivos" className="text-xs text-gris underline underline-offset-4 hover:text-hueso">Gestionar</Link>
            </div>
            {misObjetivos.length ? (
              <ul className="grid gap-2.5">
                {misObjetivos.map(({ objetivo: o, ev }) => (
                  <li key={o.id} className="grid gap-1.5 border border-linea/45 bg-fondo/60 p-3">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-semibold">{o.titulo}</span>
                      <span className="shrink-0 text-xs font-semibold text-gris tabular-nums">
                        {textoMeta(o.valor_meta, o.unidad, o.direccion, o.metrica)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-carta">
                      <div
                        className={`h-full transition-[width] duration-300 ${ev.listoParaCompletar ? 'bg-verde' : 'bg-rojo'}`}
                        style={{ width: `${ev.porcentaje}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gris tabular-nums">
                      <span>{o.ambito}</span>
                      <span>
                        {o.modo === 'partidas'
                          ? `${ev.cumplidas}/${o.partidas_meta} cumplidas`
                          : `${ev.total}/${o.partidas_meta} partidas`}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gris">
                No tienes objetivos activos ahora mismo.{' '}
                <Link to="/entrenamiento?ver=objetivos" className="text-hueso underline underline-offset-4 hover:text-rojo">
                  Márcate uno
                </Link>{' '}
                para trackear tus próximas rankeds o scrims.
              </p>
            )}
          </section>

          {/* Top 3 Map Pool */}
          <section className="grid gap-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-2xl">Map Pool</h2>
              <Link to="/mapas" className="text-xs text-gris underline underline-offset-4 hover:text-hueso">Ver mapas</Link>
            </div>
            {topMapas.length ? (
              <ul className="grid gap-2">
                {topMapas.map((m) => (
                  <li key={m.mapa.id}>
                    <Link
                      to={`/mapas/${m.mapa.id}`}
                      className="tarjeta-sutil group relative flex items-center justify-between gap-4 overflow-hidden border border-linea/65 bg-carta px-4 py-3 transition-colors"
                    >
                      <FondoMapa nombre={m.mapa.nombre} fila />
                      <span className="relative min-w-0">
                        <span className="block truncate font-titulo text-3xl leading-none font-bold">{m.mapa.nombre}</span>
                        <span className="mt-0.5 block text-xs text-gris">{m.sub}</span>
                      </span>
                      <span className={`relative font-titulo text-3xl leading-none font-bold tabular-nums ${m.positivo ? 'text-verde' : 'text-derrota'}`}>
                        {m.dato}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Vacio accion={<Link to="/mapas" className="btn-gris">Explorar mapas</Link>}>Aún no hay datos de mapas.</Vacio>
            )}
          </section>

          {/* Última nota del diario (solo si existe) */}
          {ultimaEntrada && (() => {
            const animo = ANIMOS[ultimaEntrada.animo - 1] ?? ANIMOS[2]
            const puntoAnimo = COLOR_ANIMO[ultimaEntrada.animo - 1] ?? 'bg-gris'
            return (
              <section className="carta grid gap-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs text-gris">
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <span>Diario · {db.perfiles.find((p) => p.id === ultimaEntrada.perfil_id)?.nombre}, {fechaCorta(ultimaEntrada.fecha)}</span>
                    <span className="inline-flex items-center gap-1 bg-alza px-2 py-0.5 text-[11px] text-hueso/90">
                      <span className={`size-1.5 rounded-full ${puntoAnimo}`} aria-hidden />
                      {animo.texto}
                    </span>
                  </span>
                  <Link to="/diario" className="shrink-0 underline underline-offset-4 hover:text-hueso">Ir al diario</Link>
                </div>
                <h3 className="text-xl break-words">{ultimaEntrada.titulo}</h3>
                <p className="line-clamp-2 text-sm text-hueso/80">{ultimaEntrada.texto}</p>
              </section>
            )
          })()}
        </div>
      </div>

      {/* ── Plantilla en acceso rápido ── */}
      <section className="grid gap-3 border-t border-linea/50 pt-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-2xl">Plantilla</h2>
          <Link to="/equipo" className="text-xs text-gris underline underline-offset-4 hover:text-hueso">Ver equipo</Link>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {[...db.perfiles].sort((a, b) => a.creado.localeCompare(b.creado)).map((p) => (
            <li key={p.id}>
              <Link
                to={`/equipo/${p.id}`}
                className="tarjeta-sutil flex items-center gap-2.5 border border-linea/65 bg-carta px-3 py-2.5 transition-colors"
              >
                <Avatar perfil={p} />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-semibold">{p.nombre}</b>
                  <span className="block truncate text-xs text-gris">{p.rango ?? p.rol_principal}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {importando && (
        <Suspense fallback={null}>
          <ModalImportarPartidas cerrar={() => setImportando(false)} />
        </Suspense>
      )}
      {informe && (
        <Suspense fallback={null}>
          <ModalInformeSemanal cerrar={() => setInforme(false)} />
        </Suspense>
      )}
    </div>
  )
}
