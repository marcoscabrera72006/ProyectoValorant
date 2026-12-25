import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { sound } from '../src/lib/sound'
import { resetSpike, spikeState, updateSpike } from '../src/lib/spike'
import type { SpikeVisual } from '../src/lib/spikeVisual'

/** Lo que suena y lo que se ve, apuntado en orden con el tiempo que queda. */
let sonidos: string[] = []
const pitidos: { queda: number; urgencia: number }[] = []
sound.playSpikeBeep = (u = 0) => { pitidos.push({ queda: spikeState.timeLeft, urgencia: u }) }
for (const n of ['playDefuseStart', 'playHalfDefuse', 'playDefuseComplete', 'playSpikeExplode'] as const) sound[n] = () => { sonidos.push(n) }
let vista = { pulsos: 0, explotada: 0, mitad: false }
const visual = {
  update: (_: number, mitad: boolean) => { vista.mitad = mitad }, triggerPulse: () => { vista.pulsos++ },
  setExploded: () => { vista.explotada++ }, reset: () => { vista = { pulsos: 0, explotada: 0, mitad: false } },
} as unknown as SpikeVisual
const pasa = (segundos: number, tecla = false, distancia = 1) => { for (let i = 0; i < Math.round(segundos * 60); i++) updateSpike(1 / 60, tecla, distancia, visual) }

beforeEach(() => { sonidos = []; pitidos.length = 0; resetSpike(true, visual) })

test('el pitido se acelera por tramos y va a la vez que el anillo', () => {
  pasa(46)
  const tramo = (de: number, a: number) => pitidos.filter((p) => p.queda <= de && p.queda > a)
  const [t0, t1, t2, t3] = [tramo(45, 20.01), tramo(19.99, 10.01), tramo(9.99, 5.01), tramo(4.99, 0)]
  assert.deepEqual([t0, t1, t2, t3].map((t) => [...new Set(t.map((p) => p.urgencia))]), [[0], [1], [2], [3]])
  // 1, 2, 4 y 8 pitidos por segundo.
  for (const [t, esperados] of [[t0, 25], [t1, 20], [t2, 20], [t3, 40]] as const) assert.ok(Math.abs(t.length - esperados) <= 2, `${t.length} en vez de ${esperados}`)
  assert.equal(vista.pulsos, pitidos.length)
})
test('a los 45 segundos explota, una sola vez', () => {
  pasa(44.9)
  assert.equal(spikeState.status, 'planted')
  pasa(2)
  assert.deepEqual([spikeState.status, vista.explotada, sonidos], ['exploded', 1, ['playSpikeExplode']])
})
test('soltar antes de la mitad vuelve a cero', () => {
  pasa(3.3, true)
  assert.equal(spikeState.halfDefused, false)
  pasa(0.1)
  assert.deepEqual([spikeState.defuseProgress, spikeState.isDefusing, sonidos], [0, false, ['playDefuseStart']])
})
test('pasada la mitad se guarda en 3,5 s y al volver solo faltan otros 3,5', () => {
  pasa(5, true)
  assert.deepEqual([spikeState.halfDefused, vista.mitad], [true, true])
  pasa(1)
  assert.equal(spikeState.defuseProgress, 3.5)
  pasa(3.4, true)
  assert.equal(spikeState.status, 'planted')
  pasa(0.2, true)
  assert.equal(spikeState.status, 'defused')
  assert.deepEqual(sonidos, ['playDefuseStart', 'playHalfDefuse', 'playDefuseStart', 'playDefuseComplete'])
})
test('la muesca suena una vez por ronda y hay que estar a menos de 2,5 metros', () => {
  pasa(4, true, 2.5)
  assert.deepEqual([spikeState.defuseProgress, sonidos], [0, []])
  pasa(4, true, 2.49)
  pasa(0.2, true, 3)
  assert.equal(spikeState.defuseProgress, 3.5)
  pasa(1, true, 1)
  assert.equal(sonidos.filter((s) => s === 'playHalfDefuse').length, 1)
})
test('desactivarla de un tirón son 7 segundos, y ya no puede explotar', () => {
  pasa(30)
  pasa(7.05, true)
  assert.equal(spikeState.status, 'defused')
  pasa(20)
  assert.deepEqual([spikeState.status, vista.explotada], ['defused', 0])
})
test('sin cuenta atrás no pita, no explota y no se desactiva', () => {
  resetSpike(false, visual)
  pasa(60, true)
  assert.deepEqual([spikeState.status, spikeState.timeLeft, pitidos.length, sonidos], ['planted', 45, 0, []])
})
