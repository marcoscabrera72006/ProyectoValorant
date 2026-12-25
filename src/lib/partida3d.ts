import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import * as THREE from 'three'
import { ARMAS, ARMAS_IDS, DISPARO_BOT, DISPAROS_GRAFICA, REACCION_BOT, VIDA_JUGADOR, type ArmaId } from '../data/entreno3d'
import type { BlockGeometry, SiteScenario, Site3DConfig, TrainingMode, Vec3 } from '../data/maps3d/types'
import { useValorantPointerLock } from '../hooks/useValorantPointerLock'
import type { Ajustes3D } from './ajustes3d'
import { armaNueva, avanzarArma, cambiarArma, danoDe, disparar, recargar, type DisparoHecho, type Zona } from './armas3d'
import { avanzarBots, crearBots, ojosDe, rayoBots, vivos, type Bot } from './bots3d'
import { Escena3D } from './escena3d'
import { buildCollidersFromGeometry, updatePlayerMovement, type Box2D, type InputState } from './fpsMovement'
import { direccionDe, esSolido, rayoMundo, sobre } from './mundo3d'
import type { PantallaMira } from './partidaAim'
import { escalaMovimiento } from './raton'
import { apuntarDisparo, apuntarRonda, cuentaNueva, GANADAS, type Cuenta3D, type Motivo, type ZonaElegida } from './sesion3d'
import { sound } from './sound'
import { DEFUSE_DISTANCIA, resetSpike, SPIKE_SEGUNDOS, spikeState, updateSpike } from './spike'

/**
 * El entrenador 3D por dentro: ratón, teclado, reloj, reglas y dibujo, en un único bucle de requestAnimationFrame.
 * Lo que cambia en cada fotograma vive en `vivo` y no pasa por React; a la pantalla solo le llega `hud`, y solo si cambia.
 */
export type Fase3D = 'esperando' | 'jugando' | 'pausa' | 'fin'
export interface Barra { id: number; movimiento: number; recoil: number }
export interface Hud3D {
  arma: ArmaId; balas: number; recargando: boolean
  vida: number; bots: number; total: number; segundos: number
  spike: { segundos: number; progreso: number; mitad: boolean; desactivando: boolean; cerca: boolean } | null
  /** Pasos de la guía ya limpios. */
  pasos: string
  /** El último impacto y la última bala que te han dado: cambian de `id` para poder repetir la animación. */
  golpe: { id: number; zona: Zona; dano: number; baja: boolean; callout: string } | null
  herida: number
}
export interface Resultado3D { motivo: Motivo; ganada: boolean; ms: number; disparos: number; cabeza: number; cuerpo: number; limpios: number }

const HUD_INICIAL: Hud3D = { arma: 'Vandal', balas: 25, recargando: false, vida: VIDA_JUGADOR, bots: 0, total: 0, segundos: 0, spike: null, pasos: '', golpe: null, herida: 0 }
// Al soltar el ratón con Esc, Chrome no deja volver a capturarlo hasta pasados 1,25 segundos.
const MS_TRAS_ESC = 1300
/** Lo que se sigue viendo la zona después de acabar la ronda, antes de soltar el ratón. */
const S_DESPUES = 0.75
/** Los saltos largos (cambiar de pestaña, un tirón) se reparten en pasos cortos: si no, se atravesarían las paredes. */
const PASO = 1 / 60
const SALTO_MAXIMO = 0.25
const TECLAS: Record<string, keyof InputState> = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd' }
const TECLA_DEFUSE = 'Digit4'
/** Las que el navegador usa con Ctrl. A pantalla completa, Chrome, Edge y Opera las dejan para el juego. */
const TECLAS_RESERVADAS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyG', 'KeyT', 'KeyN', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Tab']

interface Opciones {
  site: Site3DConfig
  zona: ZonaElegida
  ajustes: Ajustes3D
  sensibilidad: number
  cambiar: (a: Partial<Ajustes3D>) => void
  /** Al cambiar de zona, al salir o al esconder la página: lo que se lleva jugado. */
  alGuardar: (c: Cuenta3D, cuando: 'cierre' | 'copia') => void
}

