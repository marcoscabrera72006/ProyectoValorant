import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { MERITOS_3D, NOMBRE_MODO } from '../data/entreno3d'
import { MAPS_3D } from '../data/maps3d'
import { XP } from '../data/niveles'
import { hsDe } from '../lib/marcador'
import { disparosDe, ganadasDe, limpiosDe, meritos3D, mismaZona, resumen3D, type ZonaElegida } from '../lib/sesion3d'
import { daXP } from '../lib/sesionAim'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { aISO, fechaCorta, mmss, num } from '../lib/util'
import type { Sesion3D } from '../types'
import { GraficaLinea } from './GraficaLinea'
import { Vacio } from './ui'

const pct = (n: number) => `${num(n, Number.isInteger(n) ? 0 : 1)} %`
const oGuion = (n: number | null, formato: (n: number) => string) => (n === null ? '–' : formato(n))
const s1 = (ms: number) => `${num(ms / 1000, 1)} s`
const nombreZona = (z: ZonaElegida) => `${MAPS_3D[z.mapa]?.name ?? z.mapa} ${z.site}, ${NOMBRE_MODO[z.modo]}`
const cuando = (s: Sesion3D) => {
  const d = new Date(s.creado)
  return `${fechaCorta(aISO(d))}, ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
}

/** Lo que se ha hecho en la última zona, al salir del entrenador. */
export function ResumenSesion3D({ sesion: s, guardada, sinTabla, reintentar }: { sesion: Sesion3D; guardada: boolean; sinTabla: boolean; reintentar: () => void }) {
  const retake = s.modo === 'retake'
  const logrados = meritos3D(s)
  const metas = [
    { clave: 'hs' as const, t: `${MERITOS_3D.hs} % de HS o más` },
    { clave: 'limpios' as const, t: `${MERITOS_3D.limpios} % de disparos limpios o más` },
    { clave: 'rondas' as const, t: `${MERITOS_3D.rondas} rondas o más en Combate, ganando el ${MERITOS_3D.ganadas} %` },
  ]
  const datos: [string, string][] = [
    ['Tiempo', mmss(s.duracion)], [retake ? 'Retakes ganados' : 'Zonas limpias', `${s.ganadas} de ${s.rondas}`], ['La más rápida', oGuion(s.ms_mejor, s1)],
    ['HS', oGuion(hsDe(s), pct)], ['Disparos limpios', oGuion(limpiosDe(s), pct)], ['Bots abatidos', String(s.bajas)],
  ]
  return (
    <section className="carta grid gap-5 border-l-4 border-l-verde" aria-live="polite" data-resumen-3d>
      <div>
        <p className="text-sm text-gris">Última sesión</p>
        <h2 className="text-4xl">{nombreZona(s)}</h2>
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        {datos.map(([k, v]) => <div key={k}><dt className="text-sm text-gris">{k}</dt><dd className="font-titulo text-3xl leading-none font-semibold tabular-nums">{v}</dd></div>)}
      </dl>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {daXP(s) ? (
          <>
            {metas.map(({ clave, t }) => {
              const si = logrados.includes(clave)
              return <span key={clave} className={`flex items-center gap-1.5 ${si ? 'text-verde' : 'text-gris'}`}>{si ? <Check size={16} aria-label="Conseguida:" /> : <X size={16} aria-label="Sin conseguir:" />}{t}</span>
            })}
            <span><b>{XP.aim + logrados.length * XP.meritoAim} XP</b> <span className="text-gris">si está entre tus {XP.aimDia} mejores de aim de hoy.</span></span>
          </>
        ) : <span className="text-gris">Sin XP: hacen falta 60 segundos y 10 disparos en la misma zona.</span>}
      </div>
      {sinTabla ? <p className="text-sm text-ambar">Se queda en este navegador: falta crear su tabla en Supabase. En cuanto esté, se sube sola.</p>
        : !guardada && <p className="text-sm text-ambar">Todavía sin guardar. <button className="underline underline-offset-4" onClick={reintentar}>Reintentar</button></p>}
    </section>
  )
}

/** Cómo va cada zona: gráficas de la elegida y una tabla con todas. */
export function Evolucion3D({ zona }: { zona: ZonaElegida }) {
  const { db, yo } = useStore()
  const [jugador, setJugador] = useState(yo!.id)
  const [activa, setActiva] = useState<number | null>(null)
  if (backend.pendientes.has('sesiones_3d')) return (
    <Vacio>Las sesiones del entrenador 3D todavía no se pueden guardar: falta crear su tabla en Supabase. Puedes entrenar igualmente.</Vacio>
  )
  const quien = db.perfiles.find((p) => p.id === jugador) ?? yo!
  const suyas = db.sesiones_3d.filter((s) => s.perfil_id === quien.id).sort((a, b) => a.creado.localeCompare(b.creado))
  const sesiones = suyas.filter((s) => mismaZona(s, zona))
  const zonas = suyas.filter((s, i) => suyas.findIndex((o) => mismaZona(o, s)) === i)
    .map((s) => ({ zona: { mapa: s.mapa, site: s.site, modo: s.modo }, r: resumen3D(suyas.filter((o) => mismaZona(o, s))) }))
    .sort((a, b) => nombreZona(a.zona).localeCompare(nombreZona(b.zona)))
  const comunes = {
    etiquetas: sesiones.map((s) => `${cuando(s)} · ${s.combate ? `Combate, ${s.dificultad.toLowerCase()}` : 'Chill'}`),
    extremos: (sesiones.length > 1 ? [sesiones[0], sesiones.at(-1)!] : sesiones).map((s) => fechaCorta(aISO(new Date(s.creado)))),
    activa: activa !== null && activa < sesiones.length ? activa : null, activar: setActiva,
  }
  const retake = zona.modo === 'retake'
  return (
    <section className="carta grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl">Evolución en {nombreZona(zona)}</h2>
          <p className="text-gris">{sesiones.length > 1 ? `Las últimas ${sesiones.length} sesiones, de la más antigua a la más reciente.` : 'Sesión a sesión, solo en esta zona.'}</p>
        </div>
        <select className="campo w-auto! max-w-full" aria-label="Ver la evolución de" value={quien.id} onChange={(e) => setJugador(e.target.value)}>
          {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>)}
        </select>
      </div>
      {!sesiones.length ? <Vacio>{quien.id === yo!.id ? 'Todavía no has entrenado esta zona. En cuanto salgas de una sesión, aparecerá aquí.' : `${quien.nombre} todavía no ha entrenado esta zona.`}</Vacio> : (
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <GraficaLinea {...comunes} titulo="HS" nota="Impactos en la cabeza" valores={sesiones.map(hsDe)} formato={pct} eje={(n) => `${num(n, 0)} %`} escala={{ margen: 20, techo: 100 }} />
          <GraficaLinea {...comunes} titulo="Disparos limpios" nota="Sin error azul, parado al disparar" valores={sesiones.map(limpiosDe)} formato={pct} eje={(n) => `${num(n, 0)} %`} escala={{ margen: 20, techo: 100 }} />
          <GraficaLinea {...comunes} titulo={retake ? 'Tiempo por retake ganado' : 'Tiempo por zona limpia'} nota="Cuanto más abajo, mejor" valores={sesiones.map((s) => (s.ms_medio === null ? null : s.ms_medio / 1000))} formato={(n) => `${num(n, 1)} s`} eje={(n) => num(n, 0)} escala={{ margen: 6 }} />
          <GraficaLinea {...comunes} titulo={retake ? 'Retakes ganados' : 'Zonas limpias'} nota="De cada 100 rondas" valores={sesiones.map(ganadasDe)} formato={pct} eje={(n) => `${num(n, 0)} %`} escala={{ margen: 20, techo: 100 }} />
        </div>
      )}
      {zonas.length > 0 && (
        <div className="grid gap-3">
          <h3 className="text-2xl">Todas las zonas</h3>
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Tabla de zonas">
            <table className="w-full min-w-2xl text-left text-sm tabular-nums">
              <thead><tr className="border-b border-linea text-gris">{['Zona', 'Sesiones', 'Tiempo', 'HS', 'Limpios', 'Rondas ganadas', 'La más rápida'].map((t) => <th key={t} scope="col" className="py-2 pr-4 font-medium">{t}</th>)}</tr></thead>
              <tbody>
                {zonas.map(({ zona: z, r }) => (
                  <tr key={nombreZona(z)} className={`border-b border-linea/50 ${mismaZona(z, zona) ? 'bg-alza' : ''}`}>
                    <th scope="row" className="py-2 pr-4 font-semibold">{nombreZona(z)}</th>
                    <td className="py-2 pr-4">{r.sesiones}</td><td className="py-2 pr-4">{mmss(r.segundos)}</td>
                    <td className="py-2 pr-4">{oGuion(r.hs, pct)}</td><td className="py-2 pr-4">{disparosDe(r) ? oGuion(r.limpiosPct, pct) : '–'}</td>
                    <td className="py-2 pr-4">{r.rondas ? `${r.ganadas} de ${r.rondas}` : '–'}</td><td className="py-2">{oGuion(r.mejor, s1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
