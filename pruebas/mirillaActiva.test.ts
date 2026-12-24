import assert from 'node:assert/strict'
import { test } from 'node:test'
import { faltaSubir, mirillaDe, type CopiaMirilla } from '../src/lib/mirillaActiva'
import type { Mirilla, MirillaActiva } from '../src/types'

const [YO, OTRO] = ['yo', 'otro']
const mirilla = (id: string, perfil_id: string, codigo: string, creado = '2026-12-01T10:00:00Z'): Mirilla =>
  ({ id, perfil_id, nombre: `Mirilla ${id}`, codigo, sensibilidad: null, dpi: null, notas: '', creado })
const fila = (ref: MirillaActiva['ref'], codigo: string, elegida = '2026-12-20T10:00:00Z'): MirillaActiva =>
  ({ id: 'f', perfil_id: YO, ref, nombre: 'La guardada', codigo, elegida })
const copia = (ref: MirillaActiva['ref'], codigo: string, elegida: string, pendiente: boolean): CopiaMirilla =>
  ({ ref, nombre: 'La copia', codigo, elegida, pendiente })
const VERDE = '0;P;c;1'
const ROJA = '0;P;c;7'

test('sin elegir: la primera guardada, y si no hay, la de la web', () => {
  assert.equal(mirillaDe({ mirillas: [], mirillas_activas: [] }, YO).ref, 'preset:vandal')
  assert.equal(mirillaDe({ mirillas: [], mirillas_activas: [] }, undefined).ref, 'preset:vandal')
  const mirillas = [mirilla('b', YO, ROJA, '2026-12-05T10:00:00Z'), mirilla('a', YO, VERDE), mirilla('c', OTRO, ROJA)]
  assert.equal(mirillaDe({ mirillas, mirillas_activas: [] }, YO).ref, 'mirilla:a')
})

test('la elegida no cambia al guardar, borrar o editar otras', () => {
  const mirillas_activas = [fila('mirilla:c', ROJA)]
  const antes = mirillaDe({ mirillas: [mirilla('c', OTRO, ROJA)], mirillas_activas }, YO)
  const despues = mirillaDe({ mirillas: [mirilla('nueva', YO, VERDE), mirilla('c', OTRO, ROJA)], mirillas_activas }, YO)
  assert.deepEqual(despues, antes)
})

test('sigue a la original si se edita, y aguanta si se borra o se rompe', () => {
  const mirillas_activas = [fila('mirilla:a', VERDE)]
  assert.equal(mirillaDe({ mirillas: [mirilla('a', YO, ROJA)], mirillas_activas }, YO).config.color, '#ff0000')
  const borrada = mirillaDe({ mirillas: [], mirillas_activas }, YO)
  assert.deepEqual([borrada.ref, borrada.config.color, borrada.nombre], ['mirilla:a', '#00ff00', 'La guardada'])
  assert.equal(mirillaDe({ mirillas: [mirilla('a', YO, 'esto no es')], mirillas_activas }, YO).config.color, '#00ff00')
  // La copia del navegador es de la última edición; la de Supabase, de cuando se eligió.
  assert.equal(mirillaDe({ mirillas: [], mirillas_activas }, YO, copia('mirilla:a', ROJA, '2026-12-20T10:00:00Z', false)).config.color, '#ff0000')
})

test('conflictos entre este navegador y Supabase: gana la elección más nueva', () => {
  const db = { mirillas: [], mirillas_activas: [fila('preset:punto', VERDE)] }
  const nueva = copia('preset:circulo', VERDE, '2026-12-21T10:00:00Z', true)
  assert.equal(mirillaDe(db, YO, nueva).ref, 'preset:circulo')
  assert.equal(faltaSubir(nueva, db.mirillas_activas[0]), true)
  const vieja = copia('preset:circulo', VERDE, '2026-12-19T10:00:00Z', true)
  assert.equal(mirillaDe(db, YO, vieja).ref, 'preset:punto')
  assert.equal(faltaSubir(vieja, db.mirillas_activas[0]), false)
  assert.equal(mirillaDe(db, YO, copia('preset:circulo', VERDE, '2026-12-25T10:00:00Z', false)).ref, 'preset:punto', 'ya confirmada: manda Supabase')
  assert.equal(mirillaDe({ mirillas: [], mirillas_activas: [] }, YO, vieja).ref, 'preset:circulo', 'sin conexión o sin tabla')
})
