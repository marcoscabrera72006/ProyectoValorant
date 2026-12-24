/** El único AudioContext de la web: lo comparten los sonidos de la interfaz y los del entrenamiento. */
let contexto: AudioContext | null = null

/** Los navegadores solo dejan sonar después de un clic, así que hay que llamarla a partir de uno. `null` si no hay Web Audio. */
export function contextoAudio(): AudioContext | null {
  const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Contexto) return null
  contexto ??= new Contexto()
  if (contexto.state === 'suspended') void contexto.resume()
  return contexto
}

export interface Pulso {
  tipo: OscillatorType
  de: number
  a: number
  /** Segundos desde ahora. */
  tras?: number
  segundos: number
  volumen: number
  filtroHz?: number
}

/** Un tono muy breve que sube y baja con suavidad, para que no suene un chasquido al cortar. */
export function pulso(ctx: AudioContext, { tipo, de, a, tras = 0, segundos, volumen, filtroHz }: Pulso): OscillatorNode {
  const inicio = ctx.currentTime + tras
  const tono = new OscillatorNode(ctx, { type: tipo, frequency: de })
  const nivel = new GainNode(ctx, { gain: 0.0001 })
  tono.frequency.setValueAtTime(de, inicio)
  tono.frequency.exponentialRampToValueAtTime(Math.max(20, a), inicio + segundos)
  nivel.gain.setValueAtTime(0.0001, inicio)
  nivel.gain.linearRampToValueAtTime(volumen, inicio + Math.min(0.004, segundos * 0.25))
  nivel.gain.exponentialRampToValueAtTime(0.0001, inicio + segundos)
  const salida = filtroHz ? tono.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: filtroHz })) : tono
  salida.connect(nivel).connect(ctx.destination)
  tono.start(inicio)
  tono.stop(inicio + segundos + 0.01)
  return tono
}
