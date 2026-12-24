/**
 * Sonidos tácticos de interfaz generados en tiempo real con Web Audio API.
 * Sin archivos externos, latencia cero y volumen muy contenido estilo cliente oficial.
 */
import { contextoAudio, pulso } from './audio'

const CLAVE_PREFERENCIA = 'melo_sonido_ui'

export type SonidoUi = 'navegar' | 'accion' | 'suave' | 'abrir' | 'exito' | 'error'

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

export function sonarUi(tipo: SonidoUi) {
  if (!sonidoUiActivo()) return
  const ctx = contextoAudio()
  if (!ctx) return

  switch (tipo) {
    case 'suave':
      // Micro-tick mecánico seco (botones secundarios, iconos, filtros).
      pulso(ctx, { tipo: 'triangle', de: 1150, a: 420, segundos: 0.022, volumen: 0.045, filtroHz: 2400 })
      break
    case 'navegar':
      // Click táctico limpio con ligera cola metálica (cambio de sección / pestaña).
      pulso(ctx, { tipo: 'triangle', de: 860, a: 520, segundos: 0.032, volumen: 0.055, filtroHz: 2200 })
      pulso(ctx, { tipo: 'sine', de: 1480, a: 1240, tras: 0.006, segundos: 0.026, volumen: 0.025 })
      break
    case 'accion':
      // Confirmación nítida de dos golpes sutiles (CTA rojo/verde, interruptores).
      pulso(ctx, { tipo: 'triangle', de: 620, a: 840, segundos: 0.034, volumen: 0.065, filtroHz: 2600 })
      pulso(ctx, { tipo: 'sine', de: 1240, a: 1480, tras: 0.024, segundos: 0.045, volumen: 0.038 })
      break
    case 'abrir':
      // Barrido ascendente discreto (abrir modal o paleta de comandos).
      pulso(ctx, { tipo: 'sine', de: 420, a: 760, segundos: 0.055, volumen: 0.042, filtroHz: 1800 })
      break
    case 'exito':
      // Acorde corto y limpio de confirmación (toast positivo).
      pulso(ctx, { tipo: 'sine', de: 660, a: 660, segundos: 0.075, volumen: 0.048 })
      pulso(ctx, { tipo: 'sine', de: 990, a: 990, tras: 0.055, segundos: 0.11, volumen: 0.042 })
      break
    case 'error':
      // Pulso grave y corto (toast de error).
      pulso(ctx, { tipo: 'triangle', de: 240, a: 165, segundos: 0.09, volumen: 0.06, filtroHz: 900 })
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
