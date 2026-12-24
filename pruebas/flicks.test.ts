import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DIFICULTADES, VELOCIDADES } from '../src/data/entreno'
import type { Punto } from '../src/lib/aim'
import {
  ajustarFlicks, avanzarFlicks, colocarOleada, dispararFlicks, nuevaFlicks, piesEn, reanudarFlicks, reglasOleada, reiniciarOleada,
  type AjustesFlicks, type BotFlick,
} from '../src/lib/flicks'
import { cabe, GALERIA, huecoDe, puntoBot, sePisan } from '../src/lib/galeria'
import { precisionDe } from '../src/lib/marcador'
import type { Momento } from '../src/lib/trigger'
import { semilla } from './azar'

const ESCRITORIO = { x: 1.257, y: 0.63, lejos: 30 }
const CAMPOS = { escritorio: ESCRITORIO, apaisado: { x: 1.257, y: 0.45, lejos: 12.7 }, vertical: { x: 0.55, y: 0.707, lejos: 17 } }
const AL_AIRE: Punto = { x: 0, y: 1, z: 0.3 }
const QUIETOS: AjustesFlicks = { dificultad: 'Media', movimiento: 'Estático', velocidad: 'Normal' }
const azar = semilla(5)
const m = (ms: number, rayo = AL_AIRE, limites = ESCRITORIO): Momento => ({ ms, rayo, limites, azar })
const aLa = (b: BotFlick, v: number, ms = 0) => puntoBot(piesEn(b, ms), 0, v)

test('las oleadas caben enteras, no se pisan y no se salen de la sala', () => {
  for (const [nombre, limites] of Object.entries(CAMPOS)) for (const dificultad of DIFICULTADES)
    for (const movimiento of ['Estático', 'Strafe'] as const) for (const oleada of [1, 6, 11, 40]) for (let i = 0; i < 25; i++) {
      const bots = colocarOleada({ dificultad, movimiento, velocidad: 'Rápida' }, oleada, limites, azar)
      const donde = `${nombre} ${dificultad} ${movimiento} oleada ${oleada}`
      assert.ok(bots.length >= 1, donde)
      const huecos = bots.map((b) => huecoDe(b.pies, b.amplitud))
      huecos.forEach((h, j) => {
        assert.ok(cabe(h, limites), donde)
        assert.ok(!huecos.some((o, k) => k !== j && sePisan(h, o)), donde)
      })
      for (const b of bots) assert.ok(Math.abs(b.pies.x) + b.amplitud < GALERIA.ancho && b.pies.z < GALERIA.fondo, donde)
      assert.equal(new Set(bots.map((b) => b.id)).size, bots.length)
      if (nombre === 'escritorio') assert.equal(bots.length, reglasOleada({ dificultad, movimiento, velocidad: 'Rápida' }, oleada).bots, donde)
    }
})

test('el strafe va a la velocidad que dice y no se sale de su recorrido', () => {
  for (const velocidad of ['Lenta', 'Normal', 'Rápida'] as const) {
    const [b] = colocarOleada({ ...QUIETOS, movimiento: 'Strafe', velocidad }, 1, ESCRITORIO, azar)
    let recorrido = 0
    for (let ms = 0; ms < 10_000; ms++) {
      const [a, d] = [piesEn(b, ms), piesEn(b, ms + 1)]
      recorrido += Math.abs(d.x - a.x)
      assert.ok(Math.abs(a.x - b.pies.x) <= b.amplitud + 1e-9 && a.z === b.pies.z)
    }
    assert.ok(Math.abs(recorrido / 10 - VELOCIDADES[velocidad].metros) < 0.05, `${velocidad}: ${recorrido / 10} m/s`)
  }
  const [quieto] = colocarOleada(QUIETOS, 1, ESCRITORIO, azar)
  assert.equal(piesEn(quieto, 500), quieto.pies)
})

test('la dificultad sube con las oleadas y entre niveles', () => {
  const strafe: AjustesFlicks = { dificultad: 'Media', movimiento: 'Strafe', velocidad: 'Normal' }
  const [una, seis, once] = [1, 6, 11].map((o) => reglasOleada(strafe, o))
  assert.ok(una.velocidad < seis.velocidad && seis.velocidad < once.velocidad)
  assert.ok(una.golpes < once.golpes && una.distancia[1] < once.distancia[1] && una.bots < once.bots)
  assert.deepEqual(reglasOleada(strafe, 11), reglasOleada(strafe, 50), 'tiene un tope')
  const niveles = DIFICULTADES.map((dificultad) => reglasOleada({ ...strafe, dificultad }, 1))
  for (let i = 1; i < niveles.length; i++) {
    assert.ok(niveles[i].velocidad > niveles[i - 1].velocidad && niveles[i].distancia[1] > niveles[i - 1].distancia[1] && niveles[i].golpes > niveles[i - 1].golpes)
  }
})

