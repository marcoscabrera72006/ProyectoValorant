import { useState, type ReactNode } from 'react'
import { hsDe, precisionDe } from '../lib/marcador'
import { comparables, promediosDe, ultimasSesiones } from '../lib/sesionAim'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { aISO, fechaCorta, num } from '../lib/util'
import type { ModoBots, SesionAim } from '../types'
import { GraficaLinea } from './GraficaLinea'
import { Vacio } from './ui'

const TODAS = 'todas'
const pct = (n: number) => `${num(n, Number.isInteger(n) ? 0 : 1)} %`
const ms = (n: number) => `${num(n, 0)} ms`
const entero = (n: number) => num(n, 0)

const dia = (s: SesionAim) => fechaCorta(aISO(new Date(s.creado)))
const cuando = (s: SesionAim) => {
  const d = new Date(s.creado)
  return `${dia(s)}, ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
}
const tipo = (s: Pick<SesionAim, 'dificultad' | 'modo' | 'movimiento'>) => `${s.dificultad}${s.modo === 'Flicks' ? (s.movimiento === 'Strafe' ? ' con strafe' : ' sin movimiento') : ''}`

/** Los dos modos, uno al lado del otro. Los tiempos miden cosas distintas, así que se leen pero no se dibujan juntos. */
function Comparacion({ sesiones }: { sesiones: SesionAim[] }) {
  const modos = (['Trigger', 'Flicks'] as const).map((modo) => ({ modo, p: promediosDe(ultimasSesiones(sesiones, modo)) }))
  const barra = (n: number | null) => (n === null ? '–' : (
    <span className="grid gap-1.5">{pct(n)}<span aria-hidden className="block h-1.5 bg-alza"><span className="block h-full bg-rojo" style={{ width: `${n}%` }} /></span></span>
  ))
  const filas: { que: string; ver: (m: (typeof modos)[number]) => ReactNode }[] = [
    { que: 'Sesiones', ver: ({ p }) => p.sesiones },
    { que: 'Precisión', ver: ({ p }) => barra(p.precision) },
    { que: 'HS', ver: ({ p }) => barra(p.hs) },
    { que: 'Tiempo medio', ver: ({ modo, p }) => p.ms === null ? '–' : <>{ms(p.ms)} <span className="block text-sm font-normal text-gris">{modo === 'Trigger' ? 'de reacción' : 'por bot'}</span></> },
    { que: 'Mejor racha', ver: ({ p }) => p.sesiones ? p.racha : '–' },
  ]
  return (
    <div className="grid content-start gap-3">
      <h3 className="text-2xl">Trigger y Flicks, comparados</h3>
      <table className="w-full table-fixed text-left">
        <thead><tr className="border-b border-linea text-sm text-gris"><th scope="col" className="w-28 py-2 font-medium"><span className="sr-only">Medida</span></th>{modos.map(({ modo }) => <th key={modo} scope="col" className="py-2 pr-4 font-medium">{modo}</th>)}</tr></thead>
        <tbody>
          {filas.map(({ que, ver }) => (
            <tr key={que} className="border-b border-linea/50 align-top"><th scope="row" className="py-2.5 pr-3 text-sm font-medium text-gris">{que}</th>{modos.map((m) => <td key={m.modo} className="py-2.5 pr-4 font-semibold tabular-nums">{ver(m)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-gris">Con las últimas sesiones de cada modo, sean de la dificultad que sean.</p>
    </div>
  )
}

function TablaSesiones({ sesiones }: { sesiones: SesionAim[] }) {
  return (
    <details>
      <summary className="w-fit cursor-pointer text-sm text-gris underline underline-offset-4 hover:text-hueso">Ver las sesiones en una tabla</summary>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="group" aria-label="Tabla de sesiones">
        <table className="w-full min-w-3xl text-left text-sm tabular-nums">
          <thead><tr className="border-b border-linea text-gris">{['Cuándo', 'Dificultad', 'Puntos', 'Precisión', 'HS', sesiones[0].modo === 'Trigger' ? 'Reacción' : 'Por bot', 'Racha', 'Mirilla'].map((t) => <th key={t} scope="col" className="py-2 pr-4 font-medium">{t}</th>)}</tr></thead>
          <tbody>
            {[...sesiones].reverse().map((s) => (
              <tr key={s.id} className="border-b border-linea/50">
                <td className="py-2 pr-4 whitespace-nowrap">{cuando(s)}</td>
                <td className="py-2 pr-4">{tipo(s)}</td>
                <td className="py-2 pr-4 font-semibold">{entero(s.puntos)}{!s.completa && <span className="font-normal text-gris"> en {s.duracion} s</span>}</td>
                <td className="py-2 pr-4">{precisionDe(s) === null ? '–' : pct(precisionDe(s)!)}</td>
                <td className="py-2 pr-4">{hsDe(s) === null ? '–' : pct(hsDe(s)!)}</td>
                <td className="py-2 pr-4 whitespace-nowrap">{s.ms_medio === null ? '–' : ms(s.ms_medio)}</td>
                <td className="py-2 pr-4">{s.racha}</td>
                <td className="max-w-40 truncate py-2" title={s.mirilla}>{s.mirilla}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

/** Cómo va cambiando un jugador en Trigger o en Flicks. Todo sale de las sesiones guardadas. */
export function EvolucionAim({ modo }: { modo: ModoBots }) {
  const { db, yo } = useStore()
  const [jugador, setJugador] = useState(yo!.id)
  const [cuales, setCuales] = useState(TODAS)
  const [activa, setActiva] = useState<number | null>(null)
  if (backend.pendientes.has('sesiones_aim')) return null

  const quien = db.perfiles.find((p) => p.id === jugador) ?? yo!
  const suyas = db.sesiones_aim.filter((s) => s.perfil_id === quien.id)
  const delModo = ultimasSesiones(suyas, modo)
  const tipos = delModo.filter((s, i) => delModo.findIndex((o) => comparables(o, s)) === i)
  const elegido = tipos.find((s) => tipo(s) === cuales)
  const sesiones = elegido ? delModo.filter((s) => comparables(s, elegido)) : delModo
  const etiquetas = sesiones.map((s) => `${cuando(s)} · ${tipo(s)}`)
  const extremos = (sesiones.length > 1 ? [sesiones[0], sesiones.at(-1)!] : sesiones).map(dia)
  const comunes = { etiquetas, extremos, activa: activa !== null && activa < sesiones.length ? activa : null, activar: setActiva }
  const mio = quien.id === yo!.id

  return (
    <section className="carta mt-4 grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl">Evolución en {modo}</h2>
          <p className="text-gris">{sesiones.length > 1 ? `Las últimas ${sesiones.length} sesiones, de la más antigua a la más reciente.` : 'Sesión a sesión.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="campo w-auto! max-w-full" aria-label="Ver la evolución de" value={quien.id} onChange={(e) => { setJugador(e.target.value); setCuales(TODAS) }}>
            {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>)}
          </select>
          {tipos.length > 1 && (
            <select className="campo w-auto! max-w-full" aria-label="Qué sesiones ver" value={elegido ? cuales : TODAS} onChange={(e) => setCuales(e.target.value)}>
              <option value={TODAS}>Todas las dificultades</option>
              {tipos.map((s) => <option key={tipo(s)} value={tipo(s)}>{tipo(s)}</option>)}
            </select>
          )}
        </div>
      </div>
      {!sesiones.length ? (
        <Vacio>{mio ? `Todavía no has hecho ninguna sesión de ${modo}. En cuanto termines una, aparecerá aquí.` : `${quien.nombre} todavía no ha hecho ninguna sesión de ${modo}.`}</Vacio>
      ) : (
        <>
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            <GraficaLinea {...comunes} titulo="Precisión" nota="Impactos de cada 100 disparos" valores={sesiones.map(precisionDe)} formato={pct} eje={(n) => `${entero(n)} %`} escala={{ margen: 20, techo: 100 }} />
            <GraficaLinea {...comunes} titulo="HS" nota="Impactos en la cabeza" valores={sesiones.map(hsDe)} formato={pct} eje={(n) => `${entero(n)} %`} escala={{ margen: 20, techo: 100 }} />
            <GraficaLinea {...comunes} titulo={modo === 'Trigger' ? 'Reacción media' : 'Tiempo medio por bot'} nota="Cuanto más abajo, mejor" valores={sesiones.map((s) => s.ms_medio)} formato={ms} eje={entero} escala={{ margen: 90 }} />
            <GraficaLinea {...comunes} titulo="Puntos" nota="Solo las sesiones de 60 segundos" valores={sesiones.map((s) => (s.completa ? s.puntos : null))} formato={entero} eje={entero} escala={{ margen: 600 }} />
          </div>
          <TablaSesiones sesiones={sesiones} />
        </>
      )}
      {suyas.length > 0 && <Comparacion sesiones={suyas} />}
    </section>
  )
}
