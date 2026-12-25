import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COLOR_BOLA_DE_SERIE, COLORES_BOLA } from '../src/data/bolas'
import { colorBolas, contraste, seConfunde } from '../src/lib/colorBolas'

// La pared del campo: --color-carta en src/index.css.
const PARED = '#1a2634'

test('cada uno ve su color y, sin elegir ninguno, el de serie', () => {
  assert.equal(colorBolas({ color_bolas: '#3ee06a' }), '#3ee06a')
  for (const nada of [null, {}, { color_bolas: null }, { color_bolas: 'verde' }, { color_bolas: '#fff' }]) assert.equal(colorBolas(nada), COLOR_BOLA_DE_SERIE)
})

test('avisa de los colores que se confunden con la pared, y ninguno de los que se ofrecen lo hace', () => {
  assert.equal(Math.round(contraste('#000000', '#ffffff')), 21)
  assert.equal(contraste(PARED, PARED), 1)
  for (const oscuro of ['#000000', '#0000ff', '#33475b', PARED]) assert.ok(seConfunde(oscuro, PARED), oscuro)
  for (const { color, nombre } of COLORES_BOLA) {
    assert.match(color, /^#[0-9a-f]{6}$/, 'así lo exige la base de datos')
    assert.ok(contraste(color, PARED) > 3, nombre)
  }
})