test('a la cabeza cae de uno; al cuerpo, de los que le tocan', () => {
  let p = nuevaFlicks(QUIETOS, m(0))
  const [a, b] = p.bots
  let r = dispararFlicks(p, m(600, aLa(a, 1.72)), 600)
  assert.deepEqual([r.evento!.tipo, r.evento!.abatido, r.evento!.ms, r.partida.bots.length], ['cabeza', true, 600, p.bots.length - 1])
  p = r.partida
  r = dispararFlicks(p, m(900, aLa(b, 1.3)), 900)
  assert.deepEqual([r.evento!.tipo, r.evento!.abatido, r.evento!.ms, r.partida.bots.length], ['cuerpo', false, undefined, p.bots.length])
  r = dispararFlicks(r.partida, m(1100, aLa(b, 1.3)), 1100)
  assert.deepEqual([r.evento!.abatido, r.evento!.ms], [true, 500], 'el tiempo va de un bot abatido al siguiente')
  assert.deepEqual([r.partida.marcador.cabeza, r.partida.marcador.cuerpo, r.partida.abatidos, r.partida.marcador.racha], [1, 2, 2, 3])
  assert.equal(r.partida.marcador.giros.length, 2)
  assert.ok(r.partida.marcador.giros.every((g) => g > 0 && Number.isFinite(g)))
})

test('acabar la oleada trae otra, y entre medias no se penaliza', () => {
  let p = nuevaFlicks(QUIETOS, m(0))
  for (const [i, b] of p.bots.entries()) p = dispararFlicks(p, m(500 * (i + 1), aLa(b, 1.72)), 0).partida
  assert.deepEqual([p.bots.length, p.oleada], [0, 1])
  assert.equal(dispararFlicks(p, m(1501), 1501).evento, null)
  assert.equal(avanzarFlicks(p, m(1600)), p)
  p = avanzarFlicks(p, m(2000))
  assert.deepEqual([p.oleada, p.bots.length, p.medida!.ms], [2, 3, 2000])
  assert.equal(p.marcador.fallos, 0)
})

test('reiniciar la oleada: bots nuevos, sin racha y con lo disparado contado', () => {
  let p = nuevaFlicks(QUIETOS, m(0))
  p = dispararFlicks(p, m(400, aLa(p.bots[0], 1.72)), 0).partida
  p = dispararFlicks(p, m(500), 0).partida
  p = dispararFlicks(p, m(700, aLa(p.bots[0], 1.72)), 0).partida
  assert.equal(p.marcador.racha, 1)
  const r = reiniciarOleada(p, m(900))
  assert.deepEqual([r.oleada, r.bots.length, r.marcador.racha, r.marcador.rachaMaxima], [1, 3, 0, 1])
  assert.notDeepEqual(r.bots, p.bots)
  assert.deepEqual([r.marcador.puntos, r.marcador.cabeza, r.marcador.fallos, precisionDe(r.marcador)], [p.marcador.puntos, 2, 1, precisionDe(p.marcador)])
})

test('tras una pausa el siguiente bot suma pero no se cronometra', () => {
  const p = reanudarFlicks(nuevaFlicks(QUIETOS, m(0)))
  const r = dispararFlicks(p, m(9000, aLa(p.bots[0], 1.72)), 0)
  assert.equal(r.partida.marcador.cabeza, 1)
  assert.deepEqual([r.partida.marcador.tiempos, r.partida.marcador.giros, r.evento!.ms], [[], [], undefined])
})

test('en strafe cuenta lo que se veía, no dónde está ya el bot', () => {
  const p = nuevaFlicks({ ...QUIETOS, movimiento: 'Strafe', velocidad: 'Rápida' }, m(0))
  const b = p.bots[0]
  const rayo = aLa(b, 1.72, 1000)
  assert.equal(dispararFlicks(p, m(1012, rayo), 1000).evento!.tipo, 'cabeza')
  assert.equal(dispararFlicks(p, m(1212, rayo), 1200).evento!.tipo, 'fallo')
})

test('si el campo encoge, los bots vuelven a caber', () => {
  const p = nuevaFlicks({ ...QUIETOS, dificultad: 'Extrema' }, m(0))
  const pequeno = { x: 0.3, y: 0.5, lejos: 20 }
  const r = ajustarFlicks(p, m(100, AL_AIRE, pequeno))
  assert.ok(r.bots.every((b) => cabe(huecoDe(b.pies, b.amplitud), pequeno)))
  assert.equal(r.marcador, p.marcador)
  assert.equal(ajustarFlicks(p, m(100)), p)
})
