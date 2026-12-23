import { useEffect, useRef, useState } from 'react'
import { Dices, RefreshCw } from 'lucide-react'
import { FondoMapa, FotoAgente } from '../components/MediaValorant'
import { Cabecera, ElegirJugadores, Interruptor, Pestanas } from '../components/ui'
import { useStore } from '../lib/store'

const alAzar = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)]
const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Sorteo() {
  const { db, avisar } = useStore()
  const [que, setQue] = useState<'ambos' | 'mapa' | 'agente'>('ambos')
  const [jugadores, setJugadores] = useState<string[]>(() => db.perfiles.slice(0, 5).map((p) => p.id))
  const [rotacion, setRotacion] = useState(true)
  const [pool, setPool] = useState(false)
  const [mapa, setMapa] = useState<string | null>(null)
  const [agentes, setAgentes] = useState<Record<string, string>>({})
  const [girando, setGirando] = useState(false)
  const reloj = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => clearInterval(reloj.current), [])

  const activos = db.perfiles.filter((p) => jugadores.includes(p.id))
  const mapas = db.mapas.filter((m) => !rotacion || m.en_rotacion)

  /** Reparte sin repetir. Con "solo Main Pool", busca un reparto válido y si no lo hay, avisa con null. */
  const reparte = (): Record<string, string> | null => {
    const opciones = (id: string) => {
      const p = db.perfiles.find((x) => x.id === id)!
      return pool && p.agentes.length ? p.agentes : db.agentes.map((a) => a.nombre)
    }
    const busca = (quedan: string[], usados: Set<string>): Record<string, string> | null => {
      if (!quedan.length) return {}
      const [id, ...resto] = quedan
      for (const a of [...opciones(id)].sort(() => Math.random() - 0.5)) {
        if (usados.has(a)) continue
        const r = busca(resto, new Set([...usados, a]))
        if (r) return { ...r, [id]: a }
      }
      return null
    }
    // Primero quien menos opciones tiene: así se encuentra antes.
    return busca(activos.map((p) => p.id).sort((a, b) => opciones(a).length - opciones(b).length), new Set())
  }

  const sortear = () => {
    if (que !== 'agente' && !mapas.length) return avisar('No hay ningún mapa en rotación. Quita el filtro o activa alguno.', true)
    if (que !== 'mapa' && !activos.length) return avisar('Elige al menos un jugador.', true)
    if (que !== 'mapa' && activos.length > db.agentes.length) return avisar('Hay más jugadores que agentes.', true)
    const final = que === 'mapa' ? {} : reparte()
    if (!final) return avisar('Con esos Main Pools no sale un reparto sin repetir agente.', true)
    const mapaFinal = que === 'agente' ? null : alAzar(mapas).nombre
    const acaba = () => { setMapa(mapaFinal); setAgentes(final); setGirando(false) }
    if (sinMovimiento()) return acaba()
    setGirando(true)
    let vueltas = 0
    clearInterval(reloj.current)
    reloj.current = setInterval(() => {
      if (++vueltas > 16) { clearInterval(reloj.current); return acaba() }
      setMapa(mapaFinal && alAzar(mapas).nombre)
      setAgentes(Object.fromEntries(Object.keys(final).map((id) => [id, alAzar(db.agentes).nombre])))
    }, 80)
  }

  const hay = mapa || Object.keys(agentes).length > 0
  return (
    <>
      <Cabecera titulo="Sorteo modo chill" texto="Para cuando jugamos por echar el rato: que decida el azar." />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid gap-5">
          <Pestanas nombre="Qué se sortea" valor={que} cambiar={setQue} opciones={[{ v: 'ambos', t: 'Mapa y agentes' }, { v: 'mapa', t: 'Solo mapa' }, { v: 'agente', t: 'Solo agentes' }]} />
          {que !== 'mapa' && <div><p className="mb-2 text-sm font-medium">¿Quién juega?</p><ElegirJugadores valor={jugadores} cambiar={setJugadores} /></div>}
          <div className="grid">
            {que !== 'agente' && <Interruptor activo={rotacion} cambiar={setRotacion}>Solo mapas en rotación</Interruptor>}
            {que !== 'mapa' && <Interruptor activo={pool} cambiar={setPool}>Solo agentes de su Main Pool</Interruptor>}
          </div>
          <button className="btn-rojo min-h-14 justify-self-start px-8 text-lg" onClick={sortear} disabled={girando}>{hay && !girando ? <RefreshCw size={20} /> : <Dices size={20} />}{girando ? 'Sorteando…' : hay ? 'Sortear otra vez' : 'Sortear'}</button>
        </div>
        <div className="relative min-h-72 overflow-hidden bg-carta p-6 sm:p-8" aria-live={girando ? 'off' : 'polite'}>
          {mapa && !girando && <FondoMapa nombre={mapa} intenso />}
          <div className="relative">
            {!hay && <p className="text-gris">Dale a sortear y aquí sale lo que os toca.</p>}
            {mapa && <><p className="text-gris">Se juega en</p><p className={`font-titulo text-8xl leading-[.85] font-semibold ${girando ? 'text-gris' : 'text-rojo'}`}>{mapa}</p></>}
            <ul className={`${mapa ? 'mt-6' : ''} divide-y divide-linea`}>
              {db.perfiles.filter((p) => agentes[p.id]).map((p) => {
                const a = agentes[p.id]
                return (
                  <li key={p.id} className="flex items-center justify-between gap-4 py-2">
                    <span className="min-w-0 truncate font-semibold">{p.nombre}</span>
                    <span className="flex shrink-0 items-center gap-2.5 text-right">
                      {!girando && <FotoAgente nombre={a} tamano="sm" />}
                      <span className={`font-titulo text-3xl leading-none font-semibold ${girando ? 'text-gris' : ''}`}>{a}</span>
                      <span className="inline-block w-24 text-sm text-gris">{db.agentes.find((x) => x.nombre === a)?.rol}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}
