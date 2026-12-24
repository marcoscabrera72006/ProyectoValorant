import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, RotateCcw, SlidersHorizontal, Trophy, X } from 'lucide-react'
import { FLICKS, MERITOS, TRIGGER } from '../data/entreno'
import { XP } from '../data/niveles'
import { haJugado, type PartidaBots } from '../lib/entreno'
import { disparosValidos, hsDe, impactos, precisionDe } from '../lib/marcador'
import type { FinCampo } from '../lib/partidaAim'
import { daXP, filaSesion, mejorSesion, meritosDe } from '../lib/sesionAim'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { mmss, num } from '../lib/util'
import { AvisoFps } from './ResumenAim'

const pct = (n: number | null) => (n === null ? '–' : `${num(n)} %`)
const ms = (n: number | null) => (n === null ? '–' : `${num(n, 0)} ms`)

/** Resultado de una sesión de Trigger o Flicks. Al aparecer la guarda. */
export function ResumenBots({ fin, repetir, volver }: { fin: FinCampo & { partida: PartidaBots }; repetir: () => void; volver: () => void }) {
  const { db, yo, activeCrosshair, crear } = useStore()
  // Se calcula una vez y antes de guardar: después, la propia sesión ya estaría entre las anteriores.
  const [sesion] = useState(() => filaSesion(fin, yo!.id, activeCrosshair, db.sesiones_aim))
  const [anterior] = useState(() => mejorSesion(db.sesiones_aim, yo!.id, sesion))
  const seGuarda = haJugado(fin.partida)
  const sinTabla = backend.pendientes.has('sesiones_aim')
  const [estado, setEstado] = useState<'guardando' | 'guardada' | 'error'>('guardando')
  const intentado = useRef(false)

  const guardar = useCallback(async () => {
    setEstado('guardando')
    setEstado((await crear('sesiones_aim', sesion)) ? 'guardada' : 'error')
  }, [crear, sesion])
  useEffect(() => {
    if (!seGuarda || sinTabla || intentado.current) return
    intentado.current = true
    void guardar()
  }, [guardar, seGuarda, sinTabla])
  // Si se cortó la conexión justo al responder, puede estar guardada aunque diera error: el id es el mismo.
  const guardada = estado === 'guardada' || (estado === 'error' && db.sesiones_aim.some((s) => s.id === sesion.id))

  const s = sesion
  const trigger = s.modo === 'Trigger'
  const meta = (trigger ? TRIGGER : FLICKS)[s.dificultad].meta
  const logrados = meritosDe(s)
  const xp = daXP(s) ? XP.aim + logrados.length * XP.meritoAim + (s.record ? XP.recordAim : 0) : 0
  const metas = [
    { clave: 'precision' as const, t: `Precisión de ${MERITOS.precision[s.modo]} % o más` },
    { clave: 'hs' as const, t: `${MERITOS.hs} % de HS o más` },
    { clave: 'tiempo' as const, t: `${trigger ? 'Reacción media' : 'Media por bot'} de ${meta} ms o menos` },
  ]
  const datos: [string, string][] = [
    ['Precisión', pct(precisionDe(s))], ['HS', pct(hsDe(s))],
    [trigger ? 'Reacción media' : 'Media por bot', ms(s.ms_medio)], [trigger ? 'Mejor reacción' : 'Bot más rápido', ms(s.ms_mejor)],
    ['Racha máxima', String(s.racha)], ['Duración', mmss(s.duracion)],
    ['Disparos', String(disparosValidos(s))], ['Impactos', String(impactos(s))], ['Fallos', String(s.fallos)],
    ['A la cabeza', String(s.cabeza)], ['Al cuerpo', String(s.cuerpo)],
    ...(trigger
      ? [['Anticipados', String(s.anticipados)], ['Expirados', String(s.expirados)]] as [string, string][]
      : [['Bots abatidos', String(s.bots)], ['Oleadas', String(s.oleadas)], ['Desplazamiento', s.giro_medio === null ? '–' : `${num(s.giro_medio, 0)}°/s`]] as [string, string][]),
  ]
  return (
    <section className="carta grid content-start gap-6" aria-live="polite">
      <div>
        <h2 className="text-2xl text-gris">{s.modo}, {s.dificultad.toLowerCase()}{trigger ? '' : s.velocidad ? `, strafe ${s.velocidad.toLowerCase()}` : ', estático'}</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className="font-titulo text-8xl leading-[.8] font-semibold tabular-nums">{num(s.puntos, 0)}</span>
          <span className="text-gris">puntos</span>
        </p>
      </div>
      {s.completa && s.puntos > 0 && (s.record || !anterior
        ? <p className="flex items-center gap-3 border-l-4 border-verde bg-alza px-4 py-3 font-semibold text-verde"><Trophy size={20} aria-hidden />{anterior ? `¡Récord personal! Antes, ${num(anterior.puntos, 0)}.` : 'Primera marca. Ya tienes algo que batir.'}</p>
        : <p className="text-sm text-gris">Tu récord aquí es de {num(anterior.puntos, 0)} puntos.</p>)}
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-6 gap-y-3">
        {datos.map(([k, v]) => (
          <div key={k}><dt className="text-sm text-gris">{k}</dt><dd className="font-titulo text-3xl leading-none font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <div className="grid gap-2 bg-fondo px-4 py-3 text-sm">
        {daXP(s) && metas.map(({ clave, t }) => {
          const si = logrados.includes(clave)
          return (
            <p key={clave} className={`flex items-center gap-2 ${si ? 'text-verde' : 'text-gris'}`}>
              {si ? <Check size={16} aria-label="Conseguida:" /> : <X size={16} aria-label="Sin conseguir:" />}{t}
            </p>
          )
        })}
        <p className={xp ? 'border-t border-linea/50 pt-2' : ''}>
          {xp ? <><b>{xp} XP</b> <span className="text-gris">si está entre tus {XP.aimDia} mejores de hoy.</span></>
            : <span className="text-gris">Sin XP: hacen falta {MERITOS.segundos} segundos y {MERITOS.disparos} disparos.</span>}
        </p>
      </div>
      <p className="text-sm text-gris">
        {!seGuarda ? 'No has disparado, así que no se guarda.'
          : sinTabla ? <span className="text-ambar">No se ha guardado: falta crear su tabla en Supabase.</span>
          : guardada ? `Sesión guardada, con la mirilla «${s.mirilla}».${s.completa ? '' : ' Como no ha durado 60 segundos justos, no cuenta para el récord.'}`
          : estado === 'guardando' ? 'Guardando la sesión…'
          : <span className="text-ambar">No se ha podido guardar la sesión. <button className="underline underline-offset-4" onClick={() => void guardar()}>Reintentar</button></span>}
      </p>
      <AvisoFps calidad={fin.calidad} sensibilidad={s.sensibilidad} />
      <div className="flex flex-wrap gap-2">
        <button className="btn-rojo" autoFocus onClick={repetir}><RotateCcw size={17} />Otra sesión</button>
        <button className="btn-gris" onClick={volver}><SlidersHorizontal size={17} />Cambiar ajustes</button>
      </div>
    </section>
  )
}
