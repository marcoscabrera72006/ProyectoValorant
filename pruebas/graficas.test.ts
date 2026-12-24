import assert from 'node:assert/strict'
import { test } from 'node:test'
import { escalaDe, indiceEn, puntosDe } from '../src/lib/graficas'
import { semilla } from './azar'

test('el eje siempre contiene los datos, con marcas redondas y sin salirse de lo posible', () => {
  const azar = semilla(9)
  for (let i = 0; i < 3000; i++) {
    const tope = [100, 900, 12_000][i % 3]
    const datos = Array.from({ length: 1 + Math.floor(azar() * 12) }, () => Math.round(azar() * tope * 10) / 10)
    const opciones = tope === 100 ? { margen: 20, techo: 100 } : { margen: tope / 10 }
    const e = escalaDe(datos, opciones)
    assert.ok(e.min >= 0 && e.max > e.min && e.max <= (opciones.techo ?? Infinity), JSON.stringify({ datos, e }))
    for (const d of datos) assert.ok(d >= e.min - 1e-6 && d <= e.max + 1e-6, JSON.stringify({ datos, e }))
    assert.ok(e.marcas.length >= 2 && e.marcas.length <= 6, JSON.stringify({ datos, e }))
    assert.deepEqual([e.marcas[0], e.marcas.at(-1)], [e.min, e.max])
  }
})

test('casos con un solo dato, todos iguales o en los límites', () => {
  for (const datos of [[], [0], [100], [87.5], [50, 50, 50]]) {
    const e = escalaDe(datos, { margen: 20, techo: 100 })
    assert.ok(e.max - e.min >= 20 && e.marcas.every(Number.isFinite), JSON.stringify({ datos, e }))
  }
})

test('los huecos se saltan y el puntero encuentra la sesión más cercana', () => {
  const p = puntosDe([80, null, 100], { min: 60, max: 100, marcas: [60, 80, 100] })
  assert.deepEqual(p, [{ i: 0, valor: 80, x: 0, y: 50 }, { i: 2, valor: 100, x: 100, y: 0 }])
  assert.deepEqual(puntosDe([80], { min: 60, max: 100, marcas: [] }), [{ i: 0, valor: 80, x: 50, y: 50 }])
  assert.deepEqual([indiceEn(0, 5), indiceEn(0.3, 5), indiceEn(1, 5), indiceEn(1.4, 5), indiceEn(0.9, 1)], [0, 1, 4, 4, 0])
})