export function usePartida3D({ site, zona, ajustes, sensibilidad, cambiar, alGuardar }: Opciones) {
  const caja = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera>(null)
  const [fase, setFase] = useState<Fase3D>('esperando')
  const [hud, setHud] = useState(HUD_INICIAL)
  const [barras, setBarras] = useState<Barra[]>([])
  const [resultado, setResultado] = useState<Resultado3D | null>(null)
  const [error, setError] = useState('')
  const [roto, setRoto] = useState('')
  const [pantalla, setPantalla] = useState<PantallaMira>({ x: 0, y: 0, escala: 1, aumento: 1 })
  // Sin lectura directa, el movimiento llega en píxeles de la web y no en pasos del ratón: ver raton.ts.
  const [escalaRaton, setEscalaRaton] = useState(1)
  const [fps, setFps] = useState(0)

  const { rawInputActive, lock, unlock, setViewAngles, yawRef, pitchRef } = useValorantPointerLock({
    cameraRef, canvasRef, sensitivity: sensibilidad, calibrationFactor: ajustes.calibracion * escalaRaton,
  })

  const vivo = useRef({
    escena: null as Escena3D | null, fase: 'esperando' as Fase3D,
    escenario: site.entry as SiteScenario, solidos: [] as BlockGeometry[], choques: [] as Box2D[], bots: [] as Bot[],
    arma: armaNueva(ajustes.arma), velocidad: new THREE.Vector3(), ritmo: 0,
    teclas: { w: false, a: false, s: false, d: false } as InputState, gatillo: false, defuse: false,
    /** Segundos de juego de esta ronda: los relojes de las armas van con él, así que la pausa los para. */
    reloj: 0, vida: VIDA_JUGADOR, fin: null as { motivo: Motivo; a: number } | null,
    ronda: { cabeza: 0, cuerpo: 0, fallos: 0, limpios: 0 },
    cuenta: cuentaNueva(zona), hechos: new Set<number>(), golpe: null as Hud3D['golpe'], heridas: 0,
    anterior: 0, sucio: true, soltado: -MS_TRAS_ESC, disparos: 0, muestras: { desde: 0, n: 0 },
  })
  const montado = useRef(false)
  const pidiendo = useRef(false)

  const irA = useCallback((f: Fase3D) => {
    const v = vivo.current
    v.fase = f
    v.sucio = true
    if (f !== 'jugando') { v.gatillo = v.defuse = false; Object.assign(v.teclas, { w: false, a: false, s: false, d: false }) }
    setFase(f)
  }, [])

  const publicar = useEffectEvent(() => {
    const v = vivo.current
    const s = v.escenario.spikePosition
    const conSpike = zona.modo === 'retake' && ajustes.spike && s
    const camara = cameraRef.current!.position
    const nuevo: Hud3D = {
      arma: v.arma.arma, balas: v.arma.balas[v.arma.arma], recargando: v.arma.recargaHasta !== null,
      vida: v.vida, bots: vivos(v.bots).length, total: v.bots.length, segundos: Math.floor(v.reloj),
      spike: conSpike ? {
        segundos: Math.ceil(spikeState.timeLeft), progreso: Math.round(spikeState.defuseProgress * 20) / 20, mitad: spikeState.halfDefused,
        desactivando: spikeState.isDefusing, cerca: Math.hypot(camara.x - s[0], camara.z - s[2]) < DEFUSE_DISTANCIA,
      } : null,
      pasos: [...v.hechos].join(','), golpe: v.golpe, herida: v.heridas,
    }
    setHud((h) => (JSON.stringify(h) === JSON.stringify(nuevo) ? h : nuevo))
  })

  /** Coloca al jugador y a los bots para otra ronda. No toca la geometría ni lo que se lleva contado. */
  const colocar = useEffectEvent(() => {
    const v = vivo.current
    const { escena } = v
    if (!escena) return
    const e = v.escenario
    v.bots = crearBots(e.bots, Math.random)
    v.arma = armaNueva(ajustes.arma)
    v.velocidad.set(0, 0, 0)
    Object.assign(v, { ritmo: 0, reloj: 0, vida: VIDA_JUGADOR, fin: null, hechos: new Set(), golpe: null, sucio: true, ronda: { cabeza: 0, cuerpo: 0, fallos: 0, limpios: 0 } })
    escena.camara.position.set(e.playerSpawn[0], 1.62, e.playerSpawn[2])
    setViewAngles(e.playerInitialYaw)
    escena.ponerBots(v.bots)
    escena.marcarPasos(v.hechos)
    escena.limpiarMarcas()
    escena.ponerArma(v.arma.arma)
    resetSpike(zona.modo === 'retake' && ajustes.spike && !!e.spikePosition, escena.spike ?? undefined)
    // Un paso de cero segundos deja a cada bot en su sitio también con el movimiento apagado.
    avanzarBots(v.bots, 0, { reaccion: null, movimiento: ajustes.movimiento, jugador: [0, 0, 0], solidos: [], azar: Math.random })
    setBarras([])
    setResultado(null)
    if (v.fase === 'fin') irA('pausa')
    publicar()
  })

  const cerrarCuenta = useEffectEvent((cuando: 'cierre' | 'copia') => alGuardar(vivo.current.cuenta, cuando))

  // Cambiar de zona solo cambia las piezas: el renderizador, la cámara y el bucle siguen siendo los mismos.
  const cargar = useEffectEvent((anterior: { site: Site3DConfig; modo: TrainingMode } | null) => {
    const v = vivo.current
    const { escena } = v
    if (!escena) return
    if (anterior) { cerrarCuenta('cierre'); v.cuenta = cuentaNueva(zona) }
    v.escenario = site[zona.modo]
    if (anterior?.site !== site) {
      v.solidos = site.geometry.filter(esSolido)
      v.choques = buildCollidersFromGeometry(site.geometry)
      escena.ponerSite(site.geometry)
    }
    escena.ponerSpike(zona.modo === 'retake' ? v.escenario.spikePosition ?? null : null)
    escena.ponerGuia(v.escenario.clearingRoute)
    escena.verGuia(ajustes.guia)
    colocar()
  })
  const cargada = useRef<{ site: Site3DConfig; modo: TrainingMode } | null>(null)

  // ---------------------------------------------------------------- disparos
  const acabar = useEffectEvent((motivo: Motivo) => {
    const v = vivo.current
    if (v.fin) return
    v.fin = { motivo, a: v.reloj + S_DESPUES }
    v.gatillo = false
    apuntarRonda(v.cuenta, motivo, v.reloj * 1000, ajustes.combate)
  })
  const alAcabar = useEffectEvent(() => {
    const v = vivo.current
    const { motivo, a } = v.fin!
    const { cabeza, cuerpo, fallos, limpios } = v.ronda
    setResultado({ motivo, ganada: GANADAS.has(motivo), ms: (a - S_DESPUES) * 1000, disparos: cabeza + cuerpo + fallos, cabeza, cuerpo, limpios })
    irA('fin')
    unlock()
    cerrarCuenta('copia')
  })

  const intentarDisparo = useEffectEvent((seguido: boolean) => {
    const v = vivo.current
    const camara = cameraRef.current
    if (!camara || !v.escena || v.fase !== 'jugando' || v.fin || spikeState.isDefusing) return
    const d: DisparoHecho | null = disparar(v.arma, v.reloj, seguido, v.ritmo, ajustes.deadzone, Math.random)
    if (!d) { if (!seguido && v.arma.recargaHasta !== null) sound.playEmptyClick(); return }
    if (d.arma === 'Vandal') sound.playVandal(); else sound.playPhantom()

    const origen = camara.position.toArray() as Vec3
    const hacia = direccionDe(yawRef.current, pitchRef.current, d.desvio)
    const pared = rayoMundo(origen, hacia, v.solidos)
    const dado = rayoBots(origen, hacia, v.bots, pared?.distancia ?? 120)
    v.escena.trazar(null, dado ? sobre(origen, hacia, dado.distancia) : pared?.punto ?? sobre(origen, hacia, 90))
    apuntarDisparo(v.cuenta, d, dado?.zona ?? null)
    v.ronda[dado?.zona ?? 'fallos']++
    if (d.movimiento === 0) v.ronda.limpios++
    const id = ++v.disparos
    setBarras((bs) => [...bs.slice(1 - DISPAROS_GRAFICA), { id, movimiento: d.movimiento, recoil: d.recoil }])

    if (dado) {
      const dano = danoDe(ARMAS[d.arma], dado.zona, dado.distancia)
      dado.bot.vida -= dano
      const baja = dado.bot.vida <= 0
      if (dado.zona === 'cabeza') sound.playHeadshot(); else sound.playBodyshot()
      v.golpe = { id, zona: dado.zona, dano, baja, callout: dado.bot.spawn.callout ?? '' }
      if (baja) {
        v.cuenta.bajas++
        v.escena.tumbar(dado.bot.id)
        for (const s of v.escenario.clearingRoute?.steps ?? []) if (s.linkedBotId === dado.bot.id) v.hechos.add(s.order)
        v.escena.marcarPasos(v.hechos)
        // Con la Spike en marcha, limpiar no basta: hay que desactivarla.
        if (!vivos(v.bots).length && !spikeState.active) acabar('limpia')
      }
    } else if (pared) v.escena.dejarMarca(pared.punto, pared.normal)
    if (v.arma.balas[v.arma.arma] === 0) recargarArma()
  })
  const recargarArma = () => {
    const v = vivo.current
    if (recargar(v.arma, v.reloj)) { sound.playReload(); v.escena?.bajarArma() }
  }

  // ---------------------------------------------------------------- un paso de juego
  const avanzar = useEffectEvent((dt: number) => {
    const v = vivo.current
    const escena = v.escena!
    const { camara } = escena
    v.reloj += dt
    if (v.fin) { if (v.reloj >= v.fin.a) alAcabar(); return }
    v.cuenta.ms += dt * 1000
    avanzarArma(v.arma, v.reloj)

    const spike = v.escenario.spikePosition
    const lejos = spike ? Math.hypot(camara.position.x - spike[0], camara.position.z - spike[2]) : Infinity
    updateSpike(dt, v.defuse, lejos, escena.spike ?? undefined)
    if (spikeState.status === 'exploded') { acabar('explota'); return }
    if (spikeState.status === 'defused') { acabar('desactivada'); return }

    // Desactivando no se anda ni se dispara, como en Valorant.
    const quieto = spikeState.isDefusing
    if (quieto) escena.bajarArma()
    v.ritmo = updatePlayerMovement(camara, v.velocidad, yawRef.current, quieto ? QUIETO : v.teclas, v.choques, dt).speedRatio

    const sucesos = avanzarBots(v.bots, dt, {
      reaccion: ajustes.combate ? REACCION_BOT[ajustes.dificultad] : null, movimiento: ajustes.movimiento,
      jugador: camara.position.toArray() as Vec3, solidos: v.solidos, azar: Math.random,
    })
    for (const s of sucesos) {
      if (s.tipo === 'alerta') { sound.playBotAlert(); continue }
      sound.playBotShot()
      const desvio = s.acierta ? 0 : 0.7
      const { x, y, z } = camara.position
      escena.trazar(ojosDe(s.bot), [x + desvio, y - 0.25, z + desvio])
      if (!s.acierta) continue
      v.vida = Math.max(0, v.vida - DISPARO_BOT.dano)
      v.heridas++
      sound.playHurt()
      if (v.vida === 0) { acabar('muerto'); return }
    }
    if (v.gatillo) intentarDisparo(true)
  })

  const fotograma = useEffectEvent((ahora: number) => {
    const v = vivo.current
    if (!v.escena) return
    const real = Math.max(0, (ahora - v.anterior) / 1000)
    v.anterior = ahora
    const dt = Math.min(SALTO_MAXIMO, real)
    if (v.fase === 'jugando') {
      for (let queda = dt; queda > 1e-6 && v.fase === 'jugando'; queda -= PASO) avanzar(Math.min(PASO, queda))
      // Explotada se queda como está; desactivada, el anillo termina su último pulso.
      if (spikeState.status === 'defused') v.escena.spike?.update(dt, true)
      publicar()
      v.muestras.n++
      if (ahora - v.muestras.desde > 1000) {
        setFps(Math.round((1000 * v.muestras.n) / (ahora - v.muestras.desde)))
        v.muestras = { desde: ahora, n: 0 }
      }
    } else if (!v.sucio) return
    v.escena.pintar(dt, v.bots)
    v.sucio = false
  })

  // ---------------------------------------------------------------- entrar, pausar y salir
  const empezar = useCallback(async () => {
    if (pidiendo.current) return
    pidiendo.current = true
    setError('')
    irA('esperando')
    try {
      const falta = vivo.current.soltado + MS_TRAS_ESC - performance.now()
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta))
      const directo = await lock()
      // Después de capturar: la pantalla completa gasta el permiso que da el clic.
      if (montado.current && !document.fullscreenElement && caja.current?.requestFullscreen) {
        try {
          await caja.current.requestFullscreen()
          await (navigator as Navigator & { keyboard?: { lock?: (teclas: string[]) => Promise<void> } }).keyboard?.lock?.(TECLAS_RESERVADAS)
        } catch (e) { console.warn('Se juega sin pantalla completa o sin reservar el teclado:', e) }
      }
      if (!montado.current) { unlock(); return }
      setEscalaRaton(directo ? 1 : escalaMovimiento())
      vivo.current.anterior = performance.now()
      vivo.current.muestras = { desde: performance.now(), n: 0 }
      irA(document.pointerLockElement ? 'jugando' : 'pausa')
    } catch (e) {
      console.warn('No se ha podido capturar el ratón:', e)
      setError('El navegador no ha dejado capturar el ratón. Si te pide permiso, acéptalo, y vuelve a intentarlo.')
      irA('pausa')
    } finally { pidiendo.current = false }
  }, [irA, lock, unlock])

  const pausar = useCallback(() => {
    if (vivo.current.fase !== 'jugando') return
    irA('pausa')
    unlock()
  }, [irA, unlock])
  const reiniciar = () => { colocar(); void empezar() }

  const alPulsarTecla = useEffectEvent((e: KeyboardEvent) => {
    const v = vivo.current
    // En los campos de la pausa se escribe: ahí las teclas no son del juego.
    if (v.fase !== 'jugando' && e.target instanceof HTMLElement && e.target.matches('input:not([type=range]), select, textarea')) return
    if (e.code === 'KeyG' && !e.repeat) { cambiar({ guia: !ajustes.guia }); return }
    if (v.fase === 'pausa' || v.fase === 'fin') { if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); reiniciar() } return }
    if (v.fase !== 'jugando') return
    if (e.code !== 'Escape' && !/^F\d/.test(e.code)) e.preventDefault()
    const direccion = TECLAS[e.code]
    if (direccion) v.teclas[direccion] = true
    if (e.repeat || v.fin) return
    if (e.code === TECLA_DEFUSE) v.defuse = true
    if (e.code === 'KeyR' && !spikeState.isDefusing) recargarArma()
    const arma = ARMAS_IDS.find((a) => e.code === `Digit${ARMAS[a].tecla}`)
    if (arma && cambiarArma(v.arma, arma, v.reloj)) { v.escena?.ponerArma(arma); cambiar({ arma }) }
  })
  const alSoltarTecla = useEffectEvent((e: KeyboardEvent) => {
    const direccion = TECLAS[e.code]
    if (direccion) vivo.current.teclas[direccion] = false
    if (e.code === TECLA_DEFUSE) vivo.current.defuse = false
  })

  useEffect(() => {
    const control = new AbortController()
    const { signal } = control
    document.addEventListener('keydown', (e) => alPulsarTecla(e), { signal })
    document.addEventListener('keyup', (e) => alSoltarTecla(e), { signal })
    document.addEventListener('mousedown', (e) => {
      if (vivo.current.fase !== 'jugando') return
      e.preventDefault()
      if (e.button !== 0) return
      vivo.current.gatillo = true
      intentarDisparo(false)
    }, { signal })
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) vivo.current.gatillo = false
      // Los botones laterales no deben cambiar de página a media ronda.
      if (e.button > 2) e.preventDefault()
    }, { signal })
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) return
      vivo.current.soltado = performance.now()
      pausar()
    }, { signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pausar(); cerrarCuenta('copia') } }, { signal })
    window.addEventListener('pagehide', () => cerrarCuenta('copia'), { signal })
    window.addEventListener('blur', pausar, { signal })
    // Con Ctrl apretado, la W cierra la pestaña: al menos, que pregunte antes.
    window.addEventListener('beforeunload', (e) => { if (vivo.current.fase === 'jugando') e.preventDefault() }, { signal })
    caja.current!.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
    return () => control.abort()
  }, [pausar])

  /** Ajusta el dibujo al tamaño de la ventana y deja la mirilla en el píxel exacto del centro. */
  const medir = useEffectEvent(() => {
    const [v, canvas] = [vivo.current, canvasRef.current]
    if (!canvas || !v.escena) return
    const [ancho, alto] = [canvas.clientWidth, canvas.clientHeight]
    v.escena.medir(ancho, alto)
    const escala = devicePixelRatio
    setPantalla({
      x: Math.round((ancho * escala) / 2) / escala, y: Math.round((alto * escala) / 2) / escala, escala,
      aumento: Math.max(1, (innerHeight * escala) / 1080),
    })
    v.escena.pintar(0, v.bots)
  })

  const montar = useEffectEvent(() => {
    try {
      const escena = new Escena3D(canvasRef.current!)
      vivo.current.escena = escena
      cameraRef.current = escena.camara
    } catch (e) {
      console.error('No se ha podido abrir el entrenador 3D:', e)
      setRoto('Este navegador no puede dibujar en 3D (WebGL). Activa la aceleración por hardware en sus ajustes o prueba con Chrome, Edge u Opera.')
      return
    }
    cargar(null)
    cargada.current = { site, modo: zona.modo }
    medir()
    void empezar()
  })
  useEffect(() => {
    montado.current = true
    montar()
    const observador = new ResizeObserver(() => medir())
    observador.observe(canvasRef.current!)
    let id = requestAnimationFrame(function pinta(ahora) {
      fotograma(ahora)
      id = requestAnimationFrame(pinta)
    })
    const el = caja.current
    const v = vivo.current
    return () => {
      montado.current = false
      cancelAnimationFrame(id)
      observador.disconnect()
      cerrarCuenta('cierre')
      v.escena?.destruir()
      v.escena = null
      cargada.current = null
      if (document.pointerLockElement) document.exitPointerLock()
      if (el && document.fullscreenElement === el) void document.exitFullscreen()
    }
  }, [])

  useEffect(() => {
    const antes = cargada.current
    if (!antes || (antes.site === site && antes.modo === zona.modo)) return
    cargar(antes)
    cargada.current = { site, modo: zona.modo }
  }, [site, zona.modo])
  useEffect(() => { vivo.current.escena?.verGuia(ajustes.guia); vivo.current.sucio = true }, [ajustes.guia, zona.modo, site])
  useEffect(() => { sound.muted = !ajustes.sonido }, [ajustes.sonido])
  // La Spike, los disparos de los bots y su movimiento cambian la ronda entera: se empieza otra.
  const reglas = `${ajustes.spike}|${ajustes.combate}|${ajustes.movimiento}|${ajustes.dificultad}`
  const reglasAntes = useRef(reglas)
  useEffect(() => {
    if (reglasAntes.current === reglas) return
    reglasAntes.current = reglas
    colocar()
  }, [reglas])

  return {
    caja, canvasRef, fase, hud, barras, resultado, error, roto, pantalla, rawInputActive, fps, empezar, pausar, reiniciar,
    segundosSpike: SPIKE_SEGUNDOS,
    /** Lo jugado hasta ahora en esta zona, para enseñarlo en la pausa. */
    cuenta: () => vivo.current.cuenta,
  }
}
const QUIETO: InputState = { w: false, a: false, s: false, d: false }
