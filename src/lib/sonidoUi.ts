/**
 * Sonidos tácticos de interfaz generados en tiempo real con Web Audio API.
 * Sin archivos externos, latencia cero y volumen muy contenido estilo cliente oficial.
 */

const CLAVE_PREFERENCIA = 'melo_sonido_ui'

export type SonidoUi = 'navegar' | 'accion' | 'suave' | 'abrir' | 'exito' | 'error'

let contexto: AudioContext | null = null
let activoCache: boolean | null = null
const oyentes = new Set<() => void>()

export function sonidoUiActivo(): boolean {
  if (activoCache !== null) return activoCache
  try {
    const guardado = localStorage.getItem(CLAVE_PREFERENCIA)
    activoCache = guardado === null ? true : guardado === '1'
  } catch {
    activoCache = true
  }
  return activoCache
}

export function fijarSonidoUi(activo: boolean) {
  activoCache = activo
  try {
    localStorage.setItem(CLAVE_PREFERENCIA, activo ? '1' : '0')
  } catch {
    // Si el navegador bloquea storage, mantenemos el estado en memoria.
  }
  if (activo) sonarUi('accion')
  oyentes.forEach((fn) => fn())
}

export function suscribirSonidoUi(fn: () => void): () => void {
  oyentes.add(fn)
  return () => { oyentes.delete(fn) }
}

function obtenerContexto(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!contexto) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    contexto = new Ctx()
  }
  if (contexto.state === 'suspended') void contexto.resume()
  return contexto
}

/** Pulso tonal muy breve con envolvente limpia para evitar chasquidos. */
function pulso(
  ctx: AudioContext,
  opts: {
    tipo: OscillatorType
    de: number
    a: number
    inicio: number
    duracion: number
    volumen: number
    filtroHz?: number
  },
) {
  const osc = new OscillatorNode(ctx, { type: opts.tipo, frequency: opts.de })
  const gain = new GainNode(ctx, { gain: 0.0001 })
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.a), opts.inicio + opts.duracion)

  const ataque = Math.min(0.004, opts.duracion * 0.25)
  gain.gain.setValueAtTime(0.0001, opts.inicio)
  gain.gain.linearRampToValueAtTime(opts.volumen, opts.inicio + ataque)
  gain.gain.exponentialRampToValueAtTime(0.0001, opts.inicio + opts.duracion)

  if (opts.filtroHz) {
    const filtro = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: opts.filtroHz })
    osc.connect(filtro).connect(gain).connect(ctx.destination)
  } else {
    osc.connect(gain).connect(ctx.destination)
  }

  osc.start(opts.inicio)
  osc.stop(opts.inicio + opts.duracion + 0.01)
}

export function sonarUi(tipo: SonidoUi) {
  if (!sonidoUiActivo()) return
  const ctx = obtenerContexto()
  if (!ctx) return
  const t = ctx.currentTime

  switch (tipo) {
    case 'suave':
      // Micro-tick mecánico seco (botones secundarios, iconos, filtros).
      pulso(ctx, { tipo: 'triangle', de: 1150, a: 420, inicio: t, duracion: 0.022, volumen: 0.045, filtroHz: 2400 })
      break
    case 'navegar':
      // Click táctico limpio con ligera cola metálica (cambio de sección / pestaña).
      pulso(ctx, { tipo: 'triangle', de: 860, a: 520, inicio: t, duracion: 0.032, volumen: 0.055, filtroHz: 2200 })
      pulso(ctx, { tipo: 'sine', de: 1480, a: 1240, inicio: t + 0.006, duracion: 0.026, volumen: 0.025 })
      break
    case 'accion':
      // Confirmación nítida de dos golpes sutiles (CTA rojo/verde, interruptores).
      pulso(ctx, { tipo: 'triangle', de: 620, a: 840, inicio: t, duracion: 0.034, volumen: 0.065, filtroHz: 2600 })
      pulso(ctx, { tipo: 'sine', de: 1240, a: 1480, inicio: t + 0.024, duracion: 0.045, volumen: 0.038 })
      break
    case 'abrir':
      // Barrido ascendente discreto (abrir modal o paleta de comandos).
      pulso(ctx, { tipo: 'sine', de: 420, a: 760, inicio: t, duracion: 0.055, volumen: 0.042, filtroHz: 1800 })
      break
    case 'exito':
      // Acorde corto y limpio de confirmación (toast positivo).
      pulso(ctx, { tipo: 'sine', de: 660, a: 660, inicio: t, duracion: 0.075, volumen: 0.048 })
      pulso(ctx, { tipo: 'sine', de: 990, a: 990, inicio: t + 0.055, duracion: 0.11, volumen: 0.042 })
      break
    case 'error':
      // Pulso grave y corto (toast de error).
      pulso(ctx, { tipo: 'triangle', de: 240, a: 165, inicio: t, duracion: 0.09, volumen: 0.06, filtroHz: 900 })
      break
  }
}

/**
 * Delegación global ligera: clasifica el elemento pulsado y dispara el sonido apropiado
 * sin acoplar lógica de audio a cada botón de la aplicación.
 */
export function instalarSonidosGlobales(): () => void {
  const alPulsar = (e: PointerEvent) => {
    if (e.button !== 0) return
    const objetivo = e.target
    if (!(objetivo instanceof Element)) return
    const interactivo = objetivo.closest('button, a[href], [role="switch"], [role="button"]')
    if (!interactivo) return
    if (interactivo.hasAttribute('disabled') || interactivo.getAttribute('aria-disabled') === 'true') return
    if (interactivo.getAttribute('data-sin-sonido') === '1') return

    const clases = interactivo.classList
    if (clases.contains('btn-rojo') || clases.contains('btn-verde') || interactivo.getAttribute('role') === 'switch') {
      sonarUi('accion')
      return
    }
    if (interactivo.tagName === 'A' || interactivo.hasAttribute('aria-pressed')) {
      sonarUi('navegar')
      return
    }
    sonarUi('suave')
  }

  document.addEventListener('pointerdown', alPulsar, { passive: true })
  return () => document.removeEventListener('pointerdown', alPulsar)
}
