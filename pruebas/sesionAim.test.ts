import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ConfigCampo, PartidaBots } from '../src/lib/entreno'
import { crearPartida, haJugado, resolverDisparo, avanzar } from '../src/lib/entreno'
import { puntoBot } from '../src/lib/galeria'
import { MARCADOR_VACIO, type Marcador } from '../src/lib/marcador'
import {
  diasBots, filaSesion, mejorSesion, meritosDe, promediosDe, RECIENTES, sesionesRecientes, ultimasSesiones, xpAimDia,
} from '../src/lib/sesionAim'
import type { SesionAim } from '../src/types'
import { semilla } from './azar'

const LIMITES = { x: 1.257, y: 0.63, lejos: 30 }
const MIRILLA = { ref: 'preset:vandal', nombre: 'Cruz fina Vandal', codigo: '0;P;c;1' } as const
const CONFIG: ConfigCampo = { modo: 'Trigger', dificultad: 'Media', movimiento: 'Estático', velocidad: 'Normal', segundos: 60, control: 'Ratón' }

let n = 0
const sesion = (s: Partial<SesionAim> = {}): SesionAim => ({
  id: `s${n++}`, perfil_id: 'ana', modo: 'Trigger', dificultad: 'Media', movimiento: 'Estático', velocidad: null, control: 'Ratón',
  duracion: 60, completa: true, puntos: 1000, cabeza: 8, cuerpo: 4, fallos: 1, anticipados: 0, expirados: 0, tardios: 0,
  ms_medio: 300, ms_mejor: 220, anticipo_medio: null, giro_medio: null, racha: 5, bots: 13, oleadas: null, mirilla: 'x', sensibilidad: 0.4,
  meritos: 0, record: false, creado: '2026-12-24T12:00:00.000Z', ...s,
})
const fin = (marcador: Partial<Marcador>, extra: { ms?: number; completa?: boolean; config?: ConfigCampo } = {}) => {
  const config = extra.config ?? CONFIG
  const partida = crearPartida(config, { ms: 0, rayo: { x: 0, y: 0, z: 1 }, limites: LIMITES, azar: semilla(1) }) as PartidaBots
  return {
    id: 'nueva', config, ms: extra.ms ?? 60_000, completa: extra.completa ?? true, sensibilidad: 0.4, calidad: { directo: true, fps: 60 },
    partida: { ...partida, marcador: { ...MARCADOR_VACIO, ...marcador } },
  }
}

test('la fila guardada sale del marcador, sin inventar nada', () => {
  const f = filaSesion(fin({ puntos: 900, cabeza: 6, cuerpo: 5, fallos: 1, anticipados: 2, expirados: 1, rachaMaxima: 7, tiempos: [250, 300.04, 281], anticipos: [120] }), 'ana', MIRILLA, [])
  assert.deepEqual(
    [f.id, f.perfil_id, f.modo, f.duracion, f.completa, f.puntos, f.cabeza, f.cuerpo, f.fallos, f.anticipados, f.expirados, f.racha],
    ['nueva', 'ana', 'Trigger', 60, true, 900, 6, 5, 1, 2, 1, 7])
  assert.deepEqual([f.ms_medio, f.ms_mejor, f.anticipo_medio, f.giro_medio, f.velocidad, f.oleadas], [277, 250, 120, null, null, null])
  assert.deepEqual([f.mirilla, f.mirilla_codigo], ['Cruz fina Vandal', '0;P;c;1'])
  const vacia = filaSesion(fin({ fallos: 3 }, { ms: 400, completa: false }), 'ana', MIRILLA, [])
  assert.deepEqual([vacia.ms_medio, vacia.ms_mejor, vacia.meritos, vacia.record, vacia.duracion], [null, null, 0, false, 1])
})

test('récord: solo contra lo mismo, completo, mejor que lo anterior y habiendo algo que batir', () => {
  const buena = { puntos: 1200, cabeza: 10, cuerpo: 2, tiempos: [300] }
  const record = (anteriores: SesionAim[], extra = {}) => filaSesion(fin(buena, extra), 'ana', MIRILLA, anteriores).record
  assert.equal(record([]), false, 'la primera marca no es un récord')
  assert.equal(record([sesion()]), true)
  assert.equal(record([sesion({ puntos: 1200 })]), false, 'empatar no es batir')
  assert.equal(record([sesion({ dificultad: 'Difícil' }), sesion({ modo: 'Flicks' }), sesion({ perfil_id: 'leo' }), sesion({ completa: false })]), false)
  assert.equal(record([sesion()], { completa: false, ms: 59_000 }), false, 'a medias no vale')
  assert.equal(mejorSesion([sesion({ puntos: 5 }), sesion({ puntos: 9 }), sesion({ puntos: 99, completa: false })], 'ana', sesion())?.puntos, 9)
})

