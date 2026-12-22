import { useState } from 'react'
import { guardarAjustes, leerAjustes, type AjustesAim } from '../lib/ajustesAim'
import { DURACION_OFICIAL, MODOS_AIM, type DuracionAim } from '../lib/aim'
import { sePuedeCapturar } from '../lib/raton'
import { prepararSonido } from '../lib/sonido'
import { useStore } from '../lib/store'
import type { ModoAim } from '../types'
import { PanelAjustesAim } from './PanelAjustesAim'
import { JuegoAim } from './JuegoAim'
import { RankingAim } from './RankingAim'
import { ResumenAim, type FinAim } from './ResumenAim'
import { Pestanas } from './ui'

const DURACIONES: { v: `${DuracionAim}`; t: string }[] = [
  { v: `${DURACION_OFICIAL}`, t: '60 s para el ranking' }, { v: '30', t: '30 s para calentar' },
]

export function CalentamientoAim() {
  const { yo } = useStore()
  const [ajustes, setAjustes] = useState(leerAjustes)
  // La sensibilidad con la que se juega. Se fija al empezar para que no cambie a media partida.
  const [jugando, setJugando] = useState<number | null>(null)
  const [fin, setFin] = useState<FinAim | null>(null)
  const hayRaton = sePuedeCapturar()

  const cambiar = (cambios: Partial<AjustesAim>) => {
    const nuevos = { ...ajustes, ...cambios }
    setAjustes(nuevos)
    guardarAjustes(nuevos)
  }
  const empezar = () => {
    // Se puede haber borrado del perfil mientras se veía el resultado de la última partida.
    if (yo!.sensibilidad) { prepararSonido(); setJugando(yo!.sensibilidad) }
    setFin(null)
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <Pestanas nombre="Modo" valor={ajustes.modo} opciones={Object.keys(MODOS_AIM) as ModoAim[]}
          cambiar={(modo) => { cambiar({ modo }); setFin(null) }} />
        {hayRaton && (
          <Pestanas nombre="Duración" valor={`${ajustes.duracion}`} opciones={DURACIONES}
            cambiar={(v) => cambiar({ duracion: v === '30' ? 30 : DURACION_OFICIAL })} />
        )}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {!hayRaton ? (
          <section className="carta border-l-4 border-ambar">
            <h2 className="text-3xl">Aquí no se puede jugar</h2>
            <p className="mt-1 text-gris">
              El calentamiento necesita un ratón y un navegador que lo pueda capturar. Ábrelo en el ordenador, con Chrome, Edge, Opera o Firefox.
              El ranking sí lo puedes ver desde aquí.
            </p>
          </section>
        ) : fin ? <ResumenAim fin={fin} repetir={empezar} volver={() => setFin(null)} />
          : <PanelAjustesAim ajustes={ajustes} cambiar={cambiar} empezar={empezar} />}
        <RankingAim modo={ajustes.modo} />
      </div>
      {jugando !== null && (
        <JuegoAim ajustes={ajustes} sensibilidad={jugando} cambiarSonido={(sonido) => cambiar({ sonido })}
          salir={() => setJugando(null)}
          terminar={(partida, sesion) => { setJugando(null); setFin({ partida, sesion, duracion: ajustes.duracion, sensibilidad: jugando }) }} />
      )}
    </>
  )
}
