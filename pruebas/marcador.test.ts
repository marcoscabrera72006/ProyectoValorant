import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conError, conImpacto, disparosValidos, hsDe, MARCADOR_VACIO, mediaDe, mejorDe, precisionDe } from '../src/lib/marcador'

test('sin datos no hay porcentajes inventados ni NaN', () => {
  assert.deepEqual([precisionDe(MARCADOR_VACIO), hsDe(MARCADOR_VACIO), mediaDe([]), mejorDe([])], [null, null, null, null])
  const soloErrores = conError(conError(MARCADOR_VACIO, 'anticipados'), 'expirados', 0)
  assert.deepEqual([precisionDe(soloErrores), hsDe(soloErrores), disparosValidos(soloErrores)], [null, null, 0])
})

test('fórmulas', () => {
  const m = { cabeza: 6, cuerpo: 2, fallos: 4 }
  assert.equal(precisionDe(m), 66.7)
  assert.equal(hsDe(m), 75)
  assert.equal(mediaDe([200, 300, 250]), 250)
  assert.equal(mejorDe([200, 180.5, 250]), 180.5)
  assert.equal(precisionDe({ cabeza: 0, cuerpo: 0, fallos: 3 }), 0)
})

test('racha: suma puntos hasta un tope, se corta al fallar y se recuerda la mejor', () => {
  let m = MARCADOR_VACIO
  const ganados: number[] = []
  for (let i = 0; i < 13; i++) { const r = conImpacto(m, 'cabeza', 100); m = r.marcador; ganados.push(r.ganados) }
  assert.deepEqual(ganados, [100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 150, 150, 150])
  m = conError(m, 'fallos')
  assert.deepEqual([m.racha, m.rachaMaxima], [0, 13])
  assert.equal(conError(MARCADOR_VACIO, 'fallos').puntos, 0, 'los puntos no bajan de cero')
})