test('los méritos piden un minuto y diez disparos, y cada meta va por su lado', () => {
  assert.deepEqual(meritosDe(sesion()), ['precision', 'hs', 'tiempo'])
  assert.deepEqual(meritosDe(sesion({ fallos: 3 })), ['hs', 'tiempo'])
  assert.deepEqual(meritosDe(sesion({ cabeza: 1, cuerpo: 11, ms_medio: 321 })), ['precision'])
  assert.deepEqual(meritosDe(sesion({ duracion: 59 })), [])
  assert.deepEqual(meritosDe(sesion({ cabeza: 9, cuerpo: 0, fallos: 0 })), [])
  assert.deepEqual(meritosDe(sesion({ ms_medio: null })), ['precision', 'hs'])
})

test('XP: se cuentan las tres mejores del día y el tope se comparte con Gridshot y Microshot', () => {
  const dia = diasBots([
    sesion({ meritos: 0 }), sesion({ meritos: 1 }), sesion({ meritos: 3 }), sesion({ meritos: 0, record: true }), sesion({ meritos: 0 }),
    sesion({ meritos: 3, duracion: 20, completa: false }), sesion({ cabeza: 1, cuerpo: 0, fallos: 0 }),
  ])
  assert.deepEqual(dia.map(({ sesiones, meritos, records }) => ({ sesiones, meritos, records })), [{ sesiones: 3, meritos: 4, records: 1 }])
  assert.equal(xpAimDia(0, dia[0]), 3 * 5 + 4 * 2 + 4)
  assert.equal(xpAimDia(10, dia[0]), 27, 'más partidas no suman')
  assert.equal(xpAimDia(10, undefined), 15)
  assert.equal(xpAimDia(1, { sesiones: 1, meritos: 0, records: 0 }), 10)
  assert.equal(xpAimDia(0, undefined), 0)
})

test('el día es el de España, no el de Londres', () => {
  assert.deepEqual(diasBots([sesion({ creado: '2026-12-24T22:59:00Z' }), sesion({ creado: '2026-12-24T23:01:00Z' })]).map((d) => d.dia).sort(), ['2026-12-24', '2026-12-25'])
})

test('se leen las últimas de cada modo y los récords viejos, y las gráficas dejan fuera estos', () => {
  const viejo = sesion({ puntos: 9999, creado: '2026-01-01T10:00:00.000Z' })
  const nuevas = Array.from({ length: RECIENTES + 5 }, (_, i) => sesion({ puntos: i, creado: new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString() }))
  const leidas = sesionesRecientes([viejo, ...nuevas])
  assert.equal(leidas.length, RECIENTES + 1)
  assert.ok(leidas.includes(viejo))
  const grafica = ultimasSesiones(leidas, 'Trigger')
  assert.deepEqual([grafica.length, grafica[0].puntos, grafica.at(-1)!.puntos], [RECIENTES, 5, RECIENTES + 4])
  assert.deepEqual(ultimasSesiones(leidas, 'Flicks'), [])
})

test('promedios: precisión de todos los disparos juntos y sin NaN cuando no hay nada', () => {
  assert.deepEqual(promediosDe([]), { sesiones: 0, precision: null, hs: null, ms: null, racha: 0 })
  assert.deepEqual(
    promediosDe([sesion({ cabeza: 1, cuerpo: 0, fallos: 0, ms_medio: 200, racha: 3 }), sesion({ cabeza: 1, cuerpo: 3, fallos: 5, ms_medio: null, racha: 1 })]),
    { sesiones: 2, precision: 50, hs: 40, ms: 200, racha: 3 })
})

test('el campo entero en Trigger: esperar, disparar a la cabeza y guardar esa reacción exacta', () => {
  const azar = semilla(4)
  const m = (ms: number, rayo = { x: 0, y: 1, z: 0.2 }) => ({ ms, rayo, limites: LIMITES, azar })
  let p = crearPartida(CONFIG, m(0)) as PartidaBots
  assert.equal(haJugado(p), false)
  let activo = 0
  for (let ms = 0; ms < 5000 && !activo; ms++) {
    p = avanzar(p, m(ms)).partida as PartidaBots
    if (p.modo === 'Trigger' && p.estado === 'ACTIVE') activo = ms
  }
  assert.ok(activo && p.modo === 'Trigger')
  const cabeza = puntoBot(p.pies, 0, 1.7)
  const r = resolverDisparo(p, m(activo + 231, cabeza), { giro: 0, inclinacion: 0 }, activo + 230)
  assert.equal(r.suceso?.tipo, 'cabeza')
  const { marcador } = r.partida as PartidaBots
  assert.ok(Math.abs(marcador.tiempos[0] - 231) <= 1, `${marcador.tiempos[0]}`)
  assert.equal(haJugado(r.partida), true)
  assert.deepEqual((resolverDisparo(r.partida, m(activo + 240, cabeza), { giro: 0, inclinacion: 0 }, activo + 239).partida as PartidaBots).marcador, marcador, 'el mismo bot no cuenta dos veces')
})
