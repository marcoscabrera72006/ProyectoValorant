import { lazy, Suspense, useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORIAS, DIAS } from '../data/juego'
import { CONSTANCIA, NIVELES, REGLAS_XP } from '../data/niveles'
import { actividadDe, cuenta, enRutinas, periodos, primerDia, progresoDe, type Actividad, type Escala, type Periodo, type Progreso } from '../lib/progreso'
import { useStore } from '../lib/store'
import { deISO, hoy, lunesDe, num, sumaDias } from '../lib/util'
import type { Perfil } from '../types'
import { ModalCosmeticos } from './CosmeticosPerfil'
import type { FilaGrafica } from './GraficasEntreno'
import { BarraNivel, EmblemaNivel, InsigniaNivel } from './InsigniaNivel'
import { PanelCompeticion } from './PanelCompeticion'
import { Pestanas, Vacio } from './ui'

// Aparte para que la librería de gráficas solo se descargue al abrir esta pestaña.
const GraficaEntreno = lazy(() => import('./GraficasEntreno').catch(() => ({
  default: () => <Vacio accion={<button className="btn-gris" onClick={() => location.reload()}>Recargar</button>}>No se ha podido abrir esta gráfica. Recarga la página y prueba otra vez.</Vacio>,
})))

const EQUIPO = 'equipo'
const fecha = (iso: string, opciones: Intl.DateTimeFormatOptions) => deISO(iso).toLocaleDateString('es-ES', opciones)

function rotulo(escala: Escala, p: Periodo): Pick<FilaGrafica, 'nombre' | 'largo'> {
  if (escala === 'mes') return { nombre: fecha(p.desde, { month: 'short' }), largo: fecha(p.desde, { month: 'long', year: 'numeric' }) }
  const corta = (iso: string) => fecha(iso, { day: 'numeric', month: 'short' })
  return { nombre: corta(p.desde), largo: `Del ${corta(p.desde)} al ${corta(p.hasta)}` }
}

