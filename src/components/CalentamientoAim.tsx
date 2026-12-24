import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { configDe, guardarAjustes, leerAjustes, MODOS_ENTRENO, type AjustesAim } from '../lib/ajustesAim'
import { conBots, esModoBots } from '../lib/entreno'
import type { FinCampo } from '../lib/partidaAim'
import { prepararSonido } from '../lib/sonido'
import { useStore } from '../lib/store'
import { EvolucionAim } from './EvolucionAim'
import { JuegoAim } from './JuegoAim'
import { PanelAjustesAim } from './PanelAjustesAim'
import { RankingAim } from './RankingAim'
import { RankingBots } from './RankingBots'
import { ResumenAim } from './ResumenAim'
import { ResumenBots } from './ResumenBots'
import { Pestanas } from './ui'

/** El entrenamiento de aim: ajustes, campo, resultado, ranking y evolución. */
export function CalentamientoAim() {
  const { yo } = useStore()
  const [ajustes, setAjustes] = useState(leerAjustes)
  const [campo, setCampo] = useState<'cerrado' | 'directo'>('cerrado')
  const [fin, setFin] = useState<FinCampo | null>(null)
  // `?campo=abierto`: se llega desde «Probar en entrenamiento» y el campo se abre sin empezar todavía.
  const [params, setParams] = useSearchParams()
  const enlace = params.get('campo') === 'abierto'
  const cerrar = () => {
    setCampo('cerrado')
    if (enlace) setParams((p) => { p.delete('campo'); return p }, { replace: true })
  }

  const cambiar = (cambios: Partial<AjustesAim>) => {
    const nuevos = { ...ajustes, ...cambios }
    setAjustes(nuevos)
    guardarAjustes(nuevos)
  }
  const config = configDe(ajustes)
  // Con un modo que aquí no se puede jugar, «Probar en entrenamiento» abre uno que sí.
  const ajustesCampo = config ? ajustes : { ...ajustes, modo: 'Trigger' as const }
  const configCampo = config ?? configDe(ajustesCampo)
  const sensibilidad = yo!.sensibilidad ?? null
  const empezar = () => {
    setFin(null)
    // La sensibilidad se puede haber borrado del perfil mientras se veía el último resultado.
    if (config && (config.control !== 'Ratón' || sensibilidad)) { prepararSonido(); setCampo('directo') }
  }
  const { modo } = ajustes

  return (
    <>
      <div className="mb-4">
        <Pestanas nombre="Modo" valor={modo} opciones={MODOS_ENTRENO} cambiar={(m) => { cambiar({ modo: m }); setFin(null) }} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {!config ? (
          <section className="carta border-l-4 border-ambar">
            <h2 className="text-3xl">{modo} no se puede jugar aquí</h2>
            <p className="mt-1 text-gris">
              Sus marcas van a la semana de aim, así que necesita un ratón y un navegador que lo pueda capturar: Chrome, Edge, Opera o Firefox en el ordenador.
              Trigger y Flicks sí funcionan con el dedo.
            </p>
          </section>
        ) : !fin ? <PanelAjustesAim ajustes={ajustes} config={config} cambiar={cambiar} empezar={empezar} />
          : conBots(fin.partida) ? <ResumenBots key={fin.id} fin={{ ...fin, partida: fin.partida }} repetir={empezar} volver={() => setFin(null)} />
          : <ResumenAim key={fin.id} fin={{ ...fin, partida: fin.partida }} repetir={empezar} volver={() => setFin(null)} />}
        {esModoBots(modo) ? <RankingBots modo={modo} dificultad={ajustes.dificultad} movimiento={modo === 'Flicks' ? ajustes.movimiento : 'Estático'} /> : <RankingAim modo={modo} />}
      </div>
      {esModoBots(modo) && <EvolucionAim key={modo} modo={modo} />}
      {(campo === 'directo' || enlace) && configCampo && (
        <JuegoAim ajustes={ajustesCampo} config={configCampo} sensibilidad={sensibilidad} directo={campo === 'directo'} cambiar={cambiar}
          salir={cerrar} terminar={(f) => { cerrar(); setFin(f) }} />
      )}
    </>
  )
}
