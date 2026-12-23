import { Check } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DIAS } from '../data/juego'
import { CONSTANCIA, NIVELES, REGLAS_XP } from '../data/niveles'
import { actividadDe, enRutinas, progresoDe, type Progreso } from '../lib/progreso'
import { useStore } from '../lib/store'
import { hoy, lunesDe, num, sumaDias } from '../lib/util'
import type { Perfil } from '../types'
import { BarraNivel, EmblemaNivel, InsigniaNivel } from './InsigniaNivel'
import { PremiosPorReclamar } from './Premios'
import { SemanaDeAim } from './SemanaAim'

const EQUIPO = 'equipo'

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

function TarjetaNivel({ progreso, dias }: { progreso: Progreso; dias: string[] }) {
  const { nivel, siguiente, xp, falta } = progreso
  return (
    <section className="carta grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-10">
      <div className="grid min-w-0 gap-4">
        <div className="flex items-center gap-4">
          <EmblemaNivel nivel={nivel} tamano="lg" />
          <div className="min-w-0">
            <h2 className="text-4xl sm:text-5xl">{nivel.nombre}</h2>
            <p className="text-gris">{nivel.frase}</p>
          </div>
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

function ClasificacionXP({ jugadores, yoId }: { jugadores: { perfil: Perfil; progreso: Progreso }[]; yoId: string }) {
  return (
    <section className="carta grid content-start gap-4">
      <div>
        <h2 className="text-3xl">Ranking de XP del equipo</h2>
        <p className="text-sm text-gris">Pulsa en alguien para ver su desglose de XP y rango.</p>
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
        <p className="text-sm text-gris">Tu rango sube con tus rutinas, objetivos, fallos corregidos y aim.</p>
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

/** Vista unificada de Rango de entreno (XP), clasificación semanal y premios para la vitrina. */
export function ProgresoEntreno() {
  const { db, yo } = useStore()
  const [params, setParams] = useSearchParams()

  const pedido = params.get('jugador')
  const elegido = pedido === EQUIPO ? null : db.perfiles.find((p) => p.id === pedido) ?? yo!

  const todos = db.perfiles.map((perfil) => ({ perfil, progreso: progresoDe(db, perfil.id), actividad: actividadDe(db, perfil.id) }))
  const suyo = elegido && todos.find((j) => j.perfil.id === elegido.id)!

  return (
    <div className="grid gap-6">
      <PremiosPorReclamar />

      {/* 1. Tu rango y XP */}
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            className="campo w-auto! max-w-full"
            aria-label="Ver rango y XP de"
            value={suyo?.perfil.id ?? EQUIPO}
            onChange={(e) => setParams({ ver: 'progreso', jugador: e.target.value }, { replace: true })}
          >
            <option value={EQUIPO}>Ranking de XP del equipo</option>
            {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>)}
          </select>
          <Link to={`/equipo/${yo!.id}`} className="text-sm text-gris underline underline-offset-4 hover:text-hueso">
            Equipar mis premios en mi perfil
          </Link>
        </div>

        {suyo ? (
          <TarjetaNivel progreso={suyo.progreso} dias={suyo.actividad.dias} />
        ) : (
          <ClasificacionXP yoId={yo!.id} jugadores={[...todos].sort((a, b) => b.progreso.xp - a.progreso.xp)} />
        )}
      </div>

      {/* 2. Semana de aim y premios semanales */}
      <SemanaDeAim ocultarReclamar />

      {/* 3. Escalera de rangos y desglose de XP */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Escalera xp={suyo?.progreso.xp ?? null} mio={suyo?.perfil.id === yo!.id} />
        <ComoSeGana progreso={suyo?.progreso ?? null} mio={suyo?.perfil.id === yo!.id} />
      </div>
    </div>
  )
}