/** Los siete días de esta semana, con los entrenados rellenos. */
function Semana({ dias, tono }: { dias: string[]; tono: string }) {
  const lunes = lunesDe(hoy())
  const semana = DIAS.map((nombre, i) => ({ nombre, dia: sumaDias(lunes, i) })).map((d) => ({ ...d, hecho: dias.includes(d.dia) }))
  const n = semana.filter((d) => d.hecho).length
  return (
    <div className="grid gap-2">
      <p className="text-sm"><b>{n === 1 ? '1 día entrenado' : `${n} días entrenados`} esta semana.</b> <span className="text-gris">Con {CONSTANCIA[1].dias} ganas {CONSTANCIA[1].xp} XP; con {CONSTANCIA[0].dias}, {CONSTANCIA[0].xp}.</span></p>
      <ol className="flex gap-1.5">
        {semana.map((d) => (
          <li key={d.dia} className={`grid size-9 place-items-center text-sm font-semibold ${d.hecho ? `${tono} bg-current` : 'bg-alza text-gris'} ${d.dia === hoy() ? 'outline-2 outline-offset-2 outline-hueso' : ''}`}>
            <span aria-hidden className={d.hecho ? 'text-fondo' : ''}>{d.hecho ? <Check size={18} strokeWidth={3} /> : d.nombre === 'Miércoles' ? 'X' : d.nombre[0]}</span>
            <span className="sr-only">{d.nombre}: {d.hecho ? 'entrenado' : 'sin entrenar'}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function TarjetaNivel({ progreso, dias, mio, alPersonalizar }: { progreso: Progreso; dias: string[]; mio: boolean; alPersonalizar: () => void }) {
  const { nivel, siguiente, xp, falta } = progreso
  return (
    <section className="carta grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-10">
      <div className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <EmblemaNivel nivel={nivel} tamano="lg" />
            <div className="min-w-0">
              <h2 className="text-4xl sm:text-5xl">{nivel.nombre}</h2>
              <p className="text-gris">{nivel.frase}</p>
            </div>
          </div>
          {mio && (
            <button type="button" className="btn-gris" onClick={alPersonalizar}>
              <Sparkles size={16} className="text-ambar" />Personalizar perfil
            </button>
          )}
        </div>
        <div className="grid gap-2">
          <BarraNivel progreso={progreso} gruesa />
          <p className="flex flex-wrap justify-between gap-x-4 text-sm">
            <b className="tabular-nums">{num(xp, 0)} XP</b>
            <span className="text-gris">{siguiente ? `Faltan ${num(falta, 0)} XP para ${siguiente.nombre}: ${enRutinas(falta)}, por ejemplo.` : 'No hay nada por encima. Ahora toca aguantarlo.'}</span>
          </p>
        </div>
      </div>
      <Semana dias={dias} tono={nivel.tono} />
    </section>
  )
}

function Clasificacion({ jugadores, yoId }: { jugadores: { perfil: Perfil; progreso: Progreso }[]; yoId: string }) {
  return (
    <section className="carta grid content-start gap-4">
      <div>
        <h2 className="text-3xl">Quién manda entrenando</h2>
        <p className="text-gris">Pulsa en alguien para ver sus gráficas.</p>
      </div>
      <ol className="grid gap-1">
        {jugadores.map(({ perfil, progreso }) => (
          <li key={perfil.id}>
            <Link to={`/entrenamiento?ver=progreso&jugador=${perfil.id}`}
              className={`grid gap-2 border-l-4 px-3 py-2.5 hover:bg-alza ${perfil.id === yoId ? 'border-rojo bg-alza' : 'border-transparent bg-fondo'}`}>
              <span className="truncate font-semibold">{perfil.nombre}{perfil.id === yoId && <span className="font-normal text-gris"> (yo)</span>}</span>
              <InsigniaNivel progreso={progreso} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Escalera({ xp, mio }: { xp: number | null; mio: boolean }) {
  const actual = xp === null ? -1 : NIVELES.findLastIndex((n) => xp >= n.xp)
  return (
    <section className="carta grid content-start gap-4">
      <div>
        <h2 className="text-3xl">Los rangos</h2>
        <p className="text-sm text-gris">Cada rango desbloquea títulos, marcos y chapas permanentes para tu perfil.</p>
      </div>
      <ol className="grid gap-1">
        {NIVELES.map((n, i) => (
          <li key={n.nombre} aria-current={i === actual || undefined} className={`flex items-center gap-3 px-3 py-2.5 ${i === actual ? 'bg-alza' : 'bg-fondo'}`}>
            <EmblemaNivel nivel={n} />
            <div className="min-w-0 flex-1">
              <p className="font-titulo text-2xl leading-none font-semibold">{n.nombre}</p>
              <p className="text-sm text-gris">{n.frase}</p>
            </div>
            <p className="shrink-0 text-right text-sm tabular-nums">
              {num(n.xp, 0)} XP
              <span className="block text-gris">{i === actual ? (mio ? 'Aquí estás' : 'Aquí está') : n.xp ? enRutinas(n.xp) : 'De salida'}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function ComoSeGana({ progreso, mio }: { progreso: Progreso | null; mio: boolean }) {
  return (
    <section className="carta grid content-start gap-4">
      <h2 className="text-3xl">Cómo se gana XP</h2>
      <ul className="grid gap-1">
        {REGLAS_XP.map((r) => (
          <li key={r.fuente} className="flex items-start gap-4 bg-fondo px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.que}: {r.valor}</p>
              <p className="text-sm text-gris">{r.detalle}</p>
            </div>
            {progreso && <p className="shrink-0 text-right text-sm text-gris">{mio ? 'Llevas' : 'Lleva'}<span className="block font-semibold text-hueso tabular-nums">{num(progreso.desglose[r.fuente], 0)} XP</span></p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ProgresoEntreno() {
  const { db, yo } = useStore()
  const [params, setParams] = useSearchParams()
  const [vista, setVista] = useState<'rango' | 'recompensas'>(() => (params.get('ver') === 'liga' ? 'recompensas' : 'rango'))
  const [escala, setEscala] = useState<Escala>('semana')
  const [abriendoCosm, setAbriendoCosm] = useState(false)

  const pedido = params.get('jugador')
  const elegido = pedido === EQUIPO ? null : db.perfiles.find((p) => p.id === pedido) ?? yo!

  const todos = db.perfiles.map((perfil) => ({ perfil, progreso: progresoDe(db, perfil.id), actividad: actividadDe(db, perfil.id) }))
  const suyo = elegido && todos.find((j) => j.perfil.id === elegido.id)!
  const vistos: Actividad[] = suyo ? [suyo.actividad] : todos.map((j) => j.actividad)
  const ps = periodos(escala, primerDia(todos.map((j) => j.actividad)))
  const tramo: Periodo = { desde: ps[0].desde, hasta: ps.at(-1)!.hasta }
  const deTiempo = ps.map((p): FilaGrafica => ({ clave: p.desde, ...rotulo(escala, p), ...cuenta(vistos, p) }))
  const deCategoria = CATEGORIAS.map((c): FilaGrafica => {
    const pendientes = vistos.reduce((n, a) => n + a.pendientes[c], 0)
    return { clave: c, nombre: c, nota: pendientes ? `${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}` : undefined, ...cuenta(vistos, tramo, c) }
  })
  const deJugador = todos.map((j): FilaGrafica => ({ clave: j.perfil.id, nombre: j.perfil.nombre, ...cuenta([j.actividad], tramo) }))
    .sort((a, b) => b.sesiones - a.sesiones || b.objetivos - a.objetivos)
  const sinNada = (filas: FilaGrafica[]) => filas.every((f) => !f.sesiones && !f.objetivos && !f.nota)
  const quien = !suyo ? 'Nadie ha entrenado' : suyo.perfil.id === yo!.id ? 'No has entrenado' : `${suyo.perfil.nombre} no ha entrenado`
  const vacio = <Vacio>{quien} en estas fechas. La gráfica arranca con la primera rutina, objetivo o partida de aim.</Vacio>
  const cuando = escala === 'semana' ? 'semana a semana' : 'mes a mes'

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          nombre="Vista de progreso"
          valor={vista}
          cambiar={setVista}
          opciones={[
            { v: 'rango', t: 'Rango y gráficas' },
            { v: 'recompensas', t: 'Recompensas y perfil' },
          ]}
        />

        {vista === 'rango' && (
          <select
            className="campo w-auto! max-w-full"
            aria-label="Ver progreso de"
            value={suyo?.perfil.id ?? EQUIPO}
            onChange={(e) => setParams({ ver: 'progreso', jugador: e.target.value }, { replace: true })}
          >
            <option value={EQUIPO}>Todo el equipo (comparativa)</option>
            {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>)}
          </select>
        )}
      </div>

      {vista === 'recompensas' ? (
        <PanelCompeticion />
      ) : (
        <div className="grid gap-6">
          {suyo && (
            <TarjetaNivel
              progreso={suyo.progreso}
              dias={suyo.actividad.dias}
              mio={suyo.perfil.id === yo!.id}
              alPersonalizar={() => setAbriendoCosm(true)}
            />
          )}

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-3xl">{suyo ? `Gráficas de ${suyo.perfil.nombre}` : 'Gráficas del equipo'}</h2>
              <p className="text-sm text-gris">Cuenta cada día con rutina, objetivo, aim o entreno en equipo.</p>
            </div>
            <Pestanas nombre="Agrupar" valor={escala} cambiar={setEscala} opciones={[{ v: 'semana', t: 'Por semanas' }, { v: 'mes', t: 'Por meses' }]} />
          </div>

          <Suspense fallback={<div className="carta grid h-80 place-items-center text-gris" aria-busy>Cargando las gráficas…</div>}>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {!suyo && (
                <>
                  <Clasificacion yoId={yo!.id} jugadores={[...todos].sort((a, b) => b.progreso.xp - a.progreso.xp)} />
                  <GraficaEntreno titulo="Uno a uno" texto={`Lo que ha hecho cada uno en ${escala === 'semana' ? 'estas semanas' : 'estos meses'}.`} primera="Jugador" forma="tumbadas" filas={deJugador} vacio={sinNada(deJugador) ? vacio : null} />
                </>
              )}
              <GraficaEntreno titulo="Constancia" texto={suyo ? `Sesiones y metas superadas, ${cuando}.` : `Todos sumados, ${cuando}.`} primera={escala === 'semana' ? 'Semana' : 'Mes'} forma="columnas" filas={deTiempo} vacio={sinNada(deTiempo) ? vacio : null} />
              <GraficaEntreno titulo="Por tipo" texto="El aim y las rutinas de práctica cuentan en Mecánica/Aim." primera="Tipo" forma="tumbadas" filas={deCategoria} vacio={sinNada(deCategoria) ? vacio : null} />
            </div>
          </Suspense>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Escalera xp={suyo?.progreso.xp ?? null} mio={suyo?.perfil.id === yo!.id} />
            <ComoSeGana progreso={suyo?.progreso ?? null} mio={suyo?.perfil.id === yo!.id} />
          </div>
        </div>
      )}

      {abriendoCosm && <ModalCosmeticos perfil={yo!} cerrar={() => setAbriendoCosm(false)} />}
    </div>
  )
}
