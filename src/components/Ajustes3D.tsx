import type { ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import { ARMAS_IDS, DEADZONE_MAXIMA, DEADZONE_VALORANT, DIFICULTADES_3D, REACCION_BOT } from '../data/entreno3d'
import { CALIBRACION, type Ajustes3D } from '../lib/ajustes3d'
import { cm360, edpi, numSens } from '../lib/sensibilidad'
import { SPIKE_SEGUNDOS } from '../lib/spike'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import { SelectorMirilla } from './SelectorMirilla'
import { MiSensibilidad } from './Sensibilidad'
import { Interruptor, Pestanas } from './ui'

interface Props { ajustes: Ajustes3D; cambiar: (a: Partial<Ajustes3D>) => void }

function Fila({ nombre, ayuda, children }: { nombre: string; ayuda?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 justify-items-start gap-1.5">
      <span className="text-sm font-medium">{nombre}</span>
      {children}
      {ayuda && <span className="text-sm text-gris">{ayuda}</span>}
    </div>
  )
}

/** Lo que hacen los bots y la Spike. Es lo mismo en la página y en la pausa. */
export function AjustesBots3D({ ajustes: a, cambiar, enPartida }: Props & { enPartida?: boolean }) {
  return (
    <div className="grid gap-5">
      <Fila nombre="Disparo de los bots" ayuda={a.combate ? `Cuando te ven, avisan y te disparan a los ${num(REACCION_BOT[a.dificultad], 1)} s.` : 'No disparan: practica dónde llevas la mirilla, a tu ritmo.'}>
        <Pestanas nombre="Disparo de los bots" valor={a.combate ? 'combate' : 'chill'} cambiar={(v) => cambiar({ combate: v === 'combate' })}
          opciones={[{ v: 'chill', t: 'Modo Chill' }, { v: 'combate', t: 'Modo Combate' }]} />
      </Fila>
      {a.combate && (
        <Fila nombre="Reacción">
          <Pestanas nombre="Reacción" valor={a.dificultad} cambiar={(dificultad) => cambiar({ dificultad })}
            opciones={DIFICULTADES_3D.map((v) => ({ v, t: v }))} />
        </Fila>
      )}
      <Fila nombre="Movimiento de bots">
        <Pestanas nombre="Movimiento de bots" valor={a.movimiento ? 'realista' : 'estaticos'} cambiar={(v) => cambiar({ movimiento: v === 'realista' })}
          opciones={[{ v: 'estaticos', t: 'Estáticos' }, { v: 'realista', t: 'Realista (jiggle y strafe)' }]} />
      </Fila>
      {a.modo === 'retake' && <Interruptor activo={a.spike} cambiar={(spike) => cambiar({ spike })}>Spike activa con cuenta atrás ({SPIKE_SEGUNDOS} s)</Interruptor>}
      {enPartida && <p className="text-sm text-gris">Cambiar cualquiera de estos ajustes empieza la ronda otra vez.</p>}
    </div>
  )
}

/** Arma, guía y lo que se ve al disparar. */
export function AjustesTiro3D({ ajustes: a, cambiar }: Props) {
  const pct = Math.round(a.deadzone * 1000) / 10
  return (
    <div className="grid gap-5">
      <Fila nombre="Arma con la que empiezas"><Pestanas nombre="Arma" valor={a.arma} opciones={ARMAS_IDS} cambiar={(arma) => cambiar({ arma })} /></Fila>
      <div className="grid justify-items-start">
        <Interruptor activo={a.guia} cambiar={(guia) => cambiar({ guia })}>Mostrar guía de clearing (G)</Interruptor>
        <Interruptor activo={a.graficaError} cambiar={(graficaError) => cambiar({ graficaError })}>Mostrar gráfica de error</Interruptor>
      </div>
      <Deslizador nombre="Deadzone de movimiento" valor={pct} texto={`${num(pct, 1)} %`} minimo={0} maximo={DEADZONE_MAXIMA * 100} paso={0.5}
        cambiar={(n) => cambiar({ deadzone: n / 100 })} serie={Math.round(DEADZONE_VALORANT * 1000) / 10} textoSerie="27,5 % (Valorant)"
        ayuda="Hasta qué velocidad la bala sale limpia, sobre tu velocidad máxima." />
    </div>
  )
}

export function AjustesMira3D() {
  return (
    <div className="grid gap-6">
      <SelectorMirilla />
      <MiSensibilidad obligatoria />
    </div>
  )
}

export function Calibracion3D({ ajustes: a, cambiar, directo, fps }: Props & { directo: boolean; fps: number }) {
  const { yo } = useStore()
  const total = edpi(yo!)
  const cm = total && cm360(total)
  return (
    <div className="grid gap-5 bg-fondo p-4">
      <h3 className="text-2xl">Calibración</h3>
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        <Dato nombre="eDPI">{total ? numSens(total, 1) : '–'}</Dato>
        <Dato nombre="cm/360°">{cm ? num(cm, 1) : '–'}</Dato>
        <Dato nombre="FPS">{fps || '–'}</Dato>
      </dl>
      {!total && <p className="text-sm text-gris">Pon también tu DPI para ver el eDPI y los centímetros por vuelta.</p>}
      <p className="flex items-center gap-2 text-sm"><i className={`size-2.5 ${directo ? 'bg-verde' : 'bg-ambar'}`} aria-hidden />Raw Input: <b>{directo ? 'Activo' : 'Fallback'}</b></p>
      {!directo && <p className="text-sm text-gris">Aquí el ratón llega con la velocidad y la aceleración del sistema. En Windows, con Chrome, Edge, Opera o Firefox al día, irá como en Valorant.</p>}
      <Deslizador nombre="Factor de calibración" valor={a.calibracion} texto={`× ${num(a.calibracion, 2)}`} minimo={CALIBRACION.minima} maximo={CALIBRACION.maxima} paso={0.01}
        cambiar={(calibracion) => cambiar({ calibracion })} serie={CALIBRACION.serie} textoSerie="1,00"
        ayuda={a.calibracion === 1 || !cm ? 'Con 1, el giro es el de Valorant. Cámbialo solo si no te cuadra una vuelta entera.' : `Con este factor, una vuelta entera son ${num(cm / a.calibracion, 1)} cm.`} />
    </div>
  )
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return <div><dt className="text-sm text-gris">{nombre}</dt><dd className="font-titulo text-3xl leading-none font-semibold tabular-nums">{children}</dd></div>
}

function Deslizador({ nombre, valor, texto, minimo, maximo, paso, cambiar, serie, textoSerie, ayuda }: {
  nombre: string; valor: number; texto: string; minimo: number; maximo: number; paso: number
  cambiar: (n: number) => void; serie: number; textoSerie: string; ayuda: string
}) {
  return (
    <div className="grid gap-2">
      <label className="grid gap-2 text-sm font-medium">
        <span className="flex items-baseline justify-between gap-4">{nombre}<b className="tabular-nums">{texto}</b></span>
        <input type="range" className="w-full accent-rojo" min={minimo} max={maximo} step={paso} value={valor} onChange={(e) => cambiar(Number(e.target.value))} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-gris">{ayuda}</span>
        <button type="button" className="btn-gris btn-sm" disabled={valor === serie} onClick={() => cambiar(serie)}><RotateCcw size={14} />Volver a {textoSerie}</button>
      </div>
    </div>
  )
}
