/** Sonidos del calentamiento de aim, generados al momento con Web Audio: no hay archivos que descargar. */
let audio: AudioContext | null = null

/** Los navegadores solo dejan sonar después de un clic: hay que llamarla al empezar. */
export function prepararSonido() {
  audio ??= new AudioContext()
  void audio.resume()
}

const SONIDOS = {
  acierto: { onda: 'sine', de: 740, a: 1180, segundos: 0.09, volumen: 0.16 },
  fallo: { onda: 'triangle', de: 190, a: 95, segundos: 0.13, volumen: 0.14 },
} as const

export function sonar(cual: keyof typeof SONIDOS) {
  if (!audio) return
  const { onda, de, a, segundos, volumen } = SONIDOS[cual]
  const t = audio.currentTime
  const tono = new OscillatorNode(audio, { type: onda, frequency: de })
  const nivel = new GainNode(audio, { gain: 0 })
  tono.frequency.exponentialRampToValueAtTime(a, t + segundos)
  // Subida y bajada suaves, para que no suene un chasquido al cortar.
  nivel.gain.setValueAtTime(0, t)
  nivel.gain.linearRampToValueAtTime(volumen, t + 0.005)
  nivel.gain.exponentialRampToValueAtTime(0.001, t + segundos)
  tono.connect(nivel).connect(audio.destination)
  tono.start(t)
  tono.stop(t + segundos)
}
