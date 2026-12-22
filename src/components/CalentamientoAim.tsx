import { useState } from 'react'
import { guardarAjustes, leerAjustes, sensibilidadValida, type AjustesAim } from '../lib/ajustesAim'
import { DURACION_OFICIAL, MODOS_AIM, type DuracionAim } from '../lib/aim'
import { sePuedeCapturar } from '../lib/raton'
import { prepararSonido } from '../lib/sonido'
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
  const [ajustes, setAjustes] = useState(leerAjustes)
  const [jugando, setJugando] = useState(false)
  const [fin, setFin] = useState<FinAim | null>(null)
  const sensibilidad = sensibilidadValida(ajustes.sensibilidad)
  const hayRaton = sePuedeCapturar()

  const cambiar = (cambios: Partial<AjustesAim>) => {
    const nuevos = { ...ajustes, ...cambios }
    setAjustes(nuevos)
    guardarAjustes(nuevos)
  }
  const empezar = () => { prepararSonido(); setFin(null); setJugando(true) }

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
              El calentamiento necesita un ratón y un navegador que lo pueda capturar. Ábrelo en el ordenador, con Chrome o Edge.
              El ranking sí lo puedes ver desde aquí.
            </p>
          </section>
        ) : fin ? <ResumenAim fin={fin} repetir={empezar} volver={() => setFin(null)} />
          : <PanelAjustesAim ajustes={ajustes} cambiar={cambiar} empezar={empezar} />}
        <RankingAim modo={ajustes.modo} />
      </div>
      {jugando && sensibilidad !== null && (
        <JuegoAim ajustes={ajustes} sensibilidad={sensibilidad} cambiarSonido={(sonido) => cambiar({ sonido })}
          salir={() => setJugando(false)}
          terminar={(partida) => { setJugando(false); setFin({ partida, duracion: ajustes.duracion, sensibilidad }) }} />
      )}
    </>
  )
}
