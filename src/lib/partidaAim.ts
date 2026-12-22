import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ModoAim } from '../types'
import { AL_FRENTE, disparar, girar, nuevaPartida, type DuracionAim, type PartidaAim } from './aim'
import { dibujarSala, leerPaleta, MS_DESTELLO, type Destello } from './escenaAim'
import { capturarRaton, escalaMovimiento } from './raton'
import { sonar } from './sonido'

type Fase = 'esperando' | 'cuenta' | 'jugando' | 'pausa'
interface Opciones {
  modo: ModoAim
  duracion: DuracionAim
  sensibilidad: number
  sonido: boolean
  alTerminar: (p: PartidaAim, sesion: SesionAim) => void
}
/** Cómo ha ido la partida por dentro, para saber si algo la hace sentirse lenta. */
export interface SesionAim { directo: boolean; fps: number }

const CUENTA_ATRAS = 3
// Al soltar el ratón con Esc, Chrome no deja volver a capturarlo hasta pasados 1,25 segundos.
const MS_TRAS_ESC = 1300

/** Una partida de principio a fin: ratón, reloj, disparos y dibujo. La pantalla está en JuegoAim.tsx. */
export function usePartidaAim({ modo, duracion, sensibilidad, sonido, alTerminar }: Opciones) {
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const [fase, setFase] = useState<Fase>('esperando')
  const [cuenta, setCuenta] = useState(CUENTA_ATRAS)
  const [segundos, setSegundos] = useState<number>(duracion)
  const [partida, setPartida] = useState(() => nuevaPartida(modo))
  const [avisos, setAvisos] = useState<string[]>([])
  const [error, setError] = useState('')
  // Lo que cambia en cada fotograma va aquí: pasarlo por React solo añadiría retraso al ratón.
  const vivo = useRef({ camara: AL_FRENTE, partida, destellos: [] as Destello[], jugado: 0, desde: 0, soltado: -MS_TRAS_ESC, directo: true, escala: 1, fotogramas: 0 })
  const montado = useRef(false)
  const pidiendo = useRef(false)

  const capturar = useCallback(async () => {
    if (pidiendo.current) return
    pidiendo.current = true
    setError('')
    setFase('esperando')
    try {
      const falta = vivo.current.soltado + MS_TRAS_ESC - performance.now()
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta))
      const nuevos: string[] = []
      const directo = await capturarRaton(caja.current!)
      if (!directo)
        nuevos.push('Aquí el ratón llega con la velocidad y la aceleración del sistema. En Windows, con Chrome, Edge, Opera o Firefox al día, irá como en Valorant.')
      // Después de capturar: la pantalla completa gasta el permiso que da el clic.
      if (montado.current && !document.fullscreenElement) {
        try { await caja.current!.requestFullscreen() } catch {
          nuevos.push('No se ha podido poner la pantalla completa, así que todo se ve algo más pequeño que en Valorant.')
        }
      }
      if (!montado.current) { soltar(null); return }
      vivo.current.directo = directo
      vivo.current.escala = directo ? 1 : escalaMovimiento()
      setAvisos(nuevos)
      // Puede haberse soltado mientras se ponía la pantalla completa.
      setFase(document.pointerLockElement ? 'cuenta' : 'pausa')
    } catch (e) {
      console.warn('No se ha podido capturar el ratón:', e)
      setError('El navegador no ha dejado capturar el ratón. Si te pide permiso, acéptalo, y vuelve a pulsar Continuar.')
      setFase('pausa')
    } finally { pidiendo.current = false }
  }, [])

  useEffect(() => {
    montado.current = true
    const el = caja.current
    void capturar()
    return () => { montado.current = false; soltar(el) }
  }, [capturar])

  useEffect(() => {
    const alCambiar = () => {
      if (document.pointerLockElement) return
      vivo.current.soltado = performance.now()
      setFase((f) => (f === 'cuenta' || f === 'jugando' ? 'pausa' : f))
    }
    document.addEventListener('pointerlockchange', alCambiar)
    return () => document.removeEventListener('pointerlockchange', alCambiar)
  }, [])

  useEffect(() => {
    if (fase !== 'cuenta') return
    setCuenta(CUENTA_ATRAS)
    const reloj = setInterval(() => setCuenta((n) => n - 1), 1000)
    const fin = setTimeout(() => setFase('jugando'), CUENTA_ATRAS * 1000)
    return () => { clearInterval(reloj); clearTimeout(fin) }
  }, [fase])

  // Al capturar el ratón y pasar a pantalla completa puede llegar un salto que nadie ha hecho con la
  // mano. Por eso la cámara no se mueve hasta el segundo número de la cuenta atrás.
  const seMueve = fase === 'jugando' || (fase === 'cuenta' && cuenta < CUENTA_ATRAS)
  const alMover = useEffectEvent((e: MouseEvent) => {
    const v = vivo.current
    if (seMueve && document.pointerLockElement === caja.current)
      v.camara = girar(v.camara, e.movementX * v.escala, e.movementY * v.escala, sensibilidad)
  })
  const alDisparar = useEffectEvent((ms: number) => {
    const v = vivo.current
    const r = disparar(v.partida, v.camara, ms)
    v.partida = r.partida
    const ahora = performance.now()
    if (r.bola !== null) v.destellos = [...v.destellos.filter((d) => ahora - d.desde < MS_DESTELLO), { celda: r.bola, desde: ahora }]
    if (sonido) sonar(r.bola === null ? 'fallo' : 'acierto')
    setPartida(r.partida)
  })
  const terminar = useEffectEvent((ms: number) => {
    const { partida: final, directo, fotogramas } = vivo.current
    alTerminar(final, { directo, fps: Math.round((1000 * fotogramas) / ms) })
  })

  // El reloj y los disparos solo corren mientras se juega. Las pausas no cuentan.
  useEffect(() => {
    if (fase !== 'jugando') return
    const v = vivo.current
    v.desde = performance.now()
    const jugado = () => v.jugado + performance.now() - v.desde
    const total = duracion * 1000
    const alPulsar = (e: MouseEvent) => {
      e.preventDefault()
      const ms = jugado()
      if (e.button === 0 && ms < total) alDisparar(ms)
    }
    let id = requestAnimationFrame(function tic() {
      const queda = total - jugado()
      v.fotogramas++
      setSegundos(Math.max(0, Math.ceil(queda / 1000)))
      if (queda > 0) id = requestAnimationFrame(tic)
      else terminar(jugado())
    })
    document.addEventListener('mousedown', alPulsar)
    return () => {
      v.jugado = jugado()
      cancelAnimationFrame(id)
      document.removeEventListener('mousedown', alPulsar)
    }
  }, [fase, duracion])

  // Dibujo y ratón. Los botones laterales y la rueda no deben cambiar de página a media partida.
  useEffect(() => {
    const [canvas, el] = [lienzo.current!, caja.current!]
    const ctx = canvas.getContext('2d', { alpha: false })!
    const paleta = leerPaleta()
    const control = new AbortController()
    const { signal } = control
    const evitar = (e: Event) => e.preventDefault()
    document.addEventListener('mousemove', (e) => alMover(e), { signal })
    document.addEventListener('mouseup', (e) => { if (e.button > 2) e.preventDefault() }, { signal })
    el.addEventListener('wheel', evitar, { signal, passive: false })
    el.addEventListener('contextmenu', evitar, { signal })
    let id = requestAnimationFrame(function pinta() {
      const [ancho, alto] = [Math.round(canvas.clientWidth * devicePixelRatio), Math.round(canvas.clientHeight * devicePixelRatio)]
      if (canvas.width !== ancho || canvas.height !== alto) { canvas.width = ancho; canvas.height = alto }
      const { camara, partida: p, destellos } = vivo.current
      if (ancho && alto) dibujarSala(ctx, paleta, camara, p, destellos, performance.now())
      id = requestAnimationFrame(pinta)
    })
    return () => { control.abort(); cancelAnimationFrame(id) }
  }, [])

  return { caja, lienzo, fase, cuenta, segundos, partida, avisos, error, continuar: capturar }
}

function soltar(el: HTMLElement | null) {
  if (document.pointerLockElement) document.exitPointerLock()
  if (el && document.fullscreenElement === el) void document.exitFullscreen()
}
