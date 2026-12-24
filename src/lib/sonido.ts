import { contextoAudio, pulso, type Pulso } from './audio'

/** Sonidos del entrenamiento de aim, generados al momento con Web Audio: no hay archivos que descargar. */
const SONIDOS = {
  // Gridshot y Microshot.
  acierto: [{ tipo: 'sine', de: 740, a: 1180, segundos: 0.09, volumen: 0.16 }],
  // Un golpe metálico y agudo en la cabeza, y uno seco y grave en el cuerpo.
  cabeza: [
    { tipo: 'triangle', de: 2100, a: 1250, segundos: 0.07, volumen: 0.13 },
    { tipo: 'sine', de: 1320, a: 1980, tras: 0.012, segundos: 0.12, volumen: 0.1 },
  ],
  cuerpo: [{ tipo: 'triangle', de: 420, a: 210, segundos: 0.08, volumen: 0.15, filtroHz: 1400 }],
  perfecto: [
    { tipo: 'sine', de: 880, a: 900, segundos: 0.07, volumen: 0.1 },
    { tipo: 'sine', de: 1320, a: 1350, tras: 0.05, segundos: 0.14, volumen: 0.11 },
  ],
  anticipado: [{ tipo: 'sawtooth', de: 230, a: 120, segundos: 0.17, volumen: 0.08, filtroHz: 900 }],
  tarde: [{ tipo: 'sine', de: 330, a: 220, segundos: 0.16, volumen: 0.08 }],
  fallo: [{ tipo: 'triangle', de: 190, a: 95, segundos: 0.13, volumen: 0.14 }],
  fin: [523, 659, 784].map((n, i) => ({ tipo: 'sine', de: n, a: n, tras: i * 0.1, segundos: 0.2, volumen: 0.1 })),
} satisfies Record<string, Pulso[]>
export type SonidoAim = keyof typeof SONIDOS

const sonando = new Set<OscillatorNode>()

/** Hay que llamarla en el clic que empieza la partida: antes de uno, el navegador no deja sonar nada. */
export const prepararSonido = () => { contextoAudio() }

export function sonar(cual: SonidoAim) {
  const ctx = contextoAudio()
  if (!ctx) return
  for (const p of SONIDOS[cual] as Pulso[]) {
    const tono = pulso(ctx, p)
    sonando.add(tono)
    tono.onended = () => sonando.delete(tono)
  }
}
/** Corta lo que esté sonando, al silenciar o al salir a medias. */
export function callar() {
  for (const tono of sonando) tono.stop()
  sonando.clear()
}
