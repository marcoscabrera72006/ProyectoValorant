import { useCallback, useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import { AL_FRENTE, focal, girar, type Camara, type PartidaAim } from './aim'
import { dibujarBots, MS_EFECTO, SALA_BOTS, type Efecto } from './dibujoBot'
import { ajustarAlCampo, avanzar, conBots, crearPartida, reanudar, resolverDisparo, type ConfigCampo, type PartidaCampo, type Suceso } from './entreno'
import { dibujarBolas, dibujarSala, leerPaleta, prepararLienzo, SALA_BOLAS, type Destello } from './escenaAim'
import { reiniciarOleada } from './flicks'
import { limitesDe, rayoDe, type Limites } from './galeria'
import { capturarRaton, escalaMovimiento } from './raton'
import { callar, sonar, type SonidoAim } from './sonido'
import type { Momento } from './trigger'
import { uid } from './util'

/**
 * El campo de entrenamiento por dentro: ratón o dedo, reloj, disparos y dibujo. La pantalla está en JuegoAim.tsx
 * y las reglas de cada modo, en entreno.ts. Un único bucle de requestAnimationFrame lo mueve todo.
 */
export type FaseCampo = 'listo' | 'esperando' | 'cuenta' | 'jugando' | 'pausa'
/** Cómo ha ido la partida por dentro, para saber si algo la hace sentirse lenta. */
export interface Calidad { directo: boolean; fps: number }
export interface FinCampo { id: string; config: ConfigCampo; partida: PartidaCampo; ms: number; completa: boolean; sensibilidad: number | null; calidad: Calidad }

/** Dónde va el centro de la mirilla, cuántos píxeles de pantalla hay en uno de la web y cuántos ocupa uno de Valorant. */
export interface PantallaMira { x: number; y: number; escala: number; aumento: number }

interface Opciones {
  config: ConfigCampo
  /** Solo hace falta con el ratón capturado. */
  sensibilidad: number | null
  sonido: boolean
  /** El de las bolas de Gridshot y Microshot, en #rrggbb. */
  colorBolas: string
  /** Empieza al abrirse. Si no, espera en «listo» a que se pulse Iniciar. */
  directo: boolean
  /** La mirilla en pantalla: con el puntero libre, lo sigue. */
  mira: RefObject<HTMLElement | null>
  alTerminar: (fin: FinCampo) => void
}

const CUENTA_ATRAS = 3
// Al soltar el ratón con Esc, Chrome no deja volver a capturarlo hasta pasados 1,25 segundos.
const MS_TRAS_ESC = 1300
/** Con el dedo, arrastrar todo el ancho del campo gira algo más que lo que se ve en él. */
const GIRO_TACTIL = 1.2
/** Cuánto se alarga el campo en vertical en un móvil de pie: 70° de alto en vez de una franja. */
const FOCAL_VERTICAL = Math.SQRT1_2

const SONIDO_DE: Record<Suceso['tipo'], SonidoAim> = {
  bola: 'acierto', aire: 'fallo', cabeza: 'cabeza', cuerpo: 'cuerpo', fallo: 'fallo', anticipado: 'anticipado', tardio: 'tarde', expirado: 'tarde',
}

export function usePartidaAim({ config, sensibilidad, sonido, colorBolas, directo, mira, alTerminar }: Opciones) {
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const [fase, setFase] = useState<FaseCampo>(directo ? 'esperando' : 'listo')
  const [cuenta, setCuenta] = useState(CUENTA_ATRAS)
  const [segundos, setSegundos] = useState(config.segundos ?? 0)
  const [avisos, setAvisos] = useState<string[]>([])
  const [error, setError] = useState('')
  const [pantalla, setPantalla] = useState<PantallaMira>({ x: 0, y: 0, escala: 1, aumento: 1 })
  const [partida, setPartida] = useState<PartidaCampo>(() => crearPartida(config, {
    ms: 0, rayo: rayoDe(AL_FRENTE), limites: limitesDe(1600, 800, focal(1600)), azar: Math.random,
  }))
  // Lo que cambia en cada fotograma va aquí: pasarlo por React solo añadiría retraso al ratón.
  const vivo = useRef({
    partida, camara: AL_FRENTE as Camara, id: '', iniciada: false, corriendo: false, acabada: false,
    /** ms de juego acumulados y, mientras corre, desde cuándo. */
    jugado: 0, desde: 0, pintado: 0,
    efectos: [] as Efecto[], destellos: [] as Destello[],
    /** Medidas del campo en píxeles de la web. El centro cae en un píxel entero de la pantalla. */
    ancho: 0, alto: 0, centro: { x: 0, y: 0 }, focal: 1, limites: { x: 1, y: 1, lejos: 30 } as Limites,
    /** Dónde está el puntero libre, en píxeles de la web desde el centro del campo. */
    puntero: { x: 0, y: 0 }, dedo: null as { id: number; x: number; y: number } | null,
    soltado: -MS_TRAS_ESC, directo: true, escala: 1, fotogramas: 0,
  })
  const montado = useRef(false)
  const pidiendo = useRef(false)
  const conRaton = config.control === 'Ratón'
  const conPuntero = config.control === 'Puntero'

  const momento = (ms: number): Momento => {
    const { camara, puntero, focal: f, limites } = vivo.current
    return { ms, limites, azar: Math.random, rayo: conPuntero ? rayoDe(camara, puntero.x, puntero.y, f) : rayoDe(camara) }
  }
  const jugado = (ahora = performance.now()) => vivo.current.jugado + (vivo.current.corriendo ? ahora - vivo.current.desde : 0)
  const poner = (nueva: PartidaCampo) => {
    if (nueva === vivo.current.partida) return
    vivo.current.partida = nueva
    setPartida(nueva)
  }
  const mostrar = (suceso: Suceso | null) => {
    if (!suceso) return
    const v = vivo.current
    const ahora = performance.now()
    if (suceso.tipo === 'bola') v.destellos = [...v.destellos.slice(-5), { celda: suceso.celda, desde: ahora }]
    else if (suceso.tipo !== 'aire' && conBots(v.partida))
      v.efectos = [...v.efectos.filter((e) => ahora - e.desde < MS_EFECTO), { ...suceso, desde: ahora, modo: v.partida.modo }]
    if (!sonido) return
    sonar(SONIDO_DE[suceso.tipo])
    if (v.partida.modo === 'Trigger' && (suceso.tipo === 'cabeza' || suceso.tipo === 'cuerpo')) sonar('perfecto')
  }

  /** Entra en la cuenta atrás, o sigue en pausa si mientras tanto se ha soltado el ratón. */
  const empezar = useCallback(async () => {
    if (pidiendo.current) return
    pidiendo.current = true
    setError('')
    setFase('esperando')
    try {
      const nuevos: string[] = []
      if (conRaton) {
        const falta = vivo.current.soltado + MS_TRAS_ESC - performance.now()
        if (falta > 0) await new Promise((ok) => setTimeout(ok, falta))
        const directoRaton = await capturarRaton(caja.current!)
        if (!directoRaton)
          nuevos.push('Aquí el ratón llega con la velocidad y la aceleración del sistema. En Windows, con Chrome, Edge, Opera o Firefox al día, irá como en Valorant.')
        vivo.current.directo = directoRaton
      }
      // Después de capturar: la pantalla completa gasta el permiso que da el clic. El iPhone no la tiene.
      if (montado.current && !document.fullscreenElement && caja.current?.requestFullscreen) {
        try { await caja.current.requestFullscreen() } catch {
          if (conRaton) nuevos.push('No se ha podido poner la pantalla completa, así que todo se ve algo más pequeño que en Valorant.')
        }
      }
      if (!montado.current) { soltar(null); return }
      vivo.current.escala = vivo.current.directo ? 1 : escalaMovimiento()
      setAvisos(nuevos)
      setFase(conRaton && !document.pointerLockElement ? 'pausa' : 'cuenta')
    } catch (e) {
      console.warn('No se ha podido capturar el ratón:', e)
      setError('El navegador no ha dejado capturar el ratón. Si te pide permiso, acéptalo, y vuelve a pulsar Continuar.')
      setFase('pausa')
    } finally { pidiendo.current = false }
  }, [conRaton])

  const pausar = useCallback(() => {
    if (document.pointerLockElement) document.exitPointerLock()
    setFase((f) => (f === 'cuenta' || f === 'jugando' ? 'pausa' : f))
  }, [])

  const alMontar = useEffectEvent(() => { if (directo) void empezar() })
  useEffect(() => {
    montado.current = true
    const el = caja.current
    alMontar()
    return () => { montado.current = false; callar(); soltar(el) }
  }, [])
  useEffect(() => { if (!sonido) callar() }, [sonido])

  // En «listo» todavía se pueden cambiar los ajustes: el campo enseña lo que se va a jugar.
  const { modo, dificultad, movimiento, velocidad } = config
  const alCambiarAjustes = useEffectEvent(() => {
    if (vivo.current.iniciada) return
    poner(crearPartida(config, momento(0)))
    setSegundos(config.segundos ?? 0)
  })
  useEffect(() => { alCambiarAjustes() }, [modo, dificultad, movimiento, velocidad, config.segundos])

  // Todo lo que tiene que parar la partida: soltar el ratón, salir de la pantalla completa, cambiar de ventana o Esc.
  useEffect(() => {
    const control = new AbortController()
    const { signal } = control
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) return
      vivo.current.soltado = performance.now()
      if (conRaton) pausar()
    }, { signal })
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !conRaton) pausar() }, { signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden) pausar() }, { signal })
    window.addEventListener('blur', pausar, { signal })
    return () => control.abort()
  }, [conRaton, pausar])

  useEffect(() => {
    if (fase !== 'cuenta') return
    setCuenta(CUENTA_ATRAS)
    const reloj = setInterval(() => setCuenta((n) => n - 1), 1000)
    const fin = setTimeout(() => setFase('jugando'), CUENTA_ATRAS * 1000)
    return () => { clearInterval(reloj); clearTimeout(fin) }
  }, [fase])

  const terminar = useEffectEvent((completa: boolean) => {
    const v = vivo.current
    if (v.acabada) return
    const ms = completa && config.segundos ? config.segundos * 1000 : jugado()
    v.jugado = ms
    v.corriendo = false
    v.acabada = true
    callar()
    if (sonido) sonar('fin')
    alTerminar({
      id: v.id, config, partida: v.partida, ms, completa, sensibilidad: conRaton ? sensibilidad : null,
      calidad: { directo: v.directo, fps: ms ? Math.round((1000 * v.fotogramas) / ms) : 0 },
    })
  })
  const arrancar = useEffectEvent(() => {
    const v = vivo.current
    v.desde = performance.now()
    v.corriendo = true
    v.efectos = []
    if (v.iniciada) poner(reanudar(v.partida, momento(v.jugado)))
    else {
      v.iniciada = true
      v.id = uid()
      if (conBots(v.partida)) poner(crearPartida(config, momento(0)))
    }
  })
  const parar = useEffectEvent(() => { vivo.current.jugado = jugado(); vivo.current.corriendo = false })
  // El reloj solo corre mientras se juega: las pausas no cuentan.
  useEffect(() => {
    if (fase !== 'jugando') return
    arrancar()
    return () => parar()
  }, [fase])

  /** `cuando` es la hora del clic que da el navegador, y no la de ahora: procesarlo tarda un poco. */
  const disparo = useEffectEvent((cuando: number) => {
    const v = vivo.current
    if (!v.corriendo) return
    const ahora = performance.now()
    // Algún navegador da la hora con otro reloj: si no cuadra, vale la de ahora.
    const momentoClic = ahora - cuando >= 0 && ahora - cuando < 1000 ? cuando : ahora
    const ms = jugado(momentoClic)
    if (momentoClic < v.desde || (config.segundos && ms >= config.segundos * 1000)) return
    const r = resolverDisparo(v.partida, momento(ms), v.camara, v.pintado)
    poner(r.partida)
    mostrar(r.suceso)
  })

  // Al capturar el ratón y pasar a pantalla completa puede llegar un salto que nadie ha hecho con la
  // mano. Por eso la cámara no se mueve hasta el segundo número de la cuenta atrás.
  const seMueve = fase === 'jugando' || (fase === 'cuenta' && cuenta < CUENTA_ATRAS)
  const alMoverRaton = useEffectEvent((e: MouseEvent) => {
    const v = vivo.current
    if (conRaton && seMueve && sensibilidad && document.pointerLockElement === caja.current)
      v.camara = girar(v.camara, e.movementX * v.escala, e.movementY * v.escala, sensibilidad)
  })
  const seguirPuntero = (e: PointerEvent) => {
    const campo = lienzo.current!.getBoundingClientRect()
    const v = vivo.current
    v.puntero = { x: e.clientX - campo.left - v.centro.x, y: e.clientY - campo.top - v.centro.y }
    const pixel = (n: number) => Math.round(n * devicePixelRatio) / devicePixelRatio
    if (mira.current) mira.current.style.transform = `translate(${pixel(v.puntero.x)}px, ${pixel(v.puntero.y)}px)`
  }
  const alPulsar = useEffectEvent((e: PointerEvent) => {
    if (conPuntero && e.button === 0) { seguirPuntero(e); disparo(e.timeStamp) }
    if (config.control === 'Táctil' && !vivo.current.dedo) {
      vivo.current.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }
      lienzo.current!.setPointerCapture(e.pointerId)
    }
  })
  const alMoverPuntero = useEffectEvent((e: PointerEvent) => {
    const v = vivo.current
    if (conPuntero) seguirPuntero(e)
    if (v.dedo?.id !== e.pointerId) return
    // Grados que ocupa un píxel en el centro: el campo sigue al dedo a cualquier tamaño.
    const grados = ((GIRO_TACTIL / v.focal) * 180) / Math.PI
    if (seMueve) {
      const { giro, inclinacion } = v.camara
      v.camara = { giro: giro + (e.clientX - v.dedo.x) * grados, inclinacion: Math.max(-80, Math.min(80, inclinacion - (e.clientY - v.dedo.y) * grados)) }
    }
    v.dedo = { id: v.dedo.id, x: e.clientX, y: e.clientY }
  })
  useEffect(() => {
    const [canvas, el] = [lienzo.current!, caja.current!]
    const control = new AbortController()
    const { signal } = control
    const evitar = (e: Event) => e.preventDefault()
    const soltarDedo = (e: PointerEvent) => { if (vivo.current.dedo?.id === e.pointerId) vivo.current.dedo = null }
    document.addEventListener('mousemove', (e) => alMoverRaton(e), { signal })
    document.addEventListener('mousedown', (e) => {
      if (!document.pointerLockElement) return
      e.preventDefault()
      if (e.button === 0) disparo(e.timeStamp)
    }, { signal })
    // Los botones laterales y la rueda no deben cambiar de página a media partida.
    document.addEventListener('mouseup', (e) => { if (e.button > 2) e.preventDefault() }, { signal })
    canvas.addEventListener('pointerdown', (e) => alPulsar(e), { signal })
    canvas.addEventListener('pointermove', (e) => alMoverPuntero(e), { signal })
    canvas.addEventListener('pointerup', soltarDedo, { signal })
    canvas.addEventListener('pointercancel', soltarDedo, { signal })
    el.addEventListener('wheel', (e) => { if (e.target === canvas) e.preventDefault() }, { signal, passive: false })
    el.addEventListener('contextmenu', evitar, { signal })
    el.addEventListener('dragstart', evitar, { signal })
    return () => control.abort()
  }, [])

  /** Mide el campo y ajusta el canvas a los píxeles de verdad de la pantalla. */
  const medir = useEffectEvent((anchoReal?: number, altoReal?: number) => {
    const [v, canvas] = [vivo.current, lienzo.current]
    // Al cerrarse el campo, el observador todavía puede avisar una última vez.
    if (!canvas) return
    const [ancho, alto] = [canvas.clientWidth, canvas.clientHeight]
    if (!ancho || !alto) return
    // La medida exacta solo corrige el redondeo. Si se aleja más de un píxel, es que no cuenta con el zoom de la pantalla.
    const enPixeles = (css: number, exacto = NaN) => (Math.abs(exacto - css * devicePixelRatio) <= 1 ? exacto : Math.round(css * devicePixelRatio))
    canvas.width = enPixeles(ancho, anchoReal)
    canvas.height = enPixeles(alto, altoReal)
    // Con el ratón capturado, 103° de ancho siempre: es lo que hace que la sensibilidad sea la de Valorant.
    v.focal = conRaton ? focal(ancho) : Math.max(focal(ancho), alto * FOCAL_VERTICAL)
    const escala = canvas.width / ancho
    v.centro = { x: Math.round(canvas.width / 2) / escala, y: Math.round(canvas.height / 2) / escala }
    Object.assign(v, { ancho, alto, limites: limitesDe(ancho, alto, v.focal) })
    // La mirilla mide lo mismo que en Valorant a pantalla completa; con el dedo, a un palmo de la cara, algo más.
    const aumento = config.control === 'Táctil' ? devicePixelRatio : Math.max(1, (innerHeight * devicePixelRatio) / 1080)
    setPantalla((antes) => (antes.x === v.centro.x && antes.y === v.centro.y && antes.escala === escala && antes.aumento === aumento
      ? antes : { ...v.centro, escala, aumento }))
    poner(ajustarAlCampo(v.partida, momento(jugado())))
    // Al cambiar de tamaño se borra el canvas: se pinta ya, sin esperar al siguiente fotograma.
    fotograma()
  })
  useEffect(() => {
    vivo.current.puntero = { x: 0, y: 0 }
    if (mira.current) mira.current.style.transform = ''
    medir()
  }, [config.control, mira])

  const paleta = useRef<ReturnType<typeof leerPaleta>>(null)
  const quieto = useRef(false)
  const fotograma = useEffectEvent(() => {
    const [v, canvas] = [vivo.current, lienzo.current]
    const ctx = canvas?.getContext('2d', { alpha: false })
    if (!canvas || !ctx || !canvas.width || !v.ancho) return
    paleta.current ??= leerPaleta()
    const ahora = performance.now()
    let ms = jugado(ahora)
    if (v.corriendo) {
      if (config.segundos && ms >= config.segundos * 1000) { terminar(true); ms = v.jugado } else {
        const r = avanzar(v.partida, momento(ms))
        poner(r.partida)
        mostrar(r.suceso)
        v.pintado = ms
        v.fotogramas++
        setSegundos(config.segundos ? Math.max(0, Math.ceil(config.segundos - ms / 1000)) : Math.floor(ms / 1000))
      }
    }
    const vista = { ctx, colores: paleta.current, camara: v.camara, ancho: canvas.width, alto: canvas.height, focal: (v.focal * canvas.width) / v.ancho }
    prepararLienzo(vista)
    const p = v.partida
    dibujarSala(vista, conBots(p) ? SALA_BOTS : SALA_BOLAS)
    if (!conBots(p)) dibujarBolas(vista, p as PartidaAim, v.destellos, ahora, colorBolas)
    // En la primera cuenta atrás de Flicks no se enseña dónde van a salir.
    else if (v.iniciada || fase === 'listo' || p.modo === 'Trigger') dibujarBots(vista, p, v.efectos, ms, ahora, quieto.current)
  })
  useEffect(() => {
    const canvas = lienzo.current!
    quieto.current = matchMedia('(prefers-reduced-motion: reduce)').matches
    const observador = new ResizeObserver(([e]) => {
      // En píxeles exactos de la pantalla cuando el navegador los da (Safari no), para que nada salga borroso.
      const exacto = e.devicePixelContentBoxSize?.[0]
      medir(exacto?.inlineSize, exacto?.blockSize)
    })
    try { observador.observe(canvas, { box: 'device-pixel-content-box' }) } catch { observador.observe(canvas) }
    let id = requestAnimationFrame(function pinta() {
      fotograma()
      id = requestAnimationFrame(pinta)
    })
    return () => { observador.disconnect(); cancelAnimationFrame(id) }
  }, [])

  return {
    caja, lienzo, fase, cuenta, segundos, partida, avisos, error, pantalla, empezar, pausar,
    disparar: (cuando: number) => disparo(cuando),
    finalizar: () => terminar(false),
    reiniciarOleada: () => {
      const { partida: p } = vivo.current
      if (p.modo === 'Flicks') poner(reiniciarOleada(p, momento(jugado())))
    },
  }
}

function soltar(el: HTMLElement | null) {
  if (document.pointerLockElement) document.exitPointerLock()
  if (el && document.fullscreenElement === el) void document.exitFullscreen()
}
