import type { RarezaCarta } from '../data/cartasCasino'
import { sonidoUiActivo } from './sonidoUi'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (!sonidoUiActivo() || typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tono(freq: number, dur: number, tipo: OscillatorType = 'sine', vol = 0.08, delay = 0) {
  const c = audio()
  if (!c) return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = tipo
  osc.frequency.setValueAtTime(freq, t0)
  gain.gain.setValueAtTime(0.001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export function sonidoTick() {
  tono(880, 0.04, 'triangle', 0.045)
}

export function sonidoMoneda() {
  tono(1850, 0.09, 'sine', 0.07, 0)
  tono(2480, 0.14, 'sine', 0.06, 0.06)
  tono(3120, 0.16, 'sine', 0.045, 0.12)
}

export function sonidoVictoria() {
  tono(523.25, 0.12, 'triangle', 0.08, 0)
  tono(659.25, 0.12, 'triangle', 0.08, 0.08)
  tono(783.99, 0.22, 'triangle', 0.09, 0.16)
}

export function sonidoCrash() {
  tono(160, 0.25, 'sawtooth', 0.09, 0)
  tono(92, 0.35, 'sawtooth', 0.08, 0.07)
}

export function sonidoRareza(rareza: RarezaCarta) {
  if (rareza === 'reliquia') {
    tono(523.25, 0.16, 'triangle', 0.1, 0)
    tono(659.25, 0.16, 'triangle', 0.1, 0.09)
    tono(783.99, 0.18, 'triangle', 0.11, 0.18)
    tono(1046.5, 0.45, 'sine', 0.12, 0.27)
    tono(1318.5, 0.5, 'sine', 0.09, 0.35)
  } else if (rareza === 'mitica' || rareza === 'legendaria') {
    tono(440, 0.14, 'triangle', 0.09, 0)
    tono(659.25, 0.16, 'triangle', 0.09, 0.09)
    tono(880, 0.32, 'sine', 0.1, 0.18)
  } else if (rareza === 'epica') {
    tono(523.25, 0.12, 'triangle', 0.07, 0)
    tono(783.99, 0.2, 'triangle', 0.08, 0.09)
  } else {
    tono(440, 0.09, 'sine', 0.05, 0)
  }
}
