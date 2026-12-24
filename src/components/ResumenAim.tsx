import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react'
import { DURACION_OFICIAL, msEntreDisparos, precision, type PartidaAim } from '../lib/aim'
import { recordAim } from '../lib/calculos'
import type { Calidad, FinCampo } from '../lib/partidaAim'
import { numSens } from '../lib/sensibilidad'
import { useStore } from '../lib/store'
import { num, uid } from '../lib/util'
import type { PuntuacionAim } from '../types'

const RECORD = {
  equipo: { texto: '¡Nuevo récord del equipo!', clase: 'border-ambar text-ambar' },
  personal: { texto: '¡Nuevo récord personal!', clase: 'border-verde text-verde' },
}

/** Por debajo de esto, el retraso de la imagen ya se nota al apuntar. */
const FPS_FLUIDOS = 50

/** Con qué se ha jugado y si la imagen iba fluida. */
export function AvisoFps({ calidad: { directo, fps }, sensibilidad }: { calidad: Calidad; sensibilidad: number | null }) {
  return (
    <p className="text-sm text-gris">
      {sensibilidad !== null && `Has jugado con sensibilidad ${numSens(sensibilidad)}, ${directo ? 'con el ratón leído directamente, como en Valorant.' : 'con la velocidad y la aceleración de tu sistema.'} `}
      La imagen ha ido a {fps} fotogramas por segundo.
      {fps < FPS_FLUIDOS && <span className="text-ambar"> Son pocos y se nota lento: quita el ahorro de batería del navegador y cierra lo que no uses.</span>}
    </p>
  )
}

/** Resultado de una partida de Gridshot o Microshot. Al aparecer guarda la marca, si cuenta para el ranking. */
export function ResumenAim({ fin: { partida, config, completa, sensibilidad, calidad }, repetir, volver }: {
  fin: FinCampo & { partida: PartidaAim }; repetir: () => void; volver: () => void
}) {
  const { db, yo, crear } = useStore()
  const duracion = config.segundos!
  const disparos = partida.aciertos + partida.fallos
  const puntua = completa && duracion === DURACION_OFICIAL && disparos > 0
  const [marca] = useState<PuntuacionAim>(() => ({
    id: uid(), perfil_id: yo!.id, modo: partida.modo, puntos: partida.puntos, precision: precision(partida),
    aciertos: partida.aciertos, fallos: partida.fallos, sensibilidad: sensibilidad!, creado: new Date().toISOString(),
  }))
  // Se mira antes de guardar: después, la propia marca ya estaría en la lista.
  const [record] = useState(() => (puntua ? recordAim(db.puntuaciones_aim, marca) : null))
  const [estado, setEstado] = useState<'guardando' | 'guardada' | 'error'>('guardando')
  const intentado = useRef(false)

  const guardar = useCallback(async () => {
    setEstado('guardando')
    setEstado((await crear('puntuaciones_aim', marca)) ? 'guardada' : 'error')
  }, [crear, marca])
  useEffect(() => {
    if (!puntua || intentado.current) return
    intentado.current = true
    void guardar()
  }, [guardar, puntua])

  const ms = msEntreDisparos(partida)
  const datos: [string, string][] = [
    ['Precisión', disparos ? `${num(marca.precision)} %` : '–'],
    ['Aciertos', String(partida.aciertos)],
    ['Fallos', String(partida.fallos)],
    ['Entre disparos', ms === null ? '–' : `${num(ms, 0)} ms`],
  ]
  return (
    <section className="carta grid content-start gap-6" aria-live="polite">
      <div>
        <h2 className="text-2xl text-gris">{partida.modo}, {duracion} segundos</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className="font-titulo text-8xl leading-[.8] font-semibold tabular-nums">{num(partida.puntos, 0)}</span>
          <span className="text-gris">puntos</span>
        </p>
      </div>
      {record && (
        <p className={`flex items-center gap-3 border-l-4 bg-alza px-4 py-3 font-semibold ${RECORD[record].clase}`}><Trophy size={20} aria-hidden />{RECORD[record].texto}</p>
      )}
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        {datos.map(([k, v]) => (
          <div key={k}><dt className="text-sm text-gris">{k}</dt><dd className="font-titulo text-3xl leading-none font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <p className="text-sm text-gris">
        {!disparos ? 'No has disparado, así que no se guarda.'
          : !puntua ? 'Las partidas de 30 segundos son para calentar: no se guardan ni cuentan para el ranking.'
          : estado === 'guardando' ? 'Guardando la marca…'
          : estado === 'guardada' ? 'Marca guardada.'
          : <span className="text-ambar">No se ha podido guardar la marca. <button className="underline underline-offset-4" onClick={() => void guardar()}>Reintentar</button></span>}
      </p>
      <AvisoFps calidad={calidad} sensibilidad={sensibilidad} />
      <div className="flex flex-wrap gap-2">
        <button className="btn-rojo" autoFocus onClick={repetir}><RotateCcw size={17} />Otra partida</button>
        <button className="btn-gris" onClick={volver}><SlidersHorizontal size={17} />Cambiar ajustes</button>
      </div>
    </section>
  )
}
